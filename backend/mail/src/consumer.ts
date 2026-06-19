import amqp from "amqplib";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

export const startSendOtpConsumer = async () => {
    try {
        const connection = await amqp.connect({
            protocol: "amqp",
            hostname: process.env.RABBITMQ_HOST,
            port: 5672,
            username: process.env.RABBITMQ_USERNAME,
            password: process.env.RABBITMQ_PASSWORD,
        });

        const channel = await connection.createChannel();

        const queueName = "send-otp";

        await channel.assertQueue(queueName, {durable:true});

        console.log("✅ Mail Service Consumer Started , Listening for Otp Emails");

        channel.consume(queueName, async (message) => {
            if(message){
                try {
                    const{to, subject, body} = JSON.parse(message.content.toString())

                    const transporter = nodemailer.createTransport({
                        host:"smtp.gmail.com",
                        port:465,
                        auth:{
                            user: process.env.EMAIL_USER,
                            pass: process.env.EMAIL_PASSWORD 
                        }
                    })

                    await transporter.sendMail({
                        from: "Tanveer's ChatApp",
                        to,
                        subject,
                        text: body
                    })

                    console.log(`OTP Email Sent to ${to}`);
                    console.log(process.env.EMAIL_USER, process.env.EMAIL_PASSWORD);
                    channel.ack(message);
                } catch (error) {
                    console.error("Failed to send OTP Email", error);
                }
            }
        })

    } catch (error) {
        console.error("Failed to start rabbit mq consumer", error);
        throw new Error("Failed to start rabbit mq consumer");
    }
}