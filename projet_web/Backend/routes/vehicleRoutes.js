// backend/routes/vehicleRoutes.js
const express = require('express');
const router = express.Router();
const { protect, admin } = require('../middleware/authMiddleware');
const { createVehicle, getAllVehicles, updateVehicle, deleteVehicle } = require('../controllers/vehicleController');

router.post('/', protect, admin('admin', 'superAdmin'), createVehicle);
router.get('/', protect, admin('admin', 'superAdmin'), getAllVehicles);
router.put('/:id', protect, admin('admin', 'superAdmin'), updateVehicle);
router.delete('/:id', protect, admin('admin', 'superAdmin'), deleteVehicle);

module.exports = router;