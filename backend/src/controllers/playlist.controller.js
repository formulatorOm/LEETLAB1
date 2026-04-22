import { db } from "../libs/db.js";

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
        res.status(201).json({
            success: true,
            message: "Playlist created successfully",
            playlist
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
}
export const getAllListDetails = async(req,res)=>{
    try {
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
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        })
    }
}
///harr  ek playlist ka details
export const getPlayListDetails = async(req,res)=>{
    const {playlistId} = req.params;
    try {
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
        
        if(!playlist || playlist.userId !== req.user.id){
            return res.status(404).json({
                success: false,
                message: "Playlist not found"
            })
        }
        
        res.status(200).json({
            success: true,
            message: "Playlist details fetched successfully",
            playlist
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        })
    }
}
export const addProblemToPlaylist = async(req,res)=>{
    const {playlistId} = req.params;
    const {problemIds} = req.body;
    try {
        if(!Array.isArray(problemIds) || problemIds.length === 0){
            return res.status(400).json({
                success: false,
                message: "Invalid problem IDs"
            })
        }
        
        // Check if playlist belongs to user
        const playlist = await db.playlist.findUnique({
            where: { id: playlistId }
        });
        
        if(!playlist || playlist.userId !== req.user.id){
            return res.status(404).json({
                success: false,
                message: "Playlist not found"
            })
        }
        
        // Create records for each problem in the playlist
        const problemsInPlaylist = await db.problemInPlaylist.createMany({
            data: problemIds.map(problemId => ({
                playlistId,
                problemId
            }))
        })
        
        res.status(201).json({
            success: true,
            message: "Problems added to playlist successfully",
            problemsInPlaylist
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
}
export const deletePlaylist = async(req,res)=>{
    const {playlistId} = req.params;
    try {
        // Check if playlist belongs to user
        const playlist = await db.playlist.findUnique({
            where: { id: playlistId }
        });
        
        if(!playlist || playlist.userId !== req.user.id){
            return res.status(404).json({
                success: false,
                message: "Playlist not found"
            })
        }
        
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
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        })
    }
}
export const removeProblemFromPlaylist = async(req,res)=>{
    const {playlistId}= req.params;
    const {problemIds}= req.body;
    try {
        //if problemIds is not an array or empty array
        if(!Array.isArray(problemIds) || problemIds.length === 0){
            return res.status(400).json({
                success: false,
                message: "Invalid problem IDs"
            })
        }
        
        // Check if playlist belongs to user
        const playlist = await db.playlist.findUnique({
            where: { id: playlistId }
        });
        
        if(!playlist || playlist.userId !== req.user.id){
            return res.status(404).json({
                success: false,
                message: "Playlist not found"
            })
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
        
        res.status(200).json({
            success: true,
            message: "Problems removed from playlist successfully",
            deletedCount: deletedProblems.count
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        })
    }
}


