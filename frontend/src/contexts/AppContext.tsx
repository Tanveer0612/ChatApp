"use client";

import axios from "axios";
import { useRouter } from "next/navigation";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";

export const user_service = "http://localhost:8000";
export const chat_service = "http://localhost:8002";

export interface User {
    _id: string,
    name: string,
    email: string
}

export interface Chat {
    _id: string;
    users: string[];
    latestMessage: {
        text: string;
        sender: string;
    };
    createdAt: string;
    updatedAt: string;
    unseenCount?: number;
}

export interface Chats {
    id: string;
    user: User;
    chat: Chat;
}

interface AppContextType {
    user: User | null;
    loading: boolean;
    isAuth: boolean;
    setUser: React.Dispatch<React.SetStateAction<User | null>>;
    setIsAuth: React.Dispatch<React.SetStateAction<boolean>>;
    logoutUser: () => Promise<void>;
    fetchChats: () => Promise<void>;
    fetchUsers: () => Promise<void>;
    chats: Chats[] | null;
    users: User[] | null;
    setChats: React.Dispatch<React.SetStateAction<Chats[] | null>>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

interface AppProviderProps {
    children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [isAuth, setIsAuth] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(true);

    async function fetchUser() {
        setLoading(true);
        try {
            const { data } = await axios.get(
                `${user_service}/api/v1/user/me`,
                { withCredentials: true }
            )
            setUser(data.user);
            setIsAuth(true);
            setLoading(false);
        } catch (error) {
            console.log(error);
            setLoading(false);
        }
    }

    async function logoutUser() {
        try {
            await axios.post(
                `${user_service}/api/v1/user/logout`,
                {},
                { withCredentials: true },
            );
        } finally {
            setUser(null);
            setIsAuth(false);
            toast.success("User Logged Out")
            router.replace("/login");
        }
    };

    const [chats, setChats] = useState<Chats[] | null>(null)
    async function fetchChats() {
        try {
            const { data } = await axios.get
                (
                    `${chat_service}/api/v1/chat/all`,
                    { withCredentials: true }
                )
            setChats(data.chats)
        } catch (error: any) {
            console.log(error);
        }
    }

    const [users, setUsers] = useState<User[] | null>(null);
    async function fetchUsers() {
        try {
            const { data } = await axios.get
            (
                `${user_service}/api/v1/user/getAll`, 
                { withCredentials: true}
            );
            setUsers(data.users);

        } catch (error) {
            
        }
    }

    useEffect(() => {
        fetchUser();
        fetchChats();
        fetchUsers();
    }, [router])

    return (
        <AppContext.Provider value={{ user, setUser, isAuth, setIsAuth, loading, logoutUser, fetchChats, fetchUsers, setChats, chats, users }}>
            {children}
            <Toaster />
        </AppContext.Provider>
    );
}

export const useAppData = (): AppContextType => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error("useappdata must be used within AppProvider")
    }
    return context;
}
