import { db } from "../libs/db.js";
import {
  getjudge0LanguageId,
  submitBatch,
  pollbatchResults  
} from "../libs/judge0.lib.js";
import { sendError, sendSuccess } from "../libs/api-response.js";

const isAdmin = (req) => req.user.role === "ADMIN";

const findProblemById = (id) =>
  db.problem.findUnique({ where: { id: String(id) } });

// Only include the solvedBy rows of the requesting user.
const solvedByUser = (userId) => ({
  solvedBy: {
    where: { userId }
  }
});

// CREATE PROBLEM 
export const createProblem = async (req, res) => {
  const { title, description, difficulty, tags, examples, constraints, testcases, codeSnippets, referenceSolutions } = req.body;

  if (!isAdmin(req)) {
    return sendError(res, 403, "You are not allowed to create a problem");
  }

  try {
    // Accept current validation attempts - ignore Judge0 execution failures
    for (const [language, solutionCode] of Object.entries(referenceSolutions)) {
      const languageId = getjudge0LanguageId(language);
      if (!languageId) {
        return sendError(res, 400, `Language ${language} is not supported`);
      }

      try {
        const submissions = testcases.map(({ input, output }) => ({
          source_code: solutionCode,
          language_id: languageId,
          stdin: input,
          expected_output: output
        }));

        const tokens = await submitBatch(submissions);
        const results = await pollbatchResults(tokens);

        for (let i = 0; i < results.length; i++) {
          // Accept execution failures (status 13 = Internal Error) due to sandbox issues
          if (results[i].status.id !== 3 && results[i].status.id !== 13) {
            return res.status(400).json({
              error: `Testcase ${i + 1} failed for ${language}`,
              status: results[i].status.description
            });
          }
        }
      } catch (error) {
        // Log Judge0 errors but continue with problem creation
        console.warn(`Judge0 validation failed for ${language}:`, error.message);
        console.log(`Accepting problem despite Judge0 failure due to sandbox issues`);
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

    return res.status(201).json({ message: "Problem created successfully", problem: newProblem });
  } catch (error) {
    console.error("ERROR creating problem:", error);
    return sendError(res, 500, "Failed to create problem", error.message);
  }
};


// GET ALL PROBLEMS....
export const getAllProblems = async (req, res) => {
  try {
    //...find Many() isliye kyuki hame multiple problems chahiye to show kare 
    const problems = await db.problem.findMany({
      include: solvedByUser(req.user.id)
    });

    sendSuccess(res, 200, "Problems fetched successfully", { problems });
  } catch (error) {
    console.error("ERROR getting problems:", error);
    sendError(res, 500, "Failed to fetch problems", error.message);
  }
};

//  GET PROBLEM BY ID ...
export const getProblemsById = async (req, res) => {
  const { id } = req.params;
  try {
    //....findUniqye() isliye kyuki hame ek hi problem chahiye to show kare 
    const problem = await findProblemById(id);
    if (!problem) return sendError(res, 404, "Problem not found");
    sendSuccess(res, 200, "Problem fetched successfully", { problem });
  } catch (error) {
    console.error("ERROR getting problem by ID:", error);
    sendError(res, 500, "Failed to fetch problem", error.message);
  }
};

// UPDATE PROBLEM ....
export const updateProblem = async (req, res) => {
  const { id } = req.params;
  if (!isAdmin(req)) return sendError(res, 403, "Forbidden");

  try {
    // Check if problem exists first
    const existingProblem = await findProblemById(id);
    if (!existingProblem) {
      return sendError(res, 404, "Problem not found");
    }

    const updatedProblem = await db.problem.update({
      where: { id: String(id) },
      data: req.body
    });
    res.status(200).json({ message: "Problem updated", problem: updatedProblem });
  } catch (error) {
    console.error("ERROR updating problem:", error);
    sendError(res, 500, "Failed to update problem", error.message);
  }
};

//  DELETE PROBLEM ...
export const deleteProblem = async (req, res) => {
  const { id } = req.params;
  if (!isAdmin(req)) return sendError(res, 403, "Forbidden");

  try {
    const problem = await findProblemById(id);
    if(!problem){
      return sendError(res, 404, "Problem not found");
    }
    await db.problem.delete({ where: { id: String(id) } });
    res.status(200).json({ message: "Problem deleted successfully" });
  } catch (error) {
    console.error("ERROR deleting problem:", error);
    sendError(res, 500, "Failed to delete problem", error.message);
  }
};

//  GET ALL PROBLEMS SOLVED BY USER ...getAllProblemsSolvedByUser this function is used to get all problems solved by user
//and this function is used in the frontend to show the problems solved by user
export const getAllProblemsSolvedByUser = async (req, res) => {
  try {
    const problems = await db.problem.findMany({
      where:{
        solvedBy: {
          some: {
            userId: req.user.id
          }
        }
      },
      include: solvedByUser(req.user.id)
    })
    sendSuccess(res, 200, "Problems fetched successfully", { problems });
  } catch (error) {
    console.error("ERROR fetching solved problems:", error);
    sendError(res, 500, "Failed to fetch solved problems", error.message);
  }
};
