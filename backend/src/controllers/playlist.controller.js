import { db } from "../libs/db.js";

const MAX_PROBLEM_IDS = 200;

const isIdList = (value) =>
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_PROBLEM_IDS &&
    value.every((id) => typeof id === "string" && id.length > 0);

export const createPlaylist = async(req,res)=>{
    try {
        const {name, description} = req.body;
        const userId = req.user.id;
        if(typeof name !== "string" || name.trim().length === 0 || name.length > 100){
            return res.status(400).json({
                success: false,
                message: "Name must be between 1 and 100 characters"
            });
        }
        if(description !== undefined && typeof description !== "string"){
            return res.status(400).json({
                success: false,
                message: "Description must be a string"
            });
        }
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
        console.error("ERROR in playlist controller:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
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
        console.error("ERROR in playlist controller:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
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
        console.error("ERROR in playlist controller:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}
export const addProblemToPlaylist = async(req,res)=>{
    const {playlistId} = req.params;
    const {problemIds} = req.body;
    try {
        if(!isIdList(problemIds)){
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
        console.error("ERROR in playlist controller:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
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
        console.error("ERROR in playlist controller:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}
export const removeProblemFromPlaylist = async(req,res)=>{
    const {playlistId}= req.params;
    const {problemIds}= req.body;
    try {
        //if problemIds is not an array or empty array
        if(!isIdList(problemIds)){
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
        console.error("ERROR in playlist controller:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}


