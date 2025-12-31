// backend/routes/historyRoutes.js
const express = require('express');
const router = express.Router();
const { protect, admin } = require('../middleware/authMiddleware');
const {
    getUserHistory,
    getGlobalHistory,
} = require('../controllers/historyController'); // À créer ci-dessous

router.get('/user/:userId', protect, getUserHistory);
router.get('/global', protect, admin('admin', 'superAdmin'), getGlobalHistory);

module.exports = router;