import bcrypt from "bcryptjs"
import { db } from "../libs/db.js";
import { UserRole } from "@prisma/client";
import jwt from "jsonwebtoken";

export const register = async(req,res)=>{
const {email,password, name} = req.body;
try {
    const existingUser = await db.user.findUnique({
        where:{
            email
        }
    })
    if(existingUser){
        return res.status(400).json({
            error:"User already exist "
        })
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

    const token = jwt.sign({id:newUser.id}, process.env.JWT_SECRET,{
        expiresIn:"7d"
    })
    //...USER ke info ko as a cookie install kara lenge ..token ke andar as a jwt name se install kar lenge 


    res.cookie("jwt", token,{
        httpOnly:true,
        sameSite:"strict",
        secure:process.env.NODE_ENV !== "development", 
        maxAge : 1000*60*60*24*7 // 7 days 


    })
    res.status(201).json({
        success:true,
        message:"User created successfully",
        user:{
            id:newUser.id,
            email:newUser.email,
            name:newUser.name,
            role:newUser.role,
            image:newUser.image

        }
    })
} catch (error) {
    console.error("error creating user", error);
    res.status(500).json({
        error:"error creating user"
    })

    
}
}
export const login = async(req,res)=>{
    const {email,password} = req.body;
    
    // Input validation
    if(!email || !password){
        return res.status(400).json({
            error:"Email and password are required"
        })
    }
    
    // Type validation - bcrypt.compare requires string arguments
    if(typeof email !== 'string' || typeof password !== 'string'){
        return res.status(400).json({
            error:"Email and password must be strings"
        })
    }
    
    try {
        const user= await db.user.findUnique({
            where:{
                email
            }
        })
        //...agar user db mei nahhi mila toh ..
        if(!user){
            return res.status(401).json({
                error:"User not found "
            })
        }
        
        // Check if user has a password (defensive check)
        if(!user.password){
            console.error("User found but password is null/undefined");
            return res.status(500).json({
                error:"Account error - please contact support"
            })
        }
        
        //Password..match kara rahe hai ..hamara password aand user jo login karte samay bhej raha hai 
        
        const isMatch = await bcrypt.compare(password, user.password);
        //if password not match
        if(!isMatch){
            return res.status(401).json({
                error:"Invalid crendentials"
            })
        }
        //jwt token..assign karayenge .. jo token postman mei milega 
       //...jwt token setup ..kar rahe hai
        if(!process.env.JWT_SECRET){
            console.error("JWT_SECRET is not defined in environment variables");
            return res.status(500).json({
                error:"Server configuration error"
            })
        }
        const token = jwt.sign({
            id:user.id
        },
    process.env.JWT_SECRET,{
        expiresIn:"7d"

    })
    res.cookie("jwt", token,{
        httpOnly:true,
        sameSite:"strict",
        secure:process.env.NODE_ENV !== "development",
        maxAge:1000*60*60*24*7 //7 days

    })
    res.status(200).json({
        success:true,
        token,
        message:"User Logged in Successfully",
        user:{
            id:user.id,
            email:user.email,
            name:user.name,
            role:user.role,
            image:user.image

        }
    })

    } catch (error) {
        console.error("error login in  user ", error);
        res.status(500).json({
            error:"Error logging in user",
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        })

    }

}
export const logout = async(req,res)=>{
    try {
        res.clearCookie("jwt", {
            httpOnly:true,
            sameSite:"strict",
            secure:process.env.NODE_ENV !== "development",

        })
        res.status(204).json({
            success:true,
            message:"User logged out successfully"

        })
    } catch (error) {
        console.error("error logging out user", error);
        res.status(500).json({
            error:"Error logging out user"
        })
        
    }

}
export const check = async(req,res)=>{
    try {
         res.status(200).json({
            success:true,
            message:"User authenticated successfully",
            user:req.user
         })
    } catch (error) {
        console.error("Error checking user", error);
        res.status(500).json({
            error:"Error checking user"

        })

        
    }

}