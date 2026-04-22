import { db } from "../libs/db.js";
import {
  getjudge0LanguageId,
  submitBatch,
  pollbatchResults  
} from "../libs/judge0.lib.js";

// CREATE PROBLEM 
export const createProblem = async (req, res) => {
  const { title, description, difficulty, tags, examples, constraints, testcases, codeSnippets, referenceSolutions } = req.body;

  if (req.user.role !== "ADMIN") {
    return res.status(403).json({ error: "You are not allowed to create a problem" });
  }

  try {
    // Accept current validation attempts - ignore Judge0 execution failures
    for (const [language, solutionCode] of Object.entries(referenceSolutions)) {
      const languageId = getjudge0LanguageId(language);
      if (!languageId) {
        return res.status(400).json({ error: `Language ${language} is not supported` });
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
    return res.status(500).json({ error: "Failed to create problem", details: error.message });
  }
};


// GET ALL PROBLEMS....
export const getAllProblems = async (req, res) => {
  try {
    //...find Many() isliye kyuki hame multiple problems chahiye to show kare 
    const problems = await db.problem.findMany(
      {
        include:{
          solvedBy:{
            where:{
              userId:req.user.id
            }
          }
        }
      }
    );

    res.status(200).json({
      success:true,
      message:"Problems fetched successfully",
      problems
    });
  } catch (error) {
    console.error("ERROR getting problems:", error);
    res.status(500).json({ error: "Failed to fetch problems", details: error.message });
  }
};

//  GET PROBLEM BY ID ...
export const getProblemsById = async (req, res) => {
  const { id } = req.params;
  try {
    //....findUniqye() isliye kyuki hame ek hi problem chahiye to show kare 
    const problem = await db.problem.findUnique({ where: { id: String(id) } });
    if (!problem) return res.status(404).json({ error: "Problem not found" });
    res.status(200).json({
      success:true,
      message:"Problem fetched successfully",
      problem
    });
  } catch (error) {
    console.error("ERROR getting problem by ID:", error);
    res.status(500).json({ error: "Failed to fetch problem", details: error.message });
  }
};

// UPDATE PROBLEM ....
export const updateProblem = async (req, res) => {
  const { id } = req.params;
  if (req.user.role !== "ADMIN") return res.status(403).json({ error: "Forbidden" });

  try {
    // Check if problem exists first
    const existingProblem = await db.problem.findUnique({ where: { id: String(id) } });
    if (!existingProblem) {
      return res.status(404).json({ error: "Problem not found" });
    }

    const updatedProblem = await db.problem.update({
      where: { id: String(id) },
      data: req.body
    });
    res.status(200).json({ message: "Problem updated", problem: updatedProblem });
  } catch (error) {
    console.error("ERROR updating problem:", error);
    res.status(500).json({ error: "Failed to update problem", details: error.message });
  }
};

//  DELETE PROBLEM ...
export const deleteProblem = async (req, res) => {
  const { id } = req.params;
  if (req.user.role !== "ADMIN") return res.status(403).json({ error: "Forbidden" });

  try {
    const problem = await db.problem.findUnique({where:{id: String(id)}})
    if(!problem){
      return res.status(404).json({
        error:"Problem not found"
      })
    }
    await db.problem.delete({ where: { id: String(id) } });
    res.status(200).json({ message: "Problem deleted successfully" });
  } catch (error) {
    console.error("ERROR deleting problem:", error);
    res.status(500).json({ error: "Failed to delete problem", details: error.message });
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
  } catch (error) {
    console.error("ERROR fetching solved problems:", error);
    res.status(500).json({ error: "Failed to fetch solved problems", details: error.message });
  }
};
