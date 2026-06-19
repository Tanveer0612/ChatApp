import dotenv from "dotenv";
dotenv.config();
import express from "express";
import connectDb from "./config/db.js";
import userRouter from "./routes/user.routes.js";
import { connectRabbitMQ } from "./config/rabbitmq.js";
import { connectRedis } from "./config/redis.js";
import  cookieParser from "cookie-parser";
import cors from "cors"

const app = express();
app.get("/", (req, res) => {
    res.send("Hello Captain Tanveer")
})

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());
app.use(cors({
    origin: process.env.FRONTEND_URL, // your frontend
    credentials: true
}));

app.use("/api/v1/user", userRouter);

connectRedis()
connectRabbitMQ()
connectDb()
.then(() => {
    const PORT = process.env.PORT || 8080;

    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
})
.catch((error) => {
    console.log("❌ SERVER ERROR !!!", error);
}) 

