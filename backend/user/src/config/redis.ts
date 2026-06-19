import { createClient, type RedisClientType } from "redis";

let redisClient: RedisClientType;

export const connectRedis = async () => {
    try {
        const redisUrl = process.env.REDIS_URL;

        if (!redisUrl) {
            throw new Error(
                "REDIS_URL is not defined in environment variables",
            );
        }

        redisClient = createClient({
            url: redisUrl,
        });

        redisClient.on("error", (err: any) => {
            console.error("Redis Client Error", err);
        });

        await redisClient.connect();

        console.log("✅ Redis Connected");
    } catch (error) {
        console.error("❌ Redis Connection Failed", error);
        process.exit(1);
    }
};

export { redisClient };
