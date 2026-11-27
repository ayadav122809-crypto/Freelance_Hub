const mongoose = require('mongoose');

/**
 * Unified User Model
 * Collection: usersmodals
 * Replaces the old split between models/user.js (Users - bare schema, unused)
 * and models/user.modal.js (UsersModal - full schema, all active routes).
 */
const UserSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['freelancer', 'client', 'admin'],
        default: 'freelancer',
        lowercase: true,
        trim: true
    },
    languages: {
        type: String
    },
    domain: {
        type: String
    },
    description: {
        type: String
    },
    location: {
        type: String
    },
    status: {
        type: String,
        default: 'Active'
    },
    phone: {
        type: String
    },
    company: {
        type: String
    },
    website: {
        type: String
    },
    rating: {
        type: Number
    },
    hourlyRate: {
        type: Number
    },
    profileImg: {
        type: String
    },
    skills: {
        type: [String]
    },
    experience: {
        type: String
    },
    services: {
        type: [String]
    },
    project: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Pjs'
        }
    ]
}, {
    timestamps: true
});

// Keep model name "UsersModal" so the MongoDB collection (usersmodals) is unchanged
const UsersModal = mongoose.model('UsersModal', UserSchema);

module.exports = UsersModal;
