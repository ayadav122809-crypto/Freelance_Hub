const mongoose = require('mongoose');

const applicationsSchema = new mongoose.Schema({
    project: {
        type: mongoose.Schema.ObjectId,
        ref:'Pjs',
        required: true
    },
    freelancer: {
        type: mongoose.Schema.ObjectId,
        ref:'UsersModal',
        required: true
    },
    status: {
        type: String,
        enum: ["pending", "In Progress", "hired", "completed", "closed"],
        default: "pending"
    }
}, { timestamps: true });

applicationsSchema.index({project:1,freelancer:1},{unique:true});

const Applications = mongoose.model("Applications", applicationsSchema);

module.exports = Applications;