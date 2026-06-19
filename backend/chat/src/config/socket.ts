import { Server, Socket } from "socket.io";
import express from "express";
import http from "http"

const app = express();

const server = http.createServer(app);

const io = new Server(server, {
    cors:{
        origin: "*",
        methods: ["GET", "POST"]
    }
})

const userSocketMap: Record<string, string> = {};

export const getRecieverSocketId = (receiverId: string): string | undefined => {
    return userSocketMap[receiverId]
}

io.on("connection", (socket: Socket) => {
    console.log("User Connected", socket.id);

    const userId = socket.handshake.query.userId as string | undefined

    if(userId && userId !== "undefined"){
        userSocketMap[userId] = socket.id;
        console.log(`User ${userId} mapped to socket ${socket.id}`)
    }

    // ✅ 1. Send current users to THIS user (instant sync)
    socket.emit("getOnlineUsers", Object.keys(userSocketMap));

    // ✅ 2. Update ALL OTHER users
    socket.broadcast.emit("getOnlineUsers", Object.keys(userSocketMap));

    // ✅ 3. Allow manual request (backup)
    socket.on("getOnlineUsersRequest", () => {
        socket.emit("getOnlineUsers", Object.keys(userSocketMap));
    });


    if(userId) {
        socket.join(userId);
    }

    socket.on("typing", (data) => {
        console.log(`User ${data.userId} is typing in chat ${data.chatId}`);
        socket.to(data.chatId).emit("userTyping", {
            chatId: data.chatId,
            userId: data.userId
        })
    })

    socket.on("stopTyping", (data) => {
        console.log(`User ${data.userId} stopped typing in chat ${data.chatId}`);
        socket.to(data.chatId).emit("userStoppedTyping", {
            chatId: data.chatId,
            userId: data.userId
        })
    })

    socket.on("joinChat", (chatId) => {
        socket.join(chatId);
        console.log(`User ${userId} joined chatroom ${chatId}`);
    })

    socket.on("leaveChat", (chatId) => {
        socket.leave(chatId);
        console.log(`User ${userId} left chatroom ${chatId}`);
    })
    
    socket.on("disconnect", () => { 
        console.log("User Disconnected", socket.id);

        if(userId) {
            delete userSocketMap[userId];
            console.log(`User ${userId} removed from online users`);
            io.emit("getOnlineUsers", Object.keys(userSocketMap));
        }
    })

    socket.on("connect_error", (error) => {
        console.log("Socket Connection Error", error);
    })
})

export { app, server, io }