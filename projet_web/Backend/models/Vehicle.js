// backend/models/Vehicle.js
const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
    info: {
        type: String,
        required: true,
        // Ex: "Peugeot 308 - Immatriculation: 12345 AB 99"
    },
    available: {
        type: Boolean,
        default: true,
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
}, {
    timestamps: true,
});

module.exports = mongoose.model('Vehicle', vehicleSchema);