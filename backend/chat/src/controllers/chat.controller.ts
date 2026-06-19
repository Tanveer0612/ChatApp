import { KillOthers } from "concurrently";
import tryCatchBlock from "../config/tryCatchBlock.js";
import type { AuthenticatedRequest } from "../middlewares/isAuth.middleware.js";
import { ChatModel } from "../models/chat.model.js";
import { MessagesModel } from "../models/messages.model.js";
import axios from "axios";
import { getRecieverSocketId, io } from "../config/socket.js";

export const createNewChat = tryCatchBlock(
    async (req: AuthenticatedRequest, res) => {
        const userId = req?.user?._id;
        if (!userId) {
            res.status(404).json({ message: "UserId Npt Found" });
            return;
        }

        const { otherUserId } = req.body;

        if (!otherUserId) {
            res.status(400).json({ message: "Other userId is invalid" });
            return;
        }

        const existingChat = await ChatModel.findOne({
            users: { $all: [userId, otherUserId], $size: 2 },
        });

        if (existingChat) {
            res.status(200).json({
                message: "Chat fetched",
                chatId: existingChat._id,
            });
            return;
        }

        const newChat = await ChatModel.create({
            users: [userId, otherUserId],
        });

        res.status(201).json({
            message: "New Chat Created",
            chatId: newChat._id,
        });
    },
);

export const fetchAllChats = tryCatchBlock(
    async (req: AuthenticatedRequest, res) => {
        const userId = req.user?._id;
        if (!userId) {
            res.status(404).json({ message: "UserId Not Found" });
            return;
        }

        const chats = await ChatModel.find({ users: userId }).sort({
            updatedAt: -1,
        });

        const chatWithUsersData = await Promise.all(
            chats.map(async (chat: any) => {
                const otherUserId = chat.users.find(
                    (_id: any) => _id.toString() !== userId,
                );

                const unseenCount = await MessagesModel.countDocuments({
                    chatId: chat._id,
                    sender: { $ne: userId },
                    seen: false,
                });

                try {
                    const { data } = await axios.get(
                        `${process.env.USER_SERVICE}/api/v1/user/get/${otherUserId}`,
                        {
                            headers: {
                                Cookie: req.headers.cookie || "",
                            },
                        },
                    );
                    // console.log("DATA: ", data);

                    return {
                        user: data,
                        chat: {
                            ...chat.toObject(),
                            latestMessage: chat.latestMessage || null,
                            unseenCount,
                        },
                    };
                } catch (error) {
                    console.log(error);
                    return {
                        user: { _id: otherUserId, name: "Unknown User" },
                        chat: {
                            ...chat.toObject(),
                            latestMessage: chat.latestMessage || null,
                            unseenCount,
                        },
                    };
                }
            }),
        );
        res.status(200).json({
            message: "Chats Fetched Successfully",
            chats: chatWithUsersData,
        });
    },
);

export const sendMessage = tryCatchBlock(
    async (req: AuthenticatedRequest, res) => {
        const senderId = req.user?._id;
        const { chatId, text } = req.body;
        const imageFile = req.file;

        if (!senderId) {
            res.status(401).json({ message: "Unauthorized Request" });
            return;
        }
        if (!chatId) {
            res.status(401).json({ message: "chatId Required" });
            return;
        }

        if (!text && !imageFile) {
            res.status(400).json({ message: "Either text or image required" });
            return;
        }

        const chat = await ChatModel.findById(chatId);
        if (!chat) {
            res.status(404).json({ message: "Chat not found" });
            return;
        }
        const isUserInChat = chat.users.some(
            (userId) => userId.toString() === senderId.toString(),
        );

        if (!isUserInChat) {
            res.status(403).json({
                message: "You are not a participant of this chat",
            });
            return;
        }

        const otherUserId = chat.users.find(
            (userId) => userId.toString() !== senderId.toString(),
        );

        if (!otherUserId) {
            res.status(404).json({ message: "otherUserId not found" });
            return;
        }

        // Define Socket -- later
        const receiverSocketId = getRecieverSocketId(otherUserId.toString());
        let isReceiverInChatRoom = false;

        if(receiverSocketId) {
            const receiverSocket = io.sockets.sockets.get(receiverSocketId)
            if(receiverSocket && receiverSocket.rooms.has(chatId)) {
                isReceiverInChatRoom = true;
            }
        }

        let messageData: any = {
            chatId: chatId,
            sender: senderId,
            seen: isReceiverInChatRoom,
            seenAt: isReceiverInChatRoom? new Date(): undefined,
        };

        if (imageFile) {
            messageData.image = {
                url: imageFile.path,
                publicId: imageFile.filename,
            };
            messageData.messageType = "image";
            messageData.text = text || "";
        } else {
            messageData.messageType = "text";
            messageData.text = text;
        }

        const message = new MessagesModel(messageData);

        const savedMessage = await message.save();

        const latestMessageText = imageFile ? "📷 Image" : text;

        await ChatModel.findByIdAndUpdate(
            chatId,
            {
                latestMessage: {
                    text: latestMessageText,
                    sender: senderId,
                },
                updatedAt: new Date(),
            },
            { new: true },
        );

        // EMIT SOCKET -- LATER
        io.to(chatId).emit("newMessage", savedMessage);

        if(receiverSocketId) {
            io.to(receiverSocketId).emit("newMessage", savedMessage);
        }

        const senderSocketId = getRecieverSocketId(senderId.toString());

        if(senderSocketId){
            io.to(senderSocketId).emit("newMessage", savedMessage)
        }

        if(isReceiverInChatRoom && senderSocketId) {
            io.to(senderSocketId).emit("messageSeen", {
                chatId: chatId,
                seenBy: otherUserId,
                messageIds: [savedMessage._id]
            })
        }

        res.status(201).json({
            message: "Message Sent Successfully",
            data: savedMessage,
            sender: senderId,
        });
    },
);

export const getMessagesByChat = tryCatchBlock(
    async (req: AuthenticatedRequest, res) => {
        const userId = req.user?._id;
        if (!userId) {
            res.status(401).json({ message: "Unauthorized Request" });
            return;
        }

        const { chatId } = req.params;
        if (!chatId) {
            res.status(400).json({ message: "ChatId is Required" });
            return;
        }

        const chat = await ChatModel.findById(chatId);
        if (!chat) {
            res.status(404).json({ message: "Chat Not Found" });
            return;
        }

        const isUserInChat = chat.users.some(
            (id) => id.toString() === userId.toString(),
        );

        if (!isUserInChat) {
            res.status(403).json({
                message: "You are not a participant of this chat",
            });
            return;
        }

        const messagesToMarkSeen = await MessagesModel.find({
            chatId: chatId,
            sender: { $ne: userId },
            seen: false,
        });

        await MessagesModel.updateMany(
            {
                chatId: chatId,
                sender: { $ne: userId },
                seen: false,
            },
            {
                seen: true,
                seenAt: new Date(),
            },
        );

        const messages = await MessagesModel.find({ chatId }).sort({
            createdAt: 1,
        });

        const otherUserId = chat.users.find(
            (id) => id.toString() !== userId.toString(),
        );
        console.log("OIUD: ", otherUserId)
        try {
            const { data } = await axios.get(
                `${process.env.USER_SERVICE}/api/v1/user/get/${otherUserId}`,
                {
                    headers: {
                        Cookie: req.headers.cookie || "",
                    },
                },
            );
            // console.log("DATA: ", data);
            
            if (!otherUserId) {
                res.status(404).json({ message: "otherUserId not found" });
                return;
            }
            // Socket Work
            if(messagesToMarkSeen.length > 0){
                const otherUserSocketId = getRecieverSocketId(otherUserId.toString())
                if(otherUserSocketId) {
                    io.to(otherUserSocketId).emit("messageSeen", {
                        chatId: chatId,
                        seenBy: userId,
                        messageIds: messagesToMarkSeen.map((msg) => msg._id)
                    })
                }
            }

            res.status(200).json({messages, user: data})
        } catch (error) {
            console.log(error);
            res.status(200).json({messages, user: {_id: otherUserId, name: "Unknown User"}})
         };
        
    },
);
