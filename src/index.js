import connectDB from './db/index.js';
import app from './app.js';
import dotenv from 'dotenv';
dotenv.config({
    path: './.env'
});
const port = process.env.PORT || 8000;

connectDB()
    .then(() => {
        app.listen(port, () => {
            console.log(`Server is running at http://localhost:${port}`);
        });
    })
    .catch((error) => {
        console.error('MongoDB connection failed:', error);
        process.exit(1);
    });
