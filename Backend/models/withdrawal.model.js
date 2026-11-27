const mongoose = require('mongoose');

const WithdrawalSchema = new mongoose.Schema({
    freelancer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UsersModal'
    },
    freelancerName: {
        type: String,
        default: 'Freelancer'
    },
    amount: {
        type: Number,
        required: true
    },
    method: {
        type: String,
        default: 'UPI Instant Transfer'
    },
    target: {
        type: String,
        default: ''
    },
    utr: {
        type: String,
        required: true
    },
    status: {
        type: String,
        default: 'Credited (IMPS) ✓'
    },
    date: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Withdrawal', WithdrawalSchema);
