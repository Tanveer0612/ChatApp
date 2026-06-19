import dotenv from "dotenv";
dotenv.config();
import express from "express";
import connectDb from "./config/db.js";
import cookieParser from "cookie-parser";
import cors from "cors"
import chatRouter from "./routes/chat.routes.js";
import { app, server } from "./config/socket.js";

app.use(express.json({limit: "16kb"}));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());
app.use(cors({
    origin: process.env.FRONTEND_URL, // your frontend
    credentials: true
}))

app.use("/api/v1/chat", chatRouter);

connectDb()
.then(() => {
    const port = process.env.PORT || 8082;
    server.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
    });
})
.catch((error) => {
    console.log("❌ SERVER ERROR !!!", error);
}) 