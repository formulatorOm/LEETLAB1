import express from "express";
import { authmiddleware, checkAdmin } from "../middleware/auth.middleware.js";
import {
  createProblem,
  deleteProblem,
  getAllProblems,
  getAllProblemsSolvedByUser,
  getProblemsById,
  updateProblem
} from "../controllers/problem.controller.js";

const router = express.Router();

router.post("/create-problem", authmiddleware, checkAdmin, createProblem);
router.get("/get-all-problems", authmiddleware, getAllProblems);
router.get("/get-problem/:id", authmiddleware, getProblemsById);
router.put("/update-problem/:id", authmiddleware, checkAdmin, updateProblem);
router.delete("/delete-problem/:id", authmiddleware, checkAdmin, deleteProblem);
router.get("/get-solved-problem", authmiddleware, getAllProblemsSolvedByUser);

export default router;
