import { db } from "../libs/db.js";
import { sendFailure, sendServerError, sendSuccess } from "../libs/api-response.js";

const PLAYLIST_WITH_PROBLEMS = {
    problems:{
        include:{
            problem:true
        }
    }
};

// Loads a playlist only when it belongs to the given user, otherwise null.
const findOwnedPlaylist = async (playlistId, userId, include) => {
    const playlist = await db.playlist.findUnique({
        where: { id: playlistId },
        ...(include ? { include } : {})
    });
    return playlist && playlist.userId === userId ? playlist : null;
};

const hasProblemIds = (problemIds) =>
    Array.isArray(problemIds) && problemIds.length > 0;

export const createPlaylist = async(req,res)=>{
    try {
        const {name, description} = req.body;
        const userId = req.user.id;
        const playlist = await db.playlist.create({
            data:{
                name,
                description,
                userId
            }
        });
        sendSuccess(res, 201, "Playlist created successfully", { playlist });
    } catch (error) {
        sendServerError(res, error);
    }
}
export const getAllListDetails = async(req,res)=>{
    try {
        const playlists = await db.playlist.findMany({
            where:{
                userId: req.user.id
            },
            include: PLAYLIST_WITH_PROBLEMS
        });

        sendSuccess(res, 200, "Playlists fetched successfully", { playlists });
    } catch (error) {
        sendServerError(res, error);
    }
}
///harr  ek playlist ka details
export const getPlayListDetails = async(req,res)=>{
    const {playlistId} = req.params;
    try {
        const playlist = await findOwnedPlaylist(playlistId, req.user.id, PLAYLIST_WITH_PROBLEMS);

        if(!playlist){
            return sendFailure(res, 404, "Playlist not found");
        }

        sendSuccess(res, 200, "Playlist details fetched successfully", { playlist });
    } catch (error) {
        sendServerError(res, error);
    }
}
export const addProblemToPlaylist = async(req,res)=>{
    const {playlistId} = req.params;
    const {problemIds} = req.body;
    try {
        if(!hasProblemIds(problemIds)){
            return sendFailure(res, 400, "Invalid problem IDs");
        }

        const playlist = await findOwnedPlaylist(playlistId, req.user.id);
        if(!playlist){
            return sendFailure(res, 404, "Playlist not found");
        }

        // Create records for each problem in the playlist
        const problemsInPlaylist = await db.problemInPlaylist.createMany({
            data: problemIds.map(problemId => ({
                playlistId,
                problemId
            }))
        })

        sendSuccess(res, 201, "Problems added to playlist successfully", { problemsInPlaylist });
    } catch (error) {
        sendServerError(res, error);
    }
}
export const deletePlaylist = async(req,res)=>{
    const {playlistId} = req.params;
    try {
        const playlist = await findOwnedPlaylist(playlistId, req.user.id);
        if(!playlist){
            return sendFailure(res, 404, "Playlist not found");
        }

        const deletedPlaylist = await db.playlist.delete({
            where:{
                id:playlistId
            }
        })
        sendSuccess(res, 200, "Playlist deleted successfully", { playlist: deletedPlaylist });
    } catch (error) {
        sendServerError(res, error);
    }
}
export const removeProblemFromPlaylist = async(req,res)=>{
    const {playlistId}= req.params;
    const {problemIds}= req.body;
    try {
        //if problemIds is not an array or empty array
        if(!hasProblemIds(problemIds)){
            return sendFailure(res, 400, "Invalid problem IDs");
        }

        const playlist = await findOwnedPlaylist(playlistId, req.user.id);
        if(!playlist){
            return sendFailure(res, 404, "Playlist not found");
        }

        const deletedProblems = await db.problemInPlaylist.deleteMany({
            where:{
                playlistId,
                problemId:{
                    //in means where problemId is in the problemIds array
                    in:problemIds
                }
            }
        })

        sendSuccess(res, 200, "Problems removed from playlist successfully", {
            deletedCount: deletedProblems.count
        });
    } catch (error) {
        sendServerError(res, error);
    }
}
