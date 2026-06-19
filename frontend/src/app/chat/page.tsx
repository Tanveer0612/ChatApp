"use client"

import ChatHeader from "@/src/components/ChatHeader";
import ChatMessages from "@/src/components/ChatMessages";
import ChatSidebar from "@/src/components/ChatSidebar";
import Loading from "@/src/components/Loading";
import MessageInput from "@/src/components/MessageInput";
import { chat_service, useAppData, User } from "@/src/contexts/AppContext";
import { SocketData } from "@/src/contexts/SocketContext";
import axios from "axios";
import { log } from "console";
import { useRouter } from "next/navigation";
import { send } from "process";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { text } from "stream/consumers";

export interface Message {
    _id: string;
    chatId: string;
    sender: string;
    text?: string;
    image?: {
        url: string;
        publicId: string;
    };
    messageType: "text" | "image";
    seen: boolean;
    seenAt?: string;
    createdAt: string;
}

const ChatApp = () => {
    const {
        loading,
        isAuth,
        logoutUser,
        chats,
        user: loggedInUser,
        users,
        fetchChats,
        setChats
    } = useAppData();

    const { onlineUsers, socket } = SocketData()

    const [selectedUser, setSelectedUser] = useState<string | null>(null);
    const [message, setMessage] = useState("");
    const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
    const [messages, setMessages] = useState<Message[] | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [showAllUsers, setShowAllUsers] = useState(false);
    const [isTyping, setIsTyping] = useState(false);
    const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null)

    const router = useRouter();

    useEffect(() => {
        if (!isAuth && !loading) {
            router.push("/login");
        }
    }, [isAuth, router, loading]);

    const handleLogout = () => logoutUser()

    async function fetchChat() {
        try {
            const { data } = await axios.get(
                `${chat_service}/api/v1/chat/messages/${selectedUser}`,
                { withCredentials: true }
            )
            setMessages(data.messages);
            setUser(data.user.user);
            await fetchChats();
        } catch (error) {
            console.log(error);
            toast.error("Failed to load messages")
        }
    }

    const moveChatToTop = (chatId: string, newMessage: any, updatedUnseenCount = true) => {
        setChats((prev) => {
            if (!prev) return null;

            const updatedChats = [...prev]
            const chatIndex = updatedChats.findIndex(
                (chat) => chat.chat._id === chatId
            )

            if (chatIndex !== -1) {
                const [moveChat] = updatedChats.splice(chatIndex, 1)

                const updatedChat = {
                    ...moveChat,
                    chat: {
                        ...moveChat.chat,
                        latestMessage: {
                            text: newMessage.text,
                            sender: newMessage.sender
                        },
                        updatedAt: new Date().toString(),
                        unseenCount: updatedUnseenCount && newMessage.sender !== loggedInUser?._id ? (moveChat.chat.unseenCount || 0) + 1 : moveChat.chat.unseenCount || 0
                    },
                }
                updatedChats.unshift(updatedChat);
                console.log("UpdatedChats: ", updatedChat)
            }
            return updatedChats;
        })
    }

    const resetUnseenCount = (chatId: string) => {
        setChats((prev) => {
            if(!prev) return null;

            return prev.map((chat) => {
                if(chat.chat._id === chatId){
                    return {
                        ...chat,
                        chat: {
                            ...chat.chat,
                            unseenCount: 0,

                        }
                    }
                }
                return chat;
            })
        })
    }

    async function createChat(u: User) {
        try {
            const { data } = await axios.post(
                `${chat_service}/api/v1/chat/new`,
                { otherUserId: u?._id },
                { withCredentials: true }
            );

            setSelectedUser(data.chatId);
            setShowAllUsers(false);
            await fetchChats();
        } catch (error) {
            toast.error("Failed to start chat")
        }
    }

    const handleMessageSend = async (e: any, imageFile?: File | null) => {
        e.preventDefault();

        if (!message.trim() && !imageFile) return

        if (!selectedUser) return;

        if (typingTimeout) {
            clearTimeout(typingTimeout);
            setTypingTimeout(null);
        }

        socket?.emit("stopTyping", {
            chatId: selectedUser,
            userId: loggedInUser?._id
        })

        try {
            const formData = new FormData();
            formData.append("chatId", selectedUser)

            if (message.trim()) {
                formData.append("text", message);
            }

            if (imageFile) {
                formData.append("image", imageFile);
            }

            const { data } = await axios.post(
                `${chat_service}/api/v1/chat/sendMessage`,
                formData,
                { withCredentials: true },
            )

            setMessages((prev) => {
                const currentMessages = prev || [];
                const messageExists = currentMessages.some(
                    (msg) => msg._id === data.data._id
                )

                if (!messageExists) {
                    return [...currentMessages, data.data]
                }
                return currentMessages
            })

            setMessage("")

            const displayText = imageFile ? "📸 image" : message

            moveChatToTop(
                selectedUser!,
                {
                    text: displayText,
                    sender: data.sender
                },
                false
            )
        } catch (error: any) {
            toast.error(error.response.data.message)
        }
    }

    async function handleTyping(value: string) {
        setMessage(value);

        if (!selectedUser || !socket) return;

        // Socket setup
        if (value.trim()) {
            socket.emit("typing", {
                chatId: selectedUser,
                userId: loggedInUser?._id
            })
        }

        if (typingTimeout) {
            clearTimeout(typingTimeout);
        }

        const timeout = setTimeout(() => {
            socket.emit("stopTyping", {
                chatId: selectedUser,
                userId: loggedInUser?._id
            })
        }, 2000)

        setTypingTimeout(timeout)
    }

    useEffect(() => {
        socket?.on("newMessage", (message) => {
            console.log("Received new message: ", message);
            if(selectedUser === message.chatId) {
                setMessages((prev) => {
                    const currentMessages = prev || [];
                    const messageExists = currentMessages.some(
                        (msg) => msg._id === message._id
                    )
                    if(!messageExists) {
                        return [...currentMessages, message]
                    }
                    return currentMessages
                })

                moveChatToTop(message.chatId, message, false)
            }
            else {
                moveChatToTop(message.chatId, message, true)
            }
        })

        socket?.on("messageSeen", (data) => {
            console.log("Message seen by ", data);

            if(selectedUser === data.chatId) {
                setMessages((prev) => {
                    if(!prev) return null;

                    return prev.map((msg) => {
                        if(msg.sender === loggedInUser?._id && data.messageIds && data.messageIds.includes(msg._id)) {
                            return {
                                ...msg,
                                seen: true,
                                seenAt: new Date().toString()
                            }
                        }
                        else if(msg.sender === loggedInUser?._id && !data.messageIds){
                            return {
                                ...msg,
                                seen: true,
                                seenAt: new Date().toString()
                            }
                        }
                        return msg;
                    })
                })
            }
              
        })

        socket?.on("userTyping", (data) => {
            console.log("received User typing", data);
            if (data.chatId === selectedUser && data.userId !== loggedInUser?._id) {
                setIsTyping(true);
            }
        });

        socket?.on("userStoppedTyping", (data) => {
            console.log("received User stopped typing", data);
            if (data.chatId === selectedUser && data.userId !== loggedInUser?._id) {
                setIsTyping(false);
            }
        });

        return () => {
            socket?.off("newMessage");
            socket?.off("messageSeen");
            socket?.off("userTyping");
            socket?.off("userStoppedTyping");
        }
    }, [socket, selectedUser, setChats, loggedInUser?._id])

    useEffect(() => {
        if (selectedUser) {
            fetchChat();
            setIsTyping(false);

            resetUnseenCount(selectedUser);

            socket?.emit("joinChat", selectedUser);
    
            return () => {
                socket?.emit("leaveChat", selectedUser);
                setMessages(null);
            }
        }

    }, [selectedUser, socket])

    useEffect(() => {
        return () => {
            if (typingTimeout) {
                clearTimeout(typingTimeout);
            }
        }
    }, [typingTimeout])

    if (loading) return <Loading />

    return (
        <div className="min-h-screen flex bg-gray-900 text-white relative overflow-hidden">
            <ChatSidebar
                sidebarOpen={sidebarOpen}
                setSidebarOpen={setSidebarOpen}
                showAllUsers={showAllUsers}
                setShowAllUsers={setShowAllUsers}
                users={users}
                loggedInUser={loggedInUser}
                chats={chats}
                selectedUser={selectedUser}
                setSelectedUser={setSelectedUser}
                handleLogout={handleLogout}
                createChat={createChat}
                onlineUsers={onlineUsers}
            />

            <div className="flex-1 flex flex-col justify-between p-4 backdrop-blur-xl bg-white/5 border border-white/10">
                <ChatHeader user={user} setSidebarOpen={setSidebarOpen} isTyping={isTyping} onlineUsers={onlineUsers} />
                <ChatMessages selectedUser={selectedUser} messages={messages} loggedInUser={loggedInUser} />
                <MessageInput selectedUser={selectedUser} message={message} setMessage={handleTyping} handleMessageSend={handleMessageSend} />
            </div>

        </div>

    )
};

export default ChatApp;
