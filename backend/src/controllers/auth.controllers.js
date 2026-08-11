import bcrypt from "bcryptjs"
import { db } from "../libs/db.js";
import { UserRole } from "@prisma/client";
import jwt from "jsonwebtoken";
import { ApiError, asyncHandler } from "../libs/apiError.js";

const cookieOptions = {
    httpOnly:true,
    sameSite:"strict",
    secure:process.env.NODE_ENV !== "development",
};

export const register = asyncHandler(async(req,res)=>{
const {email,password, name} = req.body;
    if(!email || !password || !name){
        throw new ApiError(400, "Name, email and password are required");
    }
    if(typeof email !== 'string' || typeof password !== 'string' || typeof name !== 'string'){
        throw new ApiError(400, "Name, email and password must be strings");
    }
    const existingUser = await db.user.findUnique({
        where:{
            email
        }
    })
    if(existingUser){
        throw new ApiError(409, "User already exists");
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
        ...cookieOptions,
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
})
export const login = asyncHandler(async(req,res)=>{
    const {email,password} = req.body;

    // Input validation
    if(!email || !password){
        throw new ApiError(400, "Email and password are required");
    }

    // Type validation - bcrypt.compare requires string arguments
    if(typeof email !== 'string' || typeof password !== 'string'){
        throw new ApiError(400, "Email and password must be strings");
    }

    const user= await db.user.findUnique({
        where:{
            email
        }
    })
    //...agar user db mei nahhi mila toh ..
    if(!user || !user.password){
        throw new ApiError(401, "Invalid credentials");
    }

    //Password..match kara rahe hai ..hamara password aand user jo login karte samay bhej raha hai
    const isMatch = await bcrypt.compare(password, user.password);
    //if password not match
    if(!isMatch){
        throw new ApiError(401, "Invalid credentials");
    }
    //jwt token..assign karayenge .. jo token postman mei milega
    const token = jwt.sign({
        id:user.id
    },
    process.env.JWT_SECRET,{
        expiresIn:"7d"

    })
    res.cookie("jwt", token,{
        ...cookieOptions,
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
})
export const logout = asyncHandler(async(req,res)=>{
    res.clearCookie("jwt", cookieOptions);
    res.status(200).json({
        success:true,
        message:"User logged out successfully"
    })
})
export const check = asyncHandler(async(req,res)=>{
    res.status(200).json({
        success:true,
        message:"User authenticated successfully",
        user:req.user
    })
})
