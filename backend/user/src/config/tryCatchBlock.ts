import type { NextFunction, RequestHandler, Request, Response } from "express";

const tryCatchBlock = (handler: RequestHandler): RequestHandler => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            await handler(req, res, next);
        } catch (error: any) {
            next(error);
        }
    }
}

export default tryCatchBlock;