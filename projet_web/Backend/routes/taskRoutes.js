// backend/routes/taskRoutes.js
const express = require('express');
const router = express.Router();
const { protect, admin } = require('../middleware/authMiddleware');
const { createTask } = require('../controllers/taskController');

// POST /api/tasks - JSON pur (raw JSON)
router.post(
    '/',
    protect,
    admin('admin', 'superAdmin'),
    createTask
);

module.exports = router;