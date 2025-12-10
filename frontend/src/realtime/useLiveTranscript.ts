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

  const stop = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
    setIsStarting(false);
  };

  const clear = () => {
    setText("");
    setError(null);
  };

  const start = () => {
    if (!sessionId || wsRef.current) return;

    setError(null);
    setIsStarting(true);

    // Dev ortamında backend: http://localhost:8000
    const wsUrl = `ws://localhost:8000/ws/sessions/${sessionId}/live`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      setIsConnected(true);
      setIsStarting(false);
      // Demo'yu başlat
      const msg = JSON.stringify({ type: "start_demo" });
      socket.send(msg);
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const type = data.type;

        if (type === "info") {
          // şimdilik info'ları sadece console'da tutalım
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
    };

    wsRef.current = socket;
  };

  // sessionId değişince / component unmount olunca bağlantıyı kapat
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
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
