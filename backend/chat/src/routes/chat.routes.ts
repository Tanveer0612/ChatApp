import { Router } from "express";
import { createNewChat, fetchAllChats, getMessagesByChat, sendMessage } from "../controllers/chat.controller.js";
import isAuth from "../middlewares/isAuth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const chatRouter = Router();

chatRouter.post("/new", isAuth, createNewChat);
chatRouter.get("/all", isAuth, fetchAllChats);
chatRouter.post("/sendMessage", isAuth, upload.single("image"), sendMessage);
chatRouter.get("/messages/:chatId", isAuth, getMessagesByChat)

export default chatRouter