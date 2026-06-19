"use client";

import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { chat_service, useAppData } from "./AppContext";

interface SocketContextType {
    socket: Socket | null;
    onlineUsers: string[];
}

const SocketContext = createContext<SocketContextType>({
    socket: null,
    onlineUsers: []
})

interface ProviderProps {
    children: ReactNode
}

export const SocketProvider = ({ children }: ProviderProps) => {
    const [socket, setSocket] = useState<Socket | null>(null);
    const { user } = useAppData();
    const [onlineUsers, setOnlineUsers] = useState<string[]>([])

    useEffect(() => {
        if (!user?._id) return;

        const newSocket = io(chat_service, {
            query: { userId: user._id },
             autoConnect: false, 
        });

        // attach listener FIRST
        newSocket.on("getOnlineUsers", (users: string[]) => {
            console.log("Online users updated:", users);
            setOnlineUsers(users);
        });

        newSocket.connect(); 

        newSocket.emit("getOnlineUsersRequest");

        setSocket(newSocket);

        return () => {
            newSocket.off("getOnlineUsers");
            newSocket.disconnect();
        };
    }, [user?._id]);

    return (
        <SocketContext.Provider value={{ socket, onlineUsers }}>
            {children}
        </SocketContext.Provider>
    )
}

export const SocketData = () => useContext(SocketContext)