import mongoose from 'mongoose';    
import { DB_NAME } from './constants' 

const connectDB = async () => {
    try{
        await mongoose.connect(`process.env.MONGODB_URL`, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log('Connected to MongoDB');    
    }catch(error){;  
        console.log('Error connecting to MongoDB:', error);   
        process.exit(1);
    }
}

export default connectDB;