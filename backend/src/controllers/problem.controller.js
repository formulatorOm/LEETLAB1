import { db } from "../libs/db.js";
import {
  getjudge0LanguageId,
  submitBatch,
  pollbatchResults  // <-- correct case
} from "../libs/judge0.lib.js";

// ---------------- CREATE PROBLEM ----------------
export const createProblem = async (req, res) => {
  const { title, description, difficulty, tags, examples, constraints, testcases, codeSnippets, referenceSolutions } = req.body;

  if (req.user.role !== "ADMIN") {
    return res.status(403).json({ error: "You are not allowed to create a problem" });
  }

  try {
    for (const [language, solutionCode] of Object.entries(referenceSolutions)) {
      const languageId = getjudge0LanguageId(language);
      if (!languageId) {
        return res.status(400).json({ error: `Language ${language} is not supported` });
      }

      const submissions = testcases.map(({ input, output }) => ({
        source_code: solutionCode,
        language_id: languageId,
        stdin: input,
        expected_output: output
      }));

      const tokens = await submitBatch(submissions);
      const results = await pollbatchResults(tokens);

      for (let i = 0; i < results.length; i++) {
        if (results[i].status.id !== 3) {
          return res.status(400).json({
            error: `Testcase ${i + 1} failed for ${language}`,
            status: results[i].status.description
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

    return res.status(201).json({ message: "Problem created successfully", problem: newProblem });
  } catch (error) {
    console.error("ERROR creating problem:", error);
    return res.status(500).json({ error: "Failed to create problem", details: error.message });
  }
};

// ---------------- GET ALL PROBLEMS ----------------
export const getAllProblems = async (req, res) => {
  try {
    const problems = await db.problem.findMany();
    res.status(200).json(problems);
  } catch (error) {
    console.error("ERROR getting problems:", error);
    res.status(500).json({ error: "Failed to fetch problems", details: error.message });
  }
};

// ---------------- GET PROBLEM BY ID ----------------
export const getProblemsById = async (req, res) => {
  const { id } = req.params;
  try {
    const problem = await db.problem.findUnique({ where: { id: Number(id) } });
    if (!problem) return res.status(404).json({ error: "Problem not found" });
    res.status(200).json(problem);
  } catch (error) {
    console.error("ERROR getting problem by ID:", error);
    res.status(500).json({ error: "Failed to fetch problem", details: error.message });
  }
};

// ---------------- UPDATE PROBLEM ----------------
export const updateProblem = async (req, res) => {
  const { id } = req.params;
  if (req.user.role !== "ADMIN") return res.status(403).json({ error: "Forbidden" });

  try {
    const updatedProblem = await db.problem.update({
      where: { id: Number(id) },
      data: req.body
    });
    res.status(200).json({ message: "Problem updated", problem: updatedProblem });
  } catch (error) {
    console.error("ERROR updating problem:", error);
    res.status(500).json({ error: "Failed to update problem", details: error.message });
  }
};

// ---------------- DELETE PROBLEM ----------------
export const deleteProblem = async (req, res) => {
  const { id } = req.params;
  if (req.user.role !== "ADMIN") return res.status(403).json({ error: "Forbidden" });

  try {
    await db.problem.delete({ where: { id: Number(id) } });
    res.status(200).json({ message: "Problem deleted successfully" });
  } catch (error) {
    console.error("ERROR deleting problem:", error);
    res.status(500).json({ error: "Failed to delete problem", details: error.message });
  }
};

// ---------------- GET ALL PROBLEMS SOLVED BY USER ----------------
export const getAllProblemsSolvedByUser = async (req, res) => {
  try {
    // Placeholder: implement logic to fetch solved problems for req.user.id
    res.status(200).json({ message: "Function not implemented yet" });
  } catch (error) {
    console.error("ERROR fetching solved problems:", error);
    res.status(500).json({ error: "Failed to fetch solved problems", details: error.message });
  }
};
