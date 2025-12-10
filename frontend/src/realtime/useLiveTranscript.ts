import { useEffect, useRef, useState } from "react";

export interface LiveTranscriptState {
  text: string;
  isConnected: boolean;
  isStarting: boolean;
  error: string | null;
  start: () => void;
  stop: () => void;
  clear: () => void;
}

export function useLiveTranscript(
  sessionId?: number | null
): LiveTranscriptState {
  const [text, setText] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const cleanupMedia = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    mediaStreamRef.current = null;
  };

  const stop = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    cleanupMedia();
    setIsConnected(false);
    setIsStarting(false);
  };

  const clear = () => {
    setText("");
    setError(null);
  };

  const startInternal = async () => {
    if (!sessionId || wsRef.current) return;

    setError(null);
    setIsStarting(true);

    // Mikrofon erişimi
    if (typeof navigator === "undefined" || !navigator.mediaDevices) {
      setError("Tarayıcı mikrofon erişimini desteklemiyor.");
      setIsStarting(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
    } catch (err) {
      console.error("getUserMedia error:", err);
      setError("Mikrofona erişilemedi. Lütfen izin verdiğinden emin ol.");
      setIsStarting(false);
      return;
    }

    const wsUrl = `ws://localhost:8000/ws/sessions/${sessionId}/live`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      setIsConnected(true);
      setIsStarting(false);

      // Şimdilik DEMO metni yine başlatıyoruz
      const msg = JSON.stringify({ type: "start_demo" });
      socket.send(msg);

      // MediaRecorder ayarla (audio/webm)
      if (mediaStreamRef.current) {
        const recorder = new MediaRecorder(mediaStreamRef.current, {
          mimeType: "audio/webm",
        });
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (event: BlobEvent) => {
          if (event.data.size > 0 && socket.readyState === WebSocket.OPEN) {
            event.data
              .arrayBuffer()
              .then((buffer) => {
                const bytes = new Uint8Array(buffer);
                let binary = "";
                for (let i = 0; i < bytes.byteLength; i++) {
                  binary += String.fromCharCode(bytes[i]);
                }
                const b64 = btoa(binary);
                const audioMsg = JSON.stringify({
                  type: "audio_chunk",
                  audio: b64,
                });
                socket.send(audioMsg);
              })
              .catch((err) => {
                console.error("Error reading audio blob:", err);
              });
          }
        };

        // 500ms'de bir chunk üret
        recorder.start(500);
      }
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const type = data.type;

        if (type === "info") {
          console.log("[live-info]", data.message);
        } else if (type === "partial_text") {
          setText(data.text ?? "");
        } else if (type === "final_segment") {
          setText(data.text ?? "");
        } else if (type === "reset") {
          setText("");
        } else if (type === "error") {
          setError(data.message ?? "Bilinmeyen hata");
        } else {
          console.log("[live-unknown]", data);
        }
      } catch (err) {
        console.error("WS message parse error:", err);
      }
    };

    socket.onerror = (event) => {
      console.error("WS error:", event);
      setError("Canlı transkript bağlantısında bir hata oluştu.");
    };

    socket.onclose = () => {
      setIsConnected(false);
      setIsStarting(false);
      wsRef.current = null;
      cleanupMedia();
    };

    wsRef.current = socket;
  };

  const start = () => {
    void startInternal();
  };

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      cleanupMedia();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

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
