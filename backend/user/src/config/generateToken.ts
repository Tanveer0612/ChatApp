import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;
const ACCESS_TOKEN_EXPIRY  = process.env.ACCESS_TOKEN_EXPIRY;

if (!ACCESS_TOKEN_SECRET) {
  throw new Error("ACCESS_TOKEN_SECRET missing");
}

if (!ACCESS_TOKEN_EXPIRY) {
  throw new Error("ACCESS_TOKEN_EXPIRY missing");
}

export const generateAccessToken = (user: any) => {
  return jwt.sign(
    { user },
    ACCESS_TOKEN_SECRET as string,
    {
      expiresIn : ACCESS_TOKEN_EXPIRY as any,
    }
  );
};