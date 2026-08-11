import bcrypt from "bcryptjs"
import { db } from "../libs/db.js";
import { UserRole } from "@prisma/client";
import { sendError, sendSuccess } from "../libs/api-response.js";
import {
    clearAuthCookie,
    setAuthCookie,
    signAuthToken,
    toPublicUser
} from "../libs/auth.lib.js";

export const register = async(req,res)=>{
const {email,password, name} = req.body;
try {
    const existingUser = await db.user.findUnique({
        where:{
            email
        }
    })
    if(existingUser){
        return sendError(res, 400, "User already exist ")
    }
    const hashedPassword = await bcrypt.hash(password,12);
    const newUser = await db.user.create({
        data:{
            email,
            password:hashedPassword,
            name,
            role:UserRole.USER
        }
    })
    //..jwt token ke andar ham sirf id ko hi rakhenge ..
    //...USER ke info ko as a cookie install kara lenge ..token ke andar as a jwt name se install kar lenge

    setAuthCookie(res, signAuthToken(newUser.id))
    sendSuccess(res, 201, "User created successfully", { user: toPublicUser(newUser) })
} catch (error) {
    console.error("error creating user", error);
    sendError(res, 500, "error creating user")
}
}
export const login = async(req,res)=>{
    const {email,password} = req.body;

    // Input validation
    if(!email || !password){
        return sendError(res, 400, "Email and password are required")
    }

    // Type validation - bcrypt.compare requires string arguments
    if(typeof email !== 'string' || typeof password !== 'string'){
        return sendError(res, 400, "Email and password must be strings")
    }

    try {
        const user= await db.user.findUnique({
            where:{
                email
            }
        })
        //...agar user db mei nahhi mila toh ..
        if(!user){
            return sendError(res, 401, "User not found ")
        }

        // Check if user has a password (defensive check)
        if(!user.password){
            console.error("User found but password is null/undefined");
            return sendError(res, 500, "Account error - please contact support")
        }

        //Password..match kara rahe hai ..hamara password aand user jo login karte samay bhej raha hai

        const isMatch = await bcrypt.compare(password, user.password);
        //if password not match
        if(!isMatch){
            return sendError(res, 401, "Invalid crendentials")
        }
        //jwt token..assign karayenge .. jo token postman mei milega
        if(!process.env.JWT_SECRET){
            console.error("JWT_SECRET is not defined in environment variables");
            return sendError(res, 500, "Server configuration error")
        }
        const token = signAuthToken(user.id)
        setAuthCookie(res, token)
        sendSuccess(res, 200, "User Logged in Successfully", {
            token,
            user: toPublicUser(user)
        })

    } catch (error) {
        console.error("error login in  user ", error);
        sendError(
            res,
            500,
            "Error logging in user",
            process.env.NODE_ENV === 'development' ? error.message : undefined
        )

    }

}
export const logout = async(req,res)=>{
    try {
        clearAuthCookie(res)
        sendSuccess(res, 204, "User logged out successfully")
    } catch (error) {
        console.error("error logging out user", error);
        sendError(res, 500, "Error logging out user")

    }

}
export const check = async(req,res)=>{
    try {
        sendSuccess(res, 200, "User authenticated successfully", { user: req.user })
    } catch (error) {
        console.error("Error checking user", error);
        sendError(res, 500, "Error checking user")

    }

}
