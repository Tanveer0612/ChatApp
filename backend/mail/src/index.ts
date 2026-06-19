import express from "express";
import dotenv from "dotenv"
import { startSendOtpConsumer } from "./consumer.js";
dotenv.config()

const app = express();
startSendOtpConsumer();

const PORT = process.env.PORT

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`)
})