import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createRealtimeConnection, CONNECTION_OPEN, type RealtimeConnection } from "@/application/ports/realtime";
import { useApp } from "@/presentation/stores/appStore";
import { useAuth } from "@/presentation/stores/authStore";
import { useMatch } from "@/presentation/stores/matchStore";
import { randomLetter } from "@/shared/utils/globals";

interface WebSocketContextType {
    sockets: Record<string, RealtimeConnection | null>;
    messages: Record<string, any>;
    sendMessage: (host: string, message: any) => Promise<boolean>;
}

export let socketHosts = {
    dewan: 'ws://',
    timer: 'ws://',
    annoucer: 'ws://',
    juri: 'ws://',
    jadwal: 'ws://',
}

export const getSocketHosts = (apiURL: string, arena: string) => {
    const base = apiURL.split(":")[0];
    return {
        annoucer: `ws://${base}:88/operator/${arena}`,
        dewan: `ws://${base}:88/dewan/${arena}`,
        timer: `ws://${base}:88/timer/${arena}`,
        juri: `ws://${base}:88/juri/${arena}`,
        jadwal: `ws://${base}:88/jadwal/${arena}`,
    };
};

const WebSocketContext = createContext<WebSocketContextType | null>(null);

export const WebSocketProvider = ({ children }: { children: React.ReactNode }) => {
    const socketsRef = useRef<Record<string, RealtimeConnection | null>>({});
    const lastPongRef = useRef<Record<string, number>>({});
    const [messages, setMessages] = useState<Record<string, any>>({});
    const apiURL = useApp((state) => state.apiURL);
    const user = useAuth((state) => state.user)
    const arena = user?.arena;
    const jadwalID = useMatch(s => s.jadwalID);
    const setNotifier = useApp((state) => state.setNotifier);

    useEffect(() => {
        if (apiURL !== null && arena !== null) {
            const formatedAPIURL = apiURL.split(":")[0];
            socketHosts.annoucer = `ws://${formatedAPIURL}:88/operator/${arena}`;
            socketHosts.dewan = `ws://${formatedAPIURL}:88/dewan/${arena}`;
            socketHosts.timer = `ws://${formatedAPIURL}:88/timer/${arena}`;
            socketHosts.juri = `ws://${formatedAPIURL}:88/juri/${arena}`;
            socketHosts.jadwal = `ws://${formatedAPIURL}:88/jadwal/${arena}`;
        }
    }, [apiURL, user]);

    useEffect(() => {

        if (apiURL !== null && arena !== null) {
            console.log("Close old connection before open new connection during jadwal ID changes...");

            const socketHost = getSocketHosts(apiURL, arena);

            const hosts = Object.values(socketHost);

            hosts.forEach((host) => {
                if (socketsRef.current[host]) {
                    socketsRef.current[host].close(3000, "Closed by system");
                    console.log(`✅ Closed websocket from host : ${host}`);
                }
            });

            socketsRef.current = {};
            setMessages({});

            console.log("✅ Clean up socket refs and entire messages");

            console.log("Prepare to open new connection...");

            hosts.forEach((host) => {
                if (!socketsRef.current[host]) {
                    // Create persistent WebSocket connection for each host
                    const socket = createRealtimeConnection(host);

                    socket.onopen = () => {
                        console.log(`✅ Connected to ${host}`);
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
                            try {
                                const parsed = JSON.parse(event.data);
                                if (host === socketHost.annoucer && ["jadwal", "match", "corner"].includes(parsed?.trigger)) {
                                    useMatch.getState().setMatchCategory(parsed);
                                }
                                setMessages(prev => ({ ...prev, [host]: parsed }));
                            } catch (err) {
                                console.warn(`❌ Failed to parse JSON from ${host}:`, event.data);
                            }
                        }
                    };

                    socket.onerror = (error) => setNotifier({ type: "error", description: error.message, duration: 1000 });

                    socket.onclose = (e: { reason: string }) => {
                        if (e.reason !== "Closed by system") {
                            setNotifier({ type: "warning", description: `Connection closed for ${host}, try to reconnecting..`, duration: 1000 })
                        }
                    };

                    // Store WebSocket instance
                    socketsRef.current[host] = socket;
                }
            });


            // Ping every 10 seconds
            const pingInterval = setInterval(() => {
                hosts.forEach((host) => {
                    const socket = socketsRef.current[host];
                    if (socket && socket.readyState === CONNECTION_OPEN) {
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
                        socketsRef.current[host] = createRealtimeConnection(host);
                    }
                });
            }, 5000);

            const jadwalInterval = setInterval(() => {
                hosts.forEach((host) => {
                    if (host === socketHost.jadwal) {
                        const socket = socketsRef.current[host];
                        if (socket && socket.readyState === CONNECTION_OPEN) {
                            // console.log(`📤 Sending ping to ${host}`);
                            socket.send(JSON.stringify({ requestType: "jadwal", eventID: user?.event_id, arena, role: user?.name }));
                        }
                    }
                });
            }, 1500);

            return () => {
                clearInterval(pingInterval);
                clearInterval(jadwalInterval);
                clearInterval(pongCheckInterval);
            };
        }
    }, [apiURL, jadwalID]);


    const sendMessage = useCallback(async (host: string, message: any) => {
        const socket = socketsRef.current[host];
        if (socket && socket.readyState === CONNECTION_OPEN) {
            const newMessage = { ...message, id: randomLetter(36) };
            socket.send(JSON.stringify(newMessage));
            console.log(`✅ success sending message`);
            return true;
        } else {
            console.warn(`⚠️ WebSocket not open for ${host}`);
            return false;
        }
    }, []);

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