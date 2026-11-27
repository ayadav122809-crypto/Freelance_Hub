const mongoose = require('mongoose');

/**
 * Unified Project Model
 * Collection: pjs
 * Replaces the old split between:
 *   - models/p.js (Pjs - active model used by /upload/project, /project/cards, etc.)
 *   - models/project.modal.js (Projects - old schema used only by /user/projects, now migrated to Pjs)
 *
 * Schema merges all fields from both old schemas:
 *   - From Pjs: name, category, description, skills, objectives, budget, deadline,
 *               file, client (ObjectId ref), Applications, assignedFreelancer
 *   - From Projects: title (alias kept as name), projecttype, freelancername,
 *                    projectobjective, proposals, expecteddeliverables,
 *                    requiredSkills, dataRequest, profileImg
 */
const ProjectSchema = new mongoose.Schema({
    // Core fields (from Pjs — the primary active model)
    name: {
        type: String,
        trim: true
    },
    category: {
        type: String
    },
    description: {
        type: String,
        required: true
    },
    skills: [
        { type: String }
    ],
    objectives: [
        { type: String }
    ],
    budget: {
        type: Number,
        required: true
    },
    deadline: {
        type: Date
    },
    file: {
        type: String
    },
    client: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UsersModal'
    },
    Applications: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Applications'
        }
    ],
    assignedFreelancer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UsersModal'
    },
    status: {
        type: String,
        enum: ['Open', 'In Progress', 'Completed', 'Assigned', 'Closed'],
        default: 'Open'
    },
    progress: {
        type: Number,
        default: 0
    },
    stages: [
        {
            id: { type: Number },
            title: { type: String },
            description: { type: String },
            completed: { type: Boolean, default: false },
            completedAt: { type: Date }
        }
    ],

    // Extra fields carried over from old Projects model
    projecttype: {
        type: String
    },
    freelancername: {
        type: String
    },
    projectobjective: {
        type: String
    },
    proposals: [String],
    expecteddeliverables: {
        type: [String]
    },
    requiredSkills: {
        type: [String]
    },
    dataRequest: {
        type: String
    },
    profileImg: {
        type: String
    }
}, {
    timestamps: true
});

// Keep model name "Pjs" so the MongoDB collection (pjs) is unchanged
const Pjs = mongoose.model('Pjs', ProjectSchema);

module.exports = Pjs;
