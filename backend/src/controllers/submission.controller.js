import { db } from "../libs/db.js";
import { sendFailure, sendSuccess } from "../libs/api-response.js";

export const getAllSubmissions = async (req, res) => {
    //
    try {
        const userId = req.user.id;
        const submission = await db.submission.findMany({
            wher:{
                userId: userId,

            }
        })
        sendSuccess(res, 200, "Submissions fetched successfully", { data: submission })
    } catch (error) {
        sendFailure(res, 500, error.message)
    }
}
export const getSubmissionsForProblem = async (req, res) => {
    try {
        const userId = req.use.id;
        const problemId = req.params.problem.id;
        const submissions = await db.submission.findMany({
            where:{
                userId: userId,
                problemId: problemId
            }
        })
        sendSuccess(res, 200, "Submissions fetched successfully", { data: submissions })
    } catch (error) {
        sendFailure(res, 500, error.message)
    }
}
export const getAllTheSubmissionsForProblem = async (req, res) => {
    try {
        const problemId = req.params.problemId;
        const submission = await db.submission.count({
            where:{
                problemId: problemId
            }
        })
        sendSuccess(res, 200, "Submissions fetched successfully", { count: submission })
    } catch (error) {
        sendFailure(res, 500, error.message)
    }
}
