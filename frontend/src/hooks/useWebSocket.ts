import { useEffect, useRef, useCallback } from 'react';
import { getAPIBaseURL } from '@/lib/config';

type MessageHandler = (data: Record<string, unknown>) => void;

interface UseWebSocketOptions {
  userId: string | null;
  token: string | null;
  onMessage: MessageHandler;
  enabled?: boolean;
}

export function useWebSocket({ userId, token, onMessage, enabled = true }: UseWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCount = useRef(0);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  const connect = useCallback(() => {
    if (!userId || !token || !enabled) return;

    const base = getAPIBaseURL().replace(/^http/, 'ws');
    const url = `${base}/ws/messages/${userId}?token=${encodeURIComponent(token)}`;

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      retryCount.current = 0;
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onMessageRef.current(data);
      } catch { /* ignore malformed */ }
    };

    ws.onclose = (event) => {
      wsRef.current = null;
      // Reconnexion automatique sauf si fermeture volontaire (code 1000) ou auth error
      if (event.code !== 1000 && event.code !== 4001 && event.code !== 4003 && enabled) {
        const delay = Math.min(1000 * 2 ** retryCount.current, 30000);
        retryCount.current += 1;
        retryRef.current = setTimeout(connect, delay);
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [userId, token, enabled]);

  const send = useCallback((data: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (retryRef.current) clearTimeout(retryRef.current);
      wsRef.current?.close(1000);
    };
  }, [connect]);

  return { send };
}
