import type { CookieOptions } from "express";
import { generateAccessToken } from "../config/generateToken.js";
import { publishToQueue } from "../config/rabbitmq.js";
import { redisClient } from "../config/redis.js";
import tryCatchBlock from "../config/tryCatchBlock.js";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";
import { UserModel } from "../models/user.model.js";

export const loginUser = tryCatchBlock (async (req, res) => {
    const {email} = req.body;
    
    const rateLimitKey = `otp:rateLimit:${email}`;
    const rateLimit = await redisClient.get(rateLimitKey);
    if(rateLimit) {
        res.status(429).json({message: "Too many requests, please wait before requesting new otp"});
        return;
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString()

    const otpKey = `otp${email}`;
    await redisClient.set(otpKey, otp, {EX:300});
    await redisClient.set(rateLimitKey, "true", {EX:60}); 

    const message = {
        to: email,
        subject: "Login OTP Code",
        body: `Your OTP is ${otp}. It is valid for 5 minutes `
    }

    await publishToQueue("send-otp", message);

    res.status(200).json({message: "Otp Sent Successfully"});
})

export const logoutUser = tryCatchBlock( async (req: AuthenticatedRequest, res) => {
    res.clearCookie
    (
        "accessToken", 
        {
            httpOnly: true,
            secure: true,        // MUST be true in production (HTTPS)
            sameSite: "none",    // MUST be none for cross-domain
            path: "/"
        }
    );

    res.status(200).json({ message:"User logged out successfully"});
});

export const verifyUser = tryCatchBlock (async(req, res) => {
    const {email, otp: enteredOtp} = req.body;
    if(!email || !enteredOtp){
        res.status(400).json({message: "Email and OTP required"});
        return;
    }

    const otpKey = `otp${email}`;
    const storedOtp = await redisClient.get(otpKey);

    if(!storedOtp || storedOtp !== enteredOtp){
        res.status(400).json({message: "Invalid or incorrect otp entered"});
        return;
    }  

    await redisClient.del(otpKey);

    let user = await UserModel.findOne({email});

    if(!user){
        const name = email;
        user = await UserModel.create({name, email});
    }

    const accessToken = generateAccessToken(user);

    res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        maxAge: 1000 * 60 * 60 * 24 * 10,
        path: "/"
    });

    res.status(200).json({message: "User verified", user})
})

export const viewProfile = tryCatchBlock (async (req: AuthenticatedRequest, res) => {
    const user = req.user;
    if(!user){
        res.status(404).json({message: "User not found"});
    }
    res.status(200).json({message: "Your profile Fetched successfully", user})
})

export const updateProfile = tryCatchBlock (async (req: AuthenticatedRequest, res) => {
    const user = req.user;
    //  console.log("user:", user)

    if(!user){
        res.status(404).json({message: "User not found"});
        return;
    }

    const dbUser = await UserModel.findById(user?._id);
    // console.log("DBUSER:", dbUser)

    if (!dbUser) {
        return res.status(404).json({ message: "DB User not found" });
    }

    dbUser.name = req.body.name;
    await dbUser.save();

    const newToken = generateAccessToken(dbUser);

    res.cookie("accessToken", newToken, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        maxAge: 1000 * 60 * 60 * 24 * 10,
    });

    res.status(200).json({message: "User Updated Successfully", dbUser})
})

export const getAllUsers = tryCatchBlock(async (req: AuthenticatedRequest, res) => {
    const users = await UserModel.find();
    if(!users){
        res.status(404).json({message: "Error fetching all users"});
        return;
    }
    res.status(200).json({message: "All users fetched successfully", users});
})

export const getAUser = tryCatchBlock(async (req:AuthenticatedRequest, res) => {
    const user = await UserModel.findById (req.params._id);
    if(!user){
        res.status(404).json({message: "Params User not found"});
    }
    res.status(200).json({message: "Params User fetched successfully", user});

})