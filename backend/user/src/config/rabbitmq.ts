import amqp from "amqplib";

let channel: amqp.Channel;

export const connectRabbitMQ = async () => {
    try {
        const connection = await amqp.connect({
            protocol: "amqp",
            hostname: process.env.RABBITMQ_HOST,
            port: 5672,
            username: process.env.RABBITMQ_USERNAME,
            password: process.env.RABBITMQ_PASSWORD,
        });

        channel = await connection.createChannel();

        console.log("✅ RabbitMQ Connected");
    } catch (error) {
        console.error("❌ RabbitMQ Connection Failed:", error);
        process.exit(1); // STOP EVERYTHING
    }
};

export const publishToQueue = async (queueName: string, message: any) => {
    if (!channel) {
        throw new Error("RabbitMQ channel not initialized");
    }

    await channel.assertQueue(queueName, { durable: true });

    const sent = channel.sendToQueue(
        queueName,
        Buffer.from(JSON.stringify(message)),
        { persistent: true },
    );

    if (!sent) {
        console.warn("⚠️ Message not sent (buffer full)");
    }
};
