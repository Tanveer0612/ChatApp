import type { NextFunction, Request, Response } from "express";
import type { IUser } from "../models/user.model.js";
import jwt, { type JwtPayload } from "jsonwebtoken";

export interface AuthUser {
    _id: string;
    name: string;
    email: string;
}

export interface AuthenticatedRequest extends Request {
    user?: AuthUser,
}

export const isAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;
        const token = req.cookies?.accessToken || (authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null);
        if(!token){
            res.status(401).json({message:"Unauthorized Request - No Token"});
            return;
        }

        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET as string) as JwtPayload;

        if(!decodedToken){
            res.status(401).json({message: "Invalid Token"});
            return;
        }
        // console.log("DECODED:", decodedToken);
        req.user = decodedToken.user;

        next();
    } catch (error) {
        res.status(401).json({message: "Unauthorized Request Please Login - JWT Error"})
    }
}