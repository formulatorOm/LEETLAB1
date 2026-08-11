import express from "express";
import { authmiddleware } from "../middleware/auth.middleware.js";
import { getAllSubmissions, getSubmissionsForProblem, getAllTheSubmissionsForProblem } from "../controllers/submission.controller.js";
const submissionRoutes = express.Router();
submissionRoutes.get("/get-all-submissions",authmiddleware, getAllSubmissions)
submissionRoutes.get("/get-submission/:problemId",authmiddleware, getSubmissionsForProblem)
submissionRoutes.get("/get-submission-count/:problemId",authmiddleware, getAllTheSubmissionsForProblem)


export default submissionRoutes;
