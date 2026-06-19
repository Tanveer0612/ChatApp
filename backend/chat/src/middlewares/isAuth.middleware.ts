import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

interface IUser extends Document{
    _id: string;
    name: string;
    email: string;
}

export interface AuthenticatedRequest extends Request {
    user?: IUser | null;
}

const isAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) : Promise<void> => {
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
        req.user = decodedToken.user;
    
        next();
    } catch (error) {
        res.status(401).json({message: "Unauthorized Request Please Login - JWT Error"})
    }
}

export default isAuth;