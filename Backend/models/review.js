const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
    star: {
        type: Number,
        required: true,
        min: 0,
        max: 5
    },
    comment: {
        type: String,
        trim: true
    },
    reviewer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "UsersModal"
    },
    targetUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "UsersModal"
    },
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Pjs"
    }
}, { timestamps: true });

const Reviews = mongoose.model("Reviews", ReviewSchema);

module.exports = Reviews;
