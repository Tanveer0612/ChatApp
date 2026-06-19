import { Router } from "express";
import { getAllUsers, getAUser, loginUser, logoutUser, updateProfile, verifyUser, viewProfile } from "../controllers/user.controller.js";
import { isAuth } from "../middlewares/auth.middleware.js";

const userRouter = Router();

userRouter.post("/login", loginUser);
userRouter.post("/logout", logoutUser);
userRouter.post("/verify", verifyUser);
userRouter.get("/me", isAuth, viewProfile);
userRouter.post("/update", isAuth, updateProfile);
userRouter.get("/getAll", isAuth, getAllUsers);
userRouter.get("/get/:_id", isAuth, getAUser);

export default userRouter;