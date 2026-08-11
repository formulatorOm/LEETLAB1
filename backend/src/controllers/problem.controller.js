import { db } from "../libs/db.js";
import { ApiError, asyncHandler } from "../libs/apiError.js";
import {
  getjudge0LanguageId,
  submitBatch,
  pollbatchResults  
} from "../libs/judge0.lib.js";

// CREATE PROBLEM 
export const createProblem = asyncHandler(async (req, res) => {
  const { title, description, difficulty, tags, examples, constraints, testcases, codeSnippets, referenceSolutions } = req.body;

  if (req.user.role !== "ADMIN") {
    throw new ApiError(403, "You are not allowed to create a problem");
  }

  if (!referenceSolutions || typeof referenceSolutions !== "object") {
    throw new ApiError(400, "referenceSolutions must be provided");
  }
  if (!Array.isArray(testcases) || testcases.length === 0) {
    throw new ApiError(400, "At least one testcase is required");
  }

  // Every reference solution must pass every testcase before the problem is stored.
  // Validation can be turned off explicitly (e.g. no Judge0 sandbox locally), but it
  // is never skipped just because Judge0 failed.
  const skipValidation = process.env.SKIP_JUDGE0_VALIDATION === "true";
  if (skipValidation) {
    console.warn("SKIP_JUDGE0_VALIDATION=true: storing problem without validating reference solutions");
  }

  for (const [language, solutionCode] of Object.entries(referenceSolutions)) {
    const languageId = getjudge0LanguageId(language);
    if (!languageId) {
      throw new ApiError(400, `Language ${language} is not supported`);
    }

    if (skipValidation) continue;

    const submissions = testcases.map(({ input, output }) => ({
      source_code: solutionCode,
      language_id: languageId,
      stdin: input,
      expected_output: output
    }));

    const tokens = (await submitBatch(submissions)).map((submission) => submission.token);
    const results = await pollbatchResults(tokens);

    for (let i = 0; i < results.length; i++) {
      if (results[i].status.id !== 3) {
        throw new ApiError(400, `Testcase ${i + 1} failed for ${language}`, {
          details: results[i].status.description
        });
      }
    }
  }

  const newProblem = await db.problem.create({
    data: {
      title,
      description,
      difficulty,
      tags,
      examples,
      constraints,
      testcases,
      codeSnippets,
      referenceSolutions,
      userId: req.user.id
    }
  });

  return res.status(201).json({
    success: true,
    message: "Problem created successfully",
    problem: newProblem
  });
});


// GET ALL PROBLEMS....
export const getAllProblems = asyncHandler(async (req, res) => {
  //...find Many() isliye kyuki hame multiple problems chahiye to show kare 
  const problems = await db.problem.findMany({
    include:{
      solvedBy:{
        where:{
          userId:req.user.id
        }
      }
    }
  });

  res.status(200).json({
    success:true,
    message:"Problems fetched successfully",
    problems
  });
});

//  GET PROBLEM BY ID ...
export const getProblemsById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  //....findUniqye() isliye kyuki hame ek hi problem chahiye to show kare 
  const problem = await db.problem.findUnique({ where: { id: String(id) } });
  if (!problem) throw new ApiError(404, "Problem not found");
  res.status(200).json({
    success:true,
    message:"Problem fetched successfully",
    problem
  });
});

// UPDATE PROBLEM ....
export const updateProblem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (req.user.role !== "ADMIN") throw new ApiError(403, "Forbidden");

  // Check if problem exists first
  const existingProblem = await db.problem.findUnique({ where: { id: String(id) } });
  if (!existingProblem) {
    throw new ApiError(404, "Problem not found");
  }

  const updatedProblem = await db.problem.update({
    where: { id: String(id) },
    data: req.body
  });
  res.status(200).json({
    success: true,
    message: "Problem updated",
    problem: updatedProblem
  });
});

//  DELETE PROBLEM ...
export const deleteProblem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (req.user.role !== "ADMIN") throw new ApiError(403, "Forbidden");

  const problem = await db.problem.findUnique({where:{id: String(id)}})
  if(!problem){
    throw new ApiError(404, "Problem not found");
  }
  await db.problem.delete({ where: { id: String(id) } });
  res.status(200).json({
    success: true,
    message: "Problem deleted successfully"
  });
});

//  GET ALL PROBLEMS SOLVED BY USER ...getAllProblemsSolvedByUser this function is used to get all problems solved by user
//and this function is used in the frontend to show the problems solved by user
export const getAllProblemsSolvedByUser = asyncHandler(async (req, res) => {
  const problems = await db.problem.findMany({
    where:{
      solvedBy: {
        some: {
          userId: req.user.id
        }
      }
    },
    include:{
      solvedBy:{
        where:{
          userId: req.user.id
        }
      }
    }
  })
  res.status(200).json({
    success:true,
    message:"Problems fetched successfully",
    problems
  });
});
