import express  from "express"
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.routes.js";
import problemRoutes from "./routes/problem.routes.js";
//import { validateConfig } from "./libs/judge0.lib.js";
 
dotenv.config();
//validateConfig();

const app = express();
app.use(express.json());
app.use(cookieParser());




  
app.use(express.json());
app.get("/", (req,res)=>{
    res.send("Hello, guys.....");
})

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/problems",problemRoutes)


app.listen(8080, () =>{
    console.log("Server is Running ")
})
