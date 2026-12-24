import {v2 as cloudinary} from 'cloudinary';
import fs, { unlink } from 'fs'; // node ka khud ka file system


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

    fs.unlinkSync(localFilePath)
    return response;
    
  }catch(err){
    if (localFilePath && fs.existsSync(localFilePath)) {
      fs.unlinkSync(localFilePath); // removes locally saved temporary file if error occurs
    }
  }
};

export { uploadOnCloudinary };
