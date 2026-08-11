import { db } from "../libs/db.js";
import { ApiError, asyncHandler } from "../libs/apiError.js";

const findOwnedPlaylist = async (playlistId, userId) => {
    const playlist = await db.playlist.findUnique({
        where: { id: playlistId }
    });
    if (!playlist || playlist.userId !== userId) {
        throw new ApiError(404, "Playlist not found");
    }
    return playlist;
};

export const createPlaylist = asyncHandler(async(req,res)=>{
    const {name, description} = req.body;
    if(!name || typeof name !== "string"){
        throw new ApiError(400, "Playlist name is required");
    }
    const playlist = await db.playlist.create({
        data:{
            name,
            description,
            userId: req.user.id
        }
    });
    res.status(201).json({
        success: true,
        message: "Playlist created successfully",
        playlist
    });
})
export const getAllListDetails = asyncHandler(async(req,res)=>{
    const playlists = await db.playlist.findMany({
        where:{
            userId: req.user.id
        },
        include:{
            problems:{
                include:{
                    problem:true
                }
            }
        }
    });

    res.status(200).json({
        success: true,
        message: "Playlists fetched successfully",
        playlists
    })
})
///harr  ek playlist ka details
export const getPlayListDetails = asyncHandler(async(req,res)=>{
    const {playlistId} = req.params;
    await findOwnedPlaylist(playlistId, req.user.id);

    const playlist = await db.playlist.findUnique({
        where:{
            id:playlistId
        },
        include:{
            problems:{
                include:{
                    problem:true
                }
            }
        }
    })

    res.status(200).json({
        success: true,
        message: "Playlist details fetched successfully",
        playlist
    })
})
export const addProblemToPlaylist = asyncHandler(async(req,res)=>{
    const {playlistId} = req.params;
    const {problemIds} = req.body;
    if(!Array.isArray(problemIds) || problemIds.length === 0){
        throw new ApiError(400, "problemIds must be a non-empty array");
    }

    await findOwnedPlaylist(playlistId, req.user.id);

    const existingProblems = await db.problem.findMany({
        where: { id: { in: problemIds } },
        select: { id: true }
    });
    const missingProblemIds = problemIds.filter(
        (id) => !existingProblems.some((problem) => problem.id === id)
    );
    if (missingProblemIds.length > 0) {
        throw new ApiError(404, `Problem(s) not found: ${missingProblemIds.join(", ")}`);
    }

    // Create records for each problem in the playlist
    const problemsInPlaylist = await db.problemInPlaylist.createMany({
        data: problemIds.map(problemId => ({
            playlistId,
            problemId
        })),
        skipDuplicates: true
    })

    res.status(201).json({
        success: true,
        message: "Problems added to playlist successfully",
        addedCount: problemsInPlaylist.count
    })
})
export const deletePlaylist = asyncHandler(async(req,res)=>{
    const {playlistId} = req.params;
    await findOwnedPlaylist(playlistId, req.user.id);

    const deletedPlaylist = await db.playlist.delete({
        where:{
            id:playlistId
        }
    })
    res.status(200).json({
        success: true,
        message: "Playlist deleted successfully",
        playlist: deletedPlaylist
    })
})
export const removeProblemFromPlaylist = asyncHandler(async(req,res)=>{
    const {playlistId}= req.params;
    const {problemIds}= req.body;
    //if problemIds is not an array or empty array
    if(!Array.isArray(problemIds) || problemIds.length === 0){
        throw new ApiError(400, "problemIds must be a non-empty array");
    }

    await findOwnedPlaylist(playlistId, req.user.id);

    const deletedProblems = await db.problemInPlaylist.deleteMany({
        where:{
            playlistId,
            problemId:{
                //in means where problemId is in the problemIds array
                in:problemIds
            }
        }
    })

    res.status(200).json({
        success: true,
        message: "Problems removed from playlist successfully",
        deletedCount: deletedProblems.count
    })
})
