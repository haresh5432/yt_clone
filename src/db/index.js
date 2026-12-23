import mongoose from 'mongoose';    

const connectDB = async () => {
    try{
        await mongoose.connect(process.env.MONGODB_URL);
        console.log('Connected to MongoDB'); 
        console.log('PORT: ', `http://localhost:${process.env.PORT}/`);   
    }catch(error){;  
        console.log('Error connecting to MongoDB:', error);   
        process.exit(1);
    }
}

export default connectDB;