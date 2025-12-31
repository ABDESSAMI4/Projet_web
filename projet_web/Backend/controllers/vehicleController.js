// backend/controllers/vehicleController.js
const Vehicle = require('../models/Vehicle');

exports.createVehicle = async(req, res) => {
    try {
        const vehicle = await Vehicle.create(req.body);
        res.status(201).json(vehicle);
    } catch (error) {
        res.status(500).json({ message: 'Erreur création véhicule', error: error.message });
    }
};

exports.getAllVehicles = async(req, res) => {
    try {
        const vehicles = await Vehicle.find().populate('assignedTo', 'name email');
        res.json(vehicles);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur' });
    }
};

exports.updateVehicle = async(req, res) => {
    try {
        const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!vehicle) return res.status(404).json({ message: 'Véhicule non trouvé' });
        res.json(vehicle);
    } catch (error) {
        res.status(500).json({ message: 'Erreur mise à jour' });
    }
};

exports.deleteVehicle = async(req, res) => {
    try {
        const vehicle = await Vehicle.findByIdAndDelete(req.params.id);
        if (!vehicle) return res.status(404).json({ message: 'Véhicule non trouvé' });
        res.json({ message: 'Véhicule supprimé' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur suppression' });
    }
};