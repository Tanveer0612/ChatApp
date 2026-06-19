import mongoose from "mongoose";

const connectDb = async () => {
    const url = process.env.MONGODB_URI;
    if(!url) {
        throw new Error("MONGODB_URI is not defined in environment variable")
    }

    try {   
        await mongoose.connect(url,{"dbName":"ChatAPP"});
        console.log("✅ MONGODB CONNECTED !!!")
    } catch (error) {
        console.error("❌ MONGODB CONNECTION FAILED", error);
        process.exit(1);
    }
}

export default connectDb