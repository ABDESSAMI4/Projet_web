// backend/routes/assignmentRoutes.js
const express = require('express');
const router = express.Router();

const { protect, admin } = require('../middleware/authMiddleware');

const {
    manualAssignment,
    semiAutoAssignment,
    autoAssignment, // ← Nouvelle route IA
    respondToAssignment
} = require('../controllers/assignmentController');

// === ASSIGNATION MANUELLE ===
// Seul admin ou superAdmin peut assigner manuellement
router.post(
    '/manual',
    protect,
    admin('admin', 'superAdmin'),
    manualAssignment
);

// === ASSIGNATION SEMI-AUTOMATIQUE ===
// Seul admin ou superAdmin peut lancer l'algo semi-auto
router.post(
    '/semi-auto/:taskId',
    protect,
    admin('admin', 'superAdmin'),
    semiAutoAssignment
);

// === ASSIGNATION AUTOMATIQUE AVEC IA ===
// Seul admin ou superAdmin peut lancer l'IA (OpenAI + fallback mock)
router.post(
    '/auto/:taskId',
    protect,
    admin('admin', 'superAdmin'),
    autoAssignment
);

// === RÉPONSE À UNE ASSIGNATION (accepter / refuser / déléguer) ===
// Tout utilisateur authentifié peut répondre à SES propres assignations
router.patch(
    '/response/:assignmentId',
    protect,
    respondToAssignment
);

module.exports = router;