import express from "express";
import rateLimit from "express-rate-limit";
import { check, login, logout, register } from "../controllers/auth.controllers.js";
import { authmiddleware } from "../middleware/auth.middleware.js";

const authRoutes = express.Router();

const credentialsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts, please try again later" }
});

 authRoutes.post("/register", credentialsLimiter, register)
 authRoutes.post("/login", credentialsLimiter, login)
 authRoutes.post("/logout",authmiddleware,logout)
 authRoutes.get("/check",authmiddleware,check)



export default authRoutes;
