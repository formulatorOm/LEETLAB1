import jwt from "jsonwebtoken"
import { db } from "../libs/db.js";
import { ApiError, asyncHandler } from "../libs/apiError.js";

export const authmiddleware = asyncHandler(async(req,res,next)=>{
        const token = req.cookies?.jwt;

        //..agar token nahi mila toh 
        if(!token){
            throw new ApiError(401, "Unauthorized - No token provided");
        }
        let decoded;
        try {
            //...jwt token ko verify karenge token 
            decoded = jwt.verify(token,process.env.JWT_SECRET);

        } catch (error) {
            throw new ApiError(401, "Unauthorized - Invalid token", { cause: error });
        }
        //hamare token mei id hai .. usee hi hum db ko hit karenge 
        //...user ko find unique karo uske id se 
        const user = await db.user.findUnique({
            where:{
                id:decoded.id

            },
            select :{
                id :true,
                image:true,
                name:true,
                email:true,
                role:true,

            }
        });
        if(!user){
            throw new ApiError(401, "Unauthorized - User no longer exists");
        }
        req.user = user;
        next();
})
export const checkAdmin = asyncHandler(async(req,res,next)=>{
    if(!req.user || req.user.role !== "ADMIN"){
        throw new ApiError(403, "Forbidden - you don't have permission to access this resource");
    }
    next();
})
