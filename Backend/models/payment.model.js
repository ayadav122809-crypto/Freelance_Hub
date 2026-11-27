const mongoose = require('mongoose');

/**
 * Payment Model
 * Collection: payments
 * Stores transactions between clients and freelancers, including Razorpay gateway details.
 */
const PaymentSchema = new mongoose.Schema({
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Pjs'
    },
    client: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UsersModal'
    },
    freelancer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UsersModal'
    },
    clientName: {
        type: String,
        default: 'Client'
    },
    freelancerName: {
        type: String,
        default: 'Freelancer'
    },
    projectName: {
        type: String,
        default: 'Project Milestone'
    },
    amount: {
        type: Number,
        required: true
    },
    status: {
        type: String,
        enum: ['Completed', 'Pending', 'Processing', 'Failed'],
        default: 'Completed'
    },
    paymentDate: {
        type: Date,
        default: Date.now
    },
    razorpayOrderId: {
        type: String
    },
    razorpayPaymentId: {
        type: String
    },
    razorpaySignature: {
        type: String
    },
    notes: {
        type: String
    },
    paymentType: {
        type: String,
        default: 'Full Payment'
    },
    stageTitle: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Payment', PaymentSchema);
