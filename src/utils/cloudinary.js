import {v2 as cloudinary} from 'cloudinary';
import fs from 'fs'; // node ka khud ka file system


cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadOnCloudinary = async (localFilePath) => {
  try{
    if(!localFilePath) throw new Error("File path is required");
    const response = await cloudinary.uploader.upload(localFilePath, {
      resource_type: "auto"
    });

    console.log("File is uploaded on cloudinary" , response.url);
    return response;
    
  }catch(err){
    fs.unlinkSync(localFilePath); // removes locally saved temporary file if error occurs
  }
};

export { uploadOnCloudinary };