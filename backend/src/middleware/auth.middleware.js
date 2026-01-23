import jwt from "jsonwebtoken"
import { db } from "../libs/db.js";
export const authmiddleware = async(req,res,next)=>{
    try {
        const token = req.cookies?.jwt;
        
        //..agar token nahi mila toh 
        if(!token){
            return res.status(401).json({
                message:"Unauthorized - No token provided"

            }) 
        }
        let decoded;
        try {
            //...jwt token ko verify karenge token 
            decoded = jwt.verify(token,process.env.JWT_SECRET);

        } catch (error) {

            return res.status(401).json({
                message:"Unauthorized - Inavalid Token "

            })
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
            return res.status(404).json({
                message:"User not found "
            });

        }
        req.user = user;
        next();


    } catch (error) {
        console.error("Error authenticating user ",error);
        res.status(500).json({
            message:"Error in authenticating user"
        });

    }
}
export const checkAdmin = async(req,res,next)=>{
    try {
        const userId = req.user.id;
        const user = await db.user.findUnique({
            where:{
                id:userId
            },
            select:{
                role:true
            } 

        },
        
    
    )
    if(!user || user.role !== "ADMIN"){
        return res.status(403).json({
            message:"Forbidden - you dont have permission to access the resource "


        })

        


    }
    next();

    } catch (error) {
        console.error("Error checking admins role ", error)
        res.status(500).json({
            message:"Error checking adimn role"
        })
    }
}