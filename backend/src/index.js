import express  from "express"
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";

import authRoutes from "./routes/auth.routes.js";
import problemRoutes from "./routes/problem.routes.js";
import executionRoute from "./routes/executeCode.routes.js";
import submissionRoutes from "./routes/submission.Route.js";
import playslistRoutes from "./routes/playlist.routes.js";
//import { validateConfig } from "./libs/judge0.lib.js";
 
dotenv.config();
//validateConfig();

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin:"http://localhost:5173/",
    credentials:true
}));




  
app.use(express.json());
app.get("/", (req,res)=>{
    res.send("Hello, guys.....");
})

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/problems",problemRoutes);
app.use("/api/v1/execute-code", executionRoute);
app.use("/api/v1/submissions", submissionRoutes);
app.use("/api/v1/playlists", playslistRoutes);



app.listen(8080, () =>{
    console.log("Server is Running ")
})
