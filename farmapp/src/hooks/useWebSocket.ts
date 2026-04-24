import { useState, useEffect, useRef } from 'react';

export function useWebSocket(url: string | undefined) {
    const [data, setData] = useState<any>(null);
    const [isConnected, setIsConnected] = useState(false);
    const wsRef = useRef<WebSocket | null>(null);
    const reconnectAttempts = useRef(0);
    const maxRetries = 5;

    useEffect(() => {
        if (!url) return;

        const connect = () => {
            wsRef.current = new WebSocket(url);

            wsRef.current.onopen = () => {
                console.log(`Connected to ${url}`);
                setIsConnected(true);
                reconnectAttempts.current = 0;
            };

            wsRef.current.onmessage = (event) => {
                try {
                    const parsed = JSON.parse(event.data);
                    setData(parsed);
                } catch (e) {
                    console.error("WS Parse Error", e);
                }
            };

            wsRef.current.onclose = () => {
                setIsConnected(false);
                if (reconnectAttempts.current < maxRetries) {
                    const timeout = Math.pow(2, reconnectAttempts.current) * 1000;
                    reconnectAttempts.current++;
                    console.log(`Connection lost. Reconnecting in ${timeout}ms...`);
                    setTimeout(connect, timeout);
                }
            };
        };

        connect();

        return () => {
            if (wsRef.current) wsRef.current.close();
        };
    }, [url]);

    return { data, isConnected };
}
