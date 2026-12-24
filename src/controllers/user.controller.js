import {asyncHandler} from '../utils/asyncHandler.js'
import { ApiError } from '../utils/APiError.js'
import { User } from '../models/user.model.js'
import { uploadOnCloudinary } from '../utils/cloudinary.js'
import  {ApiResponse}  from '../utils/ApiResponse.js'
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

export {registerUser}
