import {asyncHandler} from '../utils/asyncHandler.js'
import { ApiError } from '../utils/APiError.js'
import { User } from '../models/user.model.js'
import Video from '../models/video.model.js'
import { uploadOnCloudinary } from '../utils/cloudinary.js'
import  {ApiResponse}  from '../utils/ApiResponse.js'
import jwt from "jsonwebtoken"

const generateAccessAndRefreshTokens = async(userId) => {
    try{
        const user = await User.findById(userId);
        const accessToken = user.generateAccessToken()
        const refreshToken= user.generateRefreshToken()

        user.refreshToken = refreshToken
        await user.save({validateBeforeSave : false})
        return {accessToken, refreshToken}
        
    }catch(error){
        throw new ApiError(500, "Something went wrong while getting access token")
    }

}
const registerUser = asyncHandler(async (req, res) => {
    // get user data from frontend
    // validate user data - not empty
    // check if user already exists - username or email
    // check for images, check for avatar
    // upload them to cloudinary
    // create user object - create entry in database
    // remove password and refresh token from response
    // check for user creation 
    // return response

    const {username, email, fullName, password} = req.body

    if(fullName === "" || username === "" || email === "" || password === ""){
        throw new ApiError(400, "All fields are required")
    }

    const existedUser = await User.findOne({$or : [{username}, {email}]})

    if(existedUser){
        throw new ApiError(409, "User already exists")
    }
    
    const avatarLocalPath = req.files?.avatar[0]?.path
    //const coverImageLocalPath = req.files?.coverImage[0]?.path

    let coverImageLocalPath;

    if(req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length > 0){
        coverImageLocalPath = req.files.coverImage[0].path
    }

    if(!avatarLocalPath){
        throw new ApiError(400, "Avatar file is required")
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath)
    const coverImage = coverImageLocalPath ? await uploadOnCloudinary(coverImageLocalPath) : null

    if(!avatar){
        throw new ApiError(500, "Avatar upload failed")
    }

    const user  = await User.create({
        username : username.toLowerCase(),
        email,
        fullName,
        password,
        avatar: avatar.url,
        coverImage: coverImage?.url || "",
    })

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    )

    if(!createdUser){
        throw new ApiError(500 , "Something went wrong while registering user")
    }

    return res.status(201).json(
        new ApiResponse(201 , createdUser, "User Registered Successfully" )
    )

})

const loginUser = asyncHandler( async (req, res) => {
    // get data from req.body
    // username or email
    // find user. 
    // password check 
    // access & refresh token
    // send cookie 

    const {username , email , password} = req.body
    if(!(username || email)){
        throw new ApiError(400 , "username or email is required")
    }

    const user = await User.findOne({
        $or: [{username} , {email}]
    })

    if(!user){
        throw new ApiError(404 , "User does not exist")
    }

    const isPasswordValid = await user.isPasswordCorrect(password)

    if(!isPasswordValid){
        throw new ApiError(404 , "Incorrect Password")
    }

    const {accessToken , refreshToken} = await generateAccessAndRefreshTokens(user._id)

    const loggedInUser = await User.findById(user._id).
        select("-password -refreshToken")

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
    .status(200)
    .cookie('accessToken' , accessToken , options)
    .cookie('refreshToken' , refreshToken , options)
    .json(
        new ApiResponse(
            200, 
            {
                user : loggedInUser , accessToken , refreshToken
            },
            "User Logged in successfully"
        )
    )

})

const logoutUser = asyncHandler( async(req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set : {
                refreshToken : undefined
            }
        },
        {
            new : true
        }
    )

    const options = {
        httpOnly : true,
        secure: true
    }

    return res
    .status(200)
    .clearCookie("accessToken" , options)
    .clearCookie("refreshToken" , options)
    .json(new ApiResponse(200, {} , "User logged out"))
    
    
})

const updateAccountDetails = asyncHandler(async (req, res) => {
    const { fullName, email } = req.body || {}

    if (typeof fullName !== "string" || !fullName.trim() || typeof email !== "string" || !email.trim()) {
        throw new ApiError(400, "Full name and email are required")
    }

    let user
    try {
        user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: { fullName: fullName.trim(), email: email.trim().toLowerCase() } },
            { new: true }
        ).select("-password -refreshToken")
    } catch (error) {
        if (error.code === 11000) {
            throw new ApiError(409, "Email is already in use")
        }
        throw error
    }

    if (!user) {
        throw new ApiError(404, "User does not exist")
    }

    return res.status(200).json(new ApiResponse(200, user, "Account details updated successfully"))
})

const updateUserAvatar = asyncHandler(async (req, res) => {
    const avatarLocalPath = req.file?.path

    if (!avatarLocalPath) {
        throw new ApiError(400, "Avatar file is required")
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath)

    if (!avatar?.url) {
        throw new ApiError(500, "Avatar upload failed")
    }

    const user = await User.findByIdAndUpdate(
        req.user._id,
        { $set: { avatar: avatar.url } },
        { new: true }
    ).select("-password -refreshToken")

    if (!user) {
        throw new ApiError(404, "User does not exist")
    }

    return res.status(200).json(new ApiResponse(200, user , "Avatar updated successfully"))
})

const updateUserCoverImage = asyncHandler(async (req, res) => {
    const coverImageLocalPath = req.file?.path

    if (!coverImageLocalPath) {
        throw new ApiError(400, "Cover image file is required")
    }

    const coverImage = await uploadOnCloudinary(coverImageLocalPath)

    if (!coverImage?.url) {
        throw new ApiError(500, "Cover image upload failed")
    }

    const user = await User.findByIdAndUpdate(
        req.user._id,
        { $set: { coverImage: coverImage.url } },
        { new: true }
    ).select("-password -refreshToken")

    if (!user) {
        throw new ApiError(404, "User does not exist")
    }

    return res.status(200).json(new ApiResponse(200, user, "Cover image updated successfully"))
})

const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body

    if (typeof currentPassword !== "string" || typeof newPassword !== "string" || !currentPassword || !newPassword) {
        throw new ApiError(400, "Current password and new password are required")
    }

    const user = await User.findById(req.user?._id)

    if (!user) {
        throw new ApiError(404, "User does not exist")
    }

    const isPasswordCorrect = await user.isPasswordCorrect(currentPassword)

    if (!isPasswordCorrect) {
        throw new ApiError(400, "Current password is incorrect")
    }

    user.password = newPassword
    await user.save({validateBeforeSave : false})

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Password changed successfully"))
})

const refreshAccessToken= asyncHandler(async(req,res)=>{
    const incomingRefreshToken = req.cookies.refreshAccessToken || req.body.refreshAccessToken
    if(!incomingRefreshToken){
        throw new ApiError(401 , "unauthorized request")
    }

    try {
        const decodedToken = jwt.verify(incomingRefreshToken , process.env.REFRESH_TOKEN_SECRET)
    
        const user = await User.findById(decodedToken?._id)
    
        if(!user){
            throw new ApiError(401 , "invalid refresh token")
        }
    
        if(incomingRefreshToken !== user?.refreshToken){
            throw new ApiError(401 , "Refresh token is expired or used")
        }
        const option = {
            httpOnly: true,
            secure : true
        }
    
        const {accessToken , newRefreshToken} = await generateAccessAndRefreshTokens(user._id)
    
        return res
        .status(200)
        .cookie("accessToken" , accessToken , option)
        .cookie("refreshToken" , newRefreshToken,option)
        .cookie("refreshToken")
        .json(
            new ApiResponse(
                200,
                {accessToken , refreshToken: newRefreshToken},
                "AccessToken Refreshed"
            )
        )
    } catch (error) {
        throw new ApiError(401 , error?.message || "Invalid Refresh token")
    }

})

const getCurrentUser = asyncHandler(async(req,res) =>{
    return res.status(200)
            .json(200 , req.user , "Current User fetched successfully")
})

const getWatchHistory = asyncHandler(async (req, res) => {
    const [user] = await User.aggregate([
        { $match: { _id : new mongoose.Types.ObjectId(req.user._id) } },
        {
            $lookup: {
                from: Video.collection.name,
                localField: "watchHistory",
                foreignField: "_id",
                as: "watchHistory",
                pipeline: [
                    {
                        $lookup: {
                            from: User.collection.name,
                            localField: "owner",
                            foreignField: "_id",
                            as: "owner",
                            pipeline: [
                                { $project: { _id: 1, username: 1, fullName: 1, avatar: 1 } }
                            ]
                        }
                    },
                    {
                        $addFields: {
                            owner: { $first: "$owner" }
                        }
                    }
                ]
            }
        },
        { $project: { _id: 0, watchHistory: 1 } }
    ])

    return res.status(200).json(
        new ApiResponse(200, "Watch history fetched successfully", user?.watchHistory ?? [])
    )
})

const getUserProfile = asyncHandler(async (req, res) => {
    const username = req.params.username?.trim().toLowerCase()

    if (!username) {
        throw new ApiError(400, "Username is required")
    }

    const [profile] = await User.aggregate([
        { $match: { username } },
        {
            $lookup: {
                from: "Subscription",
                localField: "_id",
                foreignField: "channel",
                as: "subscribers"
            }
        },
        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "subscriber",
                as: "subscribedChannels"
            }
        },
        {
            $addFields:{
                subscribersCount:{
                    $size: '$subscribers',
                },
                channelsSubscribedToCount:{
                    $size : '$subscribedChannels'
                },
                isSubscribed:{
                    $cond: {
                        if : {$in: [req.user?._id, '$subscribers.subscriber']},
                        then: true,
                        else: false
                    }
                }
            }
        },
        {
            $project: {
                username: 1,
                fullName: 1,
                avatar: 1,
                coverImage: 1,
                subscribersCount: 1,
                channelsSubscribedToCount: 1
            }
        }
    ])

    if (!profile?.length) {
        throw new ApiError(404, "User does not exist")
    }

    return res.status(200).json(new ApiResponse(200, "User profile fetched successfully", profile[0]))
})



export {registerUser , 
    loginUser , 
    logoutUser ,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,
    changeCurrentPassword,
    refreshAccessToken,
    getCurrentUser,
    getUserProfile,
    getWatchHistory}
