// backend/controllers/historyController.js
const Assignment = require('../models/Assignment');

exports.getUserHistory = async(req, res) => {
    try {
        if (req.params.userId !== req.user._id.toString() && req.user.role !== 'superAdmin') {
            return res.status(403).json({ message: 'Non autorisé' });
        }
        const history = await Assignment.find({ userId: req.params.userId })
            .populate('taskId', 'name description startDate endDate')
            .sort({ createdAt: -1 });
        res.json(history);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur' });
    }
};

exports.getGlobalHistory = async(req, res) => {
    try {
        const history = await Assignment.find({})
            .populate('userId', 'name email')
            .populate('taskId', 'name')
            .sort({ createdAt: -1 });
        res.json(history);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur' });
    }
};