// src/realtime/useLiveTranscript.ts
import { useCallback, useEffect, useRef, useState } from "react";

type LiveLanguage = "auto" | "tr" | "en" | (string & {});

interface UseLiveTranscriptResult {
  text: string;
  isConnected: boolean;
  isStarting: boolean;
  error: string | null;
  start: (lang?: LiveLanguage) => void;
  stop: () => void;
  clear: () => void;
}

// Float32 -> PCM16
function floatTo16BitPCM(input: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(input.length * 2);
  const view = new DataView(buffer);
  let offset = 0;

  for (let i = 0; i < input.length; i++, offset += 2) {
    let s = input[i];
    if (s > 1) s = 1;
    if (s < -1) s = -1;
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return buffer;
}

/**
 * Mikrofondan ses alıp PCM16 olarak backend websocket'ine yollayan
 * ve gelen "live_delta", "live_completed" eventlerini metne çeviren hook.
 * Hata olsa bile React ağacını çökertmemeye dikkat ediyoruz.
 */
export function useLiveTranscript(
  sessionId: number | null
): UseLiveTranscriptResult {
  const [text, setText] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const latestLangRef = useRef<LiveLanguage>("tr");

  const stopInternal = () => {
    console.log("[live] stopInternal()");

    try {
      if (processorRef.current) {
        processorRef.current.disconnect();
        processorRef.current.onaudioprocess = null;
        processorRef.current = null;
      }
    } catch (e) {
      console.warn("[live] processor disconnect error", e);
    }

    try {
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
    } catch (e) {
      console.warn("[live] audioContext close error", e);
    }

    try {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
    } catch (e) {
      console.warn("[live] mediaStream stop error", e);
    }

    try {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    } catch (e) {
      console.warn("[live] ws close error", e);
    }

    setIsConnected(false);
    setIsStarting(false);
  };

  useEffect(() => {
    return () => {
      stopInternal();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startInternal = async (lang: LiveLanguage) => {
    if (!sessionId) {
      setError("Geçerli bir oturum seçili değil.");
      return;
    }
    if (isConnected || isStarting) return;

    console.log("[live] startInternal, sessionId=", sessionId, "lang=", lang);

    setIsStarting(true);
    setError(null);
    latestLangRef.current = lang;

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError(
          "Tarayıcı mikrofon erişimini desteklemiyor. Lütfen farklı bir tarayıcı dene."
        );
        setIsStarting(false);
        return;
      }

      // 1) Mikrofon
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      mediaStreamRef.current = stream;
      console.log("[live] got user media");

      // 2) AudioContext — opsiyonsuz, en güvenli haliyle
      const AudioCtx =
        window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) {
        setError("AudioContext desteklenmiyor.");
        setIsStarting(false);
        return;
      }

      const audioCtx = new AudioCtx(); // sampleRate opsiyonu yok, en uyumlu hale getirdik
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const processor = audioCtx.createScriptProcessor(2048, 1, 1);
      processorRef.current = processor;

      // 3) WS URL
      const baseHttpUrl =
        import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";
      const wsBase = baseHttpUrl.replace(/^http/, "ws");
      const fullUrl = `${wsBase}/ws/sessions/${sessionId}/live`;

      const urlObj = new URL(fullUrl);
      if (lang && lang !== "auto") {
        urlObj.searchParams.set("lang", lang);
      }

      console.log("[live] connecting to ws:", urlObj.toString());

      const ws = new WebSocket(urlObj.toString());
      wsRef.current = ws;

      ws.onopen = () => {
        console.log("[live] ws open");
        setIsConnected(true);
        setIsStarting(false);
      };

      ws.onclose = (ev) => {
        console.log("[live] ws close", ev.code, ev.reason);
        setIsConnected(false);
        setIsStarting(false);
      };

      ws.onerror = (ev) => {
        console.error("[live] ws error", ev);
        setError("Canlı bağlantıda bir hata oluştu.");
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          // console.log("[live] message", data);

          if (data.type === "live_delta") {
            const delta: string = data.delta ?? "";
            setText((prev) => (prev + delta).trimStart());
          } else if (data.type === "live_completed") {
            const t: string = data.text ?? "";
            setText((prev) =>
              prev ? `${prev.trimEnd()}\n\n${t.trim()}` : t.trim()
            );
          } else if (data.type === "live_error") {
            let msg = data.message;

            // Mesaj string değilse düzgünce string'e çevir
            if (typeof msg !== "string") {
              try {
                msg = JSON.stringify(msg);
              } catch {
                msg = "Realtime transkripsiyon hatası oluştu.";
              }
            }

            setError(msg || "Realtime transkripsiyon hatası oluştu.");
          }
        } catch (e) {
          // JSON parse edilemeyen mesajları atla
          console.warn("[live] non-json message", event.data);
        }
      };

      // 4) Audio -> PCM16 -> WS
      processor.onaudioprocess = (ev) => {
        try {
          if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
            return;
          }
          const input = ev.inputBuffer.getChannelData(0);
          const pcm16 = floatTo16BitPCM(input);
          wsRef.current.send(pcm16);
        } catch (e) {
          console.error("[live] onaudioprocess error", e);
        }
      };

      source.connect(processor);
      processor.connect(audioCtx.destination);
    } catch (err) {
      console.error("[live] startInternal error", err);
      setError(
        "Mikrofona erişilirken veya bağlantı kurulurken bir hata oluştu."
      );
      setIsStarting(false);
      stopInternal();
    }
  };

  const start = useCallback(
    (lang: LiveLanguage = latestLangRef.current) => {
      void startInternal(lang);
    },
    [sessionId, isConnected, isStarting]
  );

  const stop = useCallback(() => {
    stopInternal();
  }, []);

  const clear = useCallback(() => {
    setText("");
  }, []);

  return {
    text,
    isConnected,
    isStarting,
    error,
    start,
    stop,
    clear,
  };
}
