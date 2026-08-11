import express  from "express"
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import authRoutes from "./routes/auth.routes.js";
import problemRoutes from "./routes/problem.routes.js";
import executionRoute from "./routes/executeCode.routes.js";
import submissionRoutes from "./routes/submission.Route.js";
import playslistRoutes from "./routes/playlist.routes.js";
import { getCorsOrigins, validateEnv } from "./libs/env.js";

dotenv.config();
validateEnv();

const app = express();
app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(cors({
    origin: getCorsOrigins(),
    credentials:true
}));

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false
}));

app.get("/", (req,res)=>{
    res.send("Hello, guys.....");
})

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/problems",problemRoutes);
app.use("/api/v1/execute-code", executionRoute);
app.use("/api/v1/submissions", submissionRoutes);
app.use("/api/v1/playlists", playslistRoutes);

const port = Number(process.env.PORT) || 8080;
app.listen(port, () =>{
    console.log(`Server is Running on port ${port}`)
})
