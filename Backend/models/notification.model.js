const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UsersModal',
        default: null
    },
    recipientRole: {
        type: String,
        enum: ['freelancer', 'client', 'all', null],
        default: null
    },
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UsersModal',
        default: null
    },
    type: {
        type: String,
        enum: [
            'new_project',
            'project_hired',
            'stage_completed',
            'payment_received',
            'new_application',
            'new_message',
            'system'
        ],
        required: true
    },
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    link: {
        type: String,
        default: '/app'
    },
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Pjs',
        default: null
    },
    readBy: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'UsersModal'
        }
    ]
}, {
    timestamps: true
});

NotificationSchema.index({ recipient: 1, createdAt: -1 });
NotificationSchema.index({ recipientRole: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', NotificationSchema);

module.exports = Notification;
