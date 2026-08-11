import { db } from "../libs/db.js";

export const getAllSubmissions = async (req, res) => {
    //
    try {
        const userId = req.user.id;
        const submission = await db.submission.findMany({
            where:{
                userId: userId,

            }
        })
        res.status(200).json({
            success: true,
            message: "Submissions fetched successfully",
            data: submission
        })
    } catch (error) {
        console.error("ERROR fetching submissions:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch submissions"
        })
    }
}
export const getSubmissionsForProblem = async (req, res) => {
    try {
        const userId = req.user.id;
        const problemId = req.params.problemId;
        const submissions = await db.submission.findMany({
            where:{
                userId: userId,
                problemId: problemId
            }
        })
        res.status(200).json({
            success: true,
            message: "Submissions fetched successfully",
            data: submissions
        })
    } catch (error) {
        console.error("ERROR fetching submissions for problem:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch submissions"
        })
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
        res.status(200).json({
            success: true,
            message: "Submissions fetched successfully",
            count: submission
        })
    } catch (error) {
        console.error("ERROR counting submissions:", error);
        res.status(500).json({
            success: false,
            message: "Failed to count submissions"
        })
    }
}
