import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import ReconnectingWebSocket from "reconnecting-websocket";
import { useApp } from "@/hooks/appStore";
import { useAuth } from "@/hooks/authStore";

interface WebSocketContextType {
    sockets: Record<string, ReconnectingWebSocket | null>;
    messages: Record<string, any>;
    sendMessage: (host: string, message: any) => Promise<boolean>;
}

export let socketHosts = {
    dewan: 'ws://',
    timer: 'ws://',
    annoucer: 'ws://',
    juri: 'ws://',
}

const WebSocketContext = createContext<WebSocketContextType | null>(null);

export const WebSocketProvider = ({ children }: { children: React.ReactNode }) => {
    const socketsRef = useRef<Record<string, ReconnectingWebSocket | null>>({});
    const lastPongRef = useRef<Record<string, number>>({});
    const [messages, setMessages] = useState<Record<string, any>>({});
    const apiURL = useApp((state) => state.apiURL);
    const user = useAuth((state) => state.user)
    const arena = user?.arena;
    const setNotifier = useApp((state) => state.setNotifier);

    useEffect(() => {
        if (apiURL !== null && arena !== null) {
            const formatedAPIURL = apiURL.split(":")[0];
            socketHosts.annoucer = `ws://${formatedAPIURL}:88/operator/${arena}`;
            socketHosts.dewan = `ws://${formatedAPIURL}:88/dewan/${arena}`;
            socketHosts.timer = `ws://${formatedAPIURL}:88/timer/${arena}`;
            socketHosts.juri = `ws://${formatedAPIURL}:88/juri/${arena}`;
        }
    }, [apiURL, user]);

    useEffect(() => {

        if (apiURL !== null && arena !== null) {

            const hosts = [
                `${socketHosts.dewan}`,
                `${socketHosts.timer}`,
                `${socketHosts.annoucer}`,
                `${socketHosts.juri}`,
            ];

            hosts.forEach((host) => {
                if (!socketsRef.current[host]) {
                    // Create persistent WebSocket connection for each host
                    const socket = new ReconnectingWebSocket(host);

                    socket.onopen = () => {
                        // console.log(`✅ Connected to ${host}`);
                        lastPongRef.current[host] = Date.now();
                    };

                    socket.onmessage = (event) => {
                        // console.log(`📩 Message from ${host}:`, event.data);

                        // Handle pong response
                        const data = event.data;
                        if (data === "pong") {
                            lastPongRef.current[host] = Date.now();
                            // console.log(`✅ Pong received from ${host}`);
                        } else {
                            setMessages((prev) => ({ ...prev, [host]: JSON.parse(event.data) }));
                        }
                    };

                    socket.onerror = (error) => setNotifier({ type: "error", description: error.message, duration: 1000 });
                    socket.onclose = () => setNotifier({ type: "warning", description: `Connection closed for ${host}, try to reconnecting..`, duration: 1000 });

                    // Store WebSocket instance
                    socketsRef.current[host] = socket;
                }
            });

            // Ping every 10 seconds
            const pingInterval = setInterval(() => {
                hosts.forEach((host) => {
                    const socket = socketsRef.current[host];
                    if (socket && socket.readyState === WebSocket.OPEN) {
                        // console.log(`📤 Sending ping to ${host}`);
                        socket.send("ping");
                    }
                });
            }, 5000);

            // Check for stale connections every 30 seconds
            const pongCheckInterval = setInterval(() => {
                hosts.forEach((host) => {
                    if (Date.now() - (lastPongRef.current[host] || 0) > 30000) {
                        // console.warn(`⚠️ No pong received from ${host} in 30s, reconnecting...`);
                        socketsRef.current[host]?.close();
                        socketsRef.current[host] = new ReconnectingWebSocket(host);
                    }
                });
            }, 5000);

            return () => {
                clearInterval(pingInterval);
                clearInterval(pongCheckInterval);
            };
        }
    }, [apiURL]);


    const sendMessage = async (host: string, message: any) => {
        const socket = socketsRef.current[host];
        if (socket && socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify(message));
            console.log(`✅ success sending message`);
        } else {
            console.warn(`⚠️ WebSocket not open for ${host}`);
        }

        return true; //
    };

    const value = useMemo(() => ({ messages, setMessages, sendMessage, sockets: socketsRef.current }), [messages, socketsRef.current]);

    return (
        <WebSocketContext.Provider value={value}>
            {children}
        </WebSocketContext.Provider>
    );
}

export const useWebSocket = () => {
    const ctx = useContext(WebSocketContext);
    if (!ctx) {
        throw new Error("useWebSocket must be used within a WebSocketProvider");
    }
    return ctx;
}