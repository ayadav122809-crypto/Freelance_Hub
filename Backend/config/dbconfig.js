const mongoose = require('mongoose');

// Read connection URI from .env with fallback
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://ayadav122809_db_user:MdDPX0ONGkOoPuq2@fh.x66dbeq.mongodb.net/Freelance_Hub';

const connectDb = async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log("database connected");
    } catch (error) {
        console.log("Database connection error:", error);
    }
}

module.exports = connectDb;