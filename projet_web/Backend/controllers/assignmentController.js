// backend/controllers/assignmentController.js
const Assignment = require('../models/Assignment');
const Task = require('../models/Task');
const User = require('../models/User');
const sendNotification = require('../utils/notification');

let openai = null;
if (process.env.OPENAI_API_KEY) {
    const { OpenAI } = require('openai');
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}


const hasOverlap = async(userId, taskStart, taskEnd) => {
    const overlapping = await Task.find({
        'assignedTo.user': userId,
        'assignedTo.status': 'accepted',
        $or: [
            { startDate: { $lt: taskEnd }, endDate: { $gt: taskStart } }
        ]
    });
    return overlapping.length > 0;
};

// Création d'une assignation pending + notification + auto-accept 24h
const createPendingAssignment = async(task, user, reason = '') => {
        const assignment = await Assignment.create({
            taskId: task._id,
            userId: user._id,
            status: 'pending',
            justification: reason
        });

        task.assignedTo.push({ user: user._id });
        await task.save();

        await sendNotification(
                user,
                `Vous avez été proposé pour la tâche "${task.name}". Répondez dans les 24 heures !${reason ? `\nRaison : ${reason}` : ''}`,
        'all'
    );

    // Auto-accept après 24h
    setTimeout(async () => {
        try {
            const ass = await Assignment.findById(assignment._id);
            if (ass && ass.status === 'pending') {
                ass.status = 'accepted';
                ass.respondedAt = new Date();
                await ass.save();

                await sendNotification(
                    user,
                    `Votre assignation à "${task.name}" a été automatiquement acceptée (aucune réponse en 24h).`,
                    'all'
                );

                const admin = await User.findById(task.createdBy);
                if (admin) {
                    await sendNotification(
                        admin,
                        `L'utilisateur ${user.name} a été auto-accepté pour la tâche "${task.name}".`,
                        'all'
                    );
                }
            }
        } catch (err) {
            console.error('Erreur timer auto-accept :', err);
        }
    }, 24 * 60 * 60 * 1000);

    return assignment;
};

// Mock IA si OpenAI pas disponible
const mockAIAssignment = (task, candidates) => {
    candidates.sort((a, b) => a.createdAt - b.createdAt);
    const selected = candidates.slice(0, task.places).map(u => u._id.toString());
    const report = `Mock IA : Sélection des ${task.places} utilisateurs les plus anciens compatibles (tour de rôle).`;
    return { selectedUserIds: selected, report };
};

// 1. Assignation Manuelle
exports.manualAssignment = async (req, res) => {
    try {
        const { taskId, userIds } = req.body;
        const task = await Task.findById(taskId);
        if (!task) return res.status(404).json({ message: 'Tâche non trouvée' });

        const assignments = [];
        for (const userId of userIds) {
            const user = await User.findById(userId);
            if (!user || !user.active) continue;

            if (await hasOverlap(user._id, task.startDate || task.endDate, task.endDate)) continue;

            const assignment = await createPendingAssignment(task, user, 'Assignation manuelle');
            assignments.push(assignment);
        }

        res.json({
            message: 'Assignations manuelles créées avec succès',
            count: assignments.length,
            assignments
        });
    } catch (error) {
        console.error('Erreur assignation manuelle :', error);
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

// 2. Assignation Semi-Automatique
exports.semiAutoAssignment = async (req, res) => {
    try {
        const { taskId } = req.params;
        const task = await Task.findById(taskId).populate('createdBy');
        if (!task) return res.status(404).json({ message: 'Tâche non trouvée' });

        if (task.assignedTo.length >= task.places) {
            return res.status(400).json({ message: 'Toutes les places sont déjà pourvues' });
        }

        const neededPlaces = task.places - task.assignedTo.length;

        const filters = { active: true, role: 'user' };
        if (task.specialties?.length > 0) filters.specialty = { $in: task.specialties };
        if (task.grades?.length > 0) filters.grade = { $in: task.grades };

        let candidates = await User.find(filters).sort({ createdAt: 1 });

        const countMap = {};
        if (task.remunerated) {
            const remuneratedTaskIds = await Task.find({ remunerated: true }).distinct('_id');
            const counts = await Assignment.aggregate([
                { $match: { status: 'accepted', taskId: { $in: remuneratedTaskIds } } },
                { $group: { _id: '$userId', count: { $sum: 1 } } }
            ]);
            counts.forEach(c => (countMap[c._id] = c.count));

            candidates.sort((a, b) => {
                const countA = countMap[a._id] || 0;
                const countB = countMap[b._id] || 0;
                return countA - countB || a.createdAt - b.createdAt;
            });
        }

        const selectedUsers = [];
        const reports = [];

        for (const user of candidates) {
            if (selectedUsers.length >= neededPlaces) break;
            if (await hasOverlap(user._id, task.startDate || task.endDate, task.endDate)) continue;

            let reason = 'Tour de rôle (ancienneté)';
            if (task.remunerated) {
                const count = countMap[user._id] || 0;
                reason += ` + équité rémunérée (${count} tâche(s) rémunérée(s) déjà acceptée(s))`;
            }
            reason += ' + aucune interférence de dates';

            selectedUsers.push(user);
            reports.push(`- ${user.name} (${user.email}) : ${reason}`);

            await createPendingAssignment(task, user, reason);
        }

        if (selectedUsers.length === 0) {
            return res.status(400).json({ message: 'Aucun candidat éligible trouvé' });
        }

        const fullReport = `🔹 Assignation semi-automatique pour "${task.name}"\n\n` +
            `Places demandées : ${neededPlaces}\n` +
            `Utilisateurs proposés :\n${reports.join('\n')}\n\n` +
            `En attente de réponse dans les 24h (auto-accept si silence).`;

        await sendNotification(task.createdBy, fullReport, 'all');

        res.json({
            message: 'Assignation semi-automatique réussie',
            selectedCount: selectedUsers.length,
            selectedUsers: selectedUsers.map(u => ({ _id: u._id, name: u.name, email: u.email })),
            report: fullReport
        });
    } catch (error) {
        console.error('Erreur semi-auto assignment :', error);
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

// 3. Assignation Automatique avec IA
exports.autoAssignment = async (req, res) => {
    try {
        const { taskId } = req.params;
        const task = await Task.findById(taskId).populate('createdBy');
        if (!task) return res.status(404).json({ message: 'Tâche non trouvée' });

        const neededPlaces = task.places - task.assignedTo.length;
        if (neededPlaces <= 0) return res.status(400).json({ message: 'Toutes les places sont pourvues' });

        const filters = { active: true, role: 'user' };
        if (task.specialties?.length > 0) filters.specialty = { $in: task.specialties };
        if (task.grades?.length > 0) filters.grade = { $in: task.grades };

        const candidates = await User.find(filters);

        const candidatesProfiles = await Promise.all(
            candidates.map(async (u) => {
                const history = await Assignment.find({ userId: u._id, status: 'accepted' })
                    .populate('taskId', 'name description direction specialties');
                const historySummary = history
                    .map(h => `Tâche: ${h.taskId.name}, Ville: ${h.taskId.direction || 'N/A'}, Spécialités: ${h.taskId.specialties?.join(', ') || 'N/A'}`)
                    .join('\n') || 'Aucun historique';
                return `User ${u.name} (ID: ${u._id})\nGrade: ${u.grade || 'N/A'}\nSpécialité: ${u.specialty || 'N/A'}\nDiplômes: ${u.diplomas?.join(', ') || 'N/A'}\nHistorique:\n${historySummary}`;
            })
        );

        let aiResponse;

        if (openai) {
            try {
                const prompt = `Tu es un assistant intelligent pour assigner une tâche à des utilisateurs.\n` +
                    `Tâche : "${task.name}"\nDescription : ${task.description}\nSpécialités requises : ${task.specialties?.join(', ') || 'Aucune'}\nGrades requis : ${task.grades?.join(', ') || 'Aucun'}\nDirection : ${task.direction || 'N/A'}\nDates : du ${task.startDate?.toISOString().split('T')[0] || 'N/A'} au ${task.endDate.toISOString().split('T')[0]}\n\n` +
                    `Candidats disponibles :\n${candidatesProfiles.join('\n\n')}\n\n` +
                    `Choisis exactement ${neededPlaces} utilisateurs en priorisant :\n` +
                    `- Compatibilité diplômes/spécialités/grades\n` +
                    `- Éviter répétition même sujet ou ville\n` +
                    `- Pas de surcharge (chevauchement dates)\n` +
                    `- Équité globale\n\n` +
                    `Réponds UNIQUEMENT en JSON valide :\n{\n  "selectedUserIds": ["id1", "id2"],\n  "report": "Rapport détaillé expliquant chaque choix"\n}`;

                const completion = await openai.chat.completions.create({
                    model: 'gpt-4o-mini',
                    messages: [{ role: 'user', content: prompt }],
                    response_format: { type: 'json_object' },
                    temperature: 0.5
                });

                aiResponse = JSON.parse(completion.choices[0].message.content);
            } catch (aiError) {
                console.warn('OpenAI échoué → utilisation du mock IA', aiError);
                aiResponse = mockAIAssignment(task, candidates);
            }
        } else {
            console.info('Pas de clé OpenAI → utilisation du mock IA');
            aiResponse = mockAIAssignment(task, candidates);
        }

        const { selectedUserIds, report } = aiResponse;

        const assignments = [];
        for (const userId of selectedUserIds.slice(0, neededPlaces)) {
            const user = await User.findById(userId);
            if (user && !(await hasOverlap(user._id, task.startDate || task.endDate, task.endDate))) {
                const assignment = await createPendingAssignment(task, user, `IA : ${report}`);
                assignments.push(assignment);
            }
        }

        const fullReport = `🤖 Assignation Automatique IA pour "${task.name}"\n\n` +
            `Places demandées : ${neededPlaces}\n` +
            `Utilisateurs sélectionnés : ${selectedUserIds.join(', ')}\n\n` +
            `Rapport IA :\n${report}\n\n` +
            `Assignations créées en pending (auto-accept dans 24h).`;

        await sendNotification(task.createdBy, fullReport, 'all');

        res.json({
            message: 'Assignation automatique IA réussie',
            selectedCount: assignments.length,
            report: fullReport
        });
    } catch (error) {
        console.error('Erreur assignation IA :', error);
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

// 4. Réponse à une assignation
exports.respondToAssignment = async (req, res) => {
    try {
        const { status, justification, comment, delegatedTo } = req.body;
        const { assignmentId } = req.params;

        const assignment = await Assignment.findById(assignmentId)
            .populate('taskId')
            .populate('userId');

        if (!assignment) return res.status(404).json({ message: 'Assignation non trouvée' });

        if (assignment.userId._id.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Action non autorisée : ce n’est pas votre assignation' });
        }

        if (!['accepted', 'refused', 'delegated'].includes(status)) {
            return res.status(400).json({ message: 'Statut invalide' });
        }

        if (status === 'refused' && !(justification || '').toString().trim()) {
            return res.status(400).json({ message: 'Justification obligatoire pour un refus' });
        }

        assignment.status = status;
        assignment.justification = justification?.trim() || '';
        assignment.comment = comment?.trim() || '';
        assignment.respondedAt = new Date();
        await assignment.save();

        const task = assignment.taskId;
        const admin = await User.findById(task.createdBy);

        let adminMsg = `L'utilisateur ${req.user.name} a `;
        if (status === 'accepted') adminMsg += `accepté`;
        else if (status === 'refused') adminMsg += `refusé (justification : ${assignment.justification})`;
        else adminMsg += `délégué`;

        adminMsg += ` la tâche "${task.name}".`;
        await sendNotification(admin, adminMsg, 'all');

        if (status === 'delegated' && delegatedTo) {
            const newUser = await User.findById(delegatedTo);
            if (!newUser) return res.status(400).json({ message: 'Utilisateur délégué introuvable' });

            await createPendingAssignment(task, newUser, `Délégué par ${req.user.name}${comment ? ' - ' + comment : ''}`);

            await sendNotification(newUser, `Vous avez reçu une délégation pour la tâche "${task.name}" de ${req.user.name}. Répondez dans les 24h !`, 'all');
            await sendNotification(admin, `${req.user.name} a délégué la tâche "${task.name}" à ${newUser.name}.`, 'all');
        }

        res.json({
            message: `Tâche ${status === 'accepted' ? 'acceptée' : status === 'refused' ? 'refusée' : 'déléguée'} avec succès`,
            assignment
        });
    } catch (error) {
        console.error('Erreur réponse assignation :', error);
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

module.exports = {
    manualAssignment: exports.manualAssignment,
    semiAutoAssignment: exports.semiAutoAssignment,
    autoAssignment: exports.autoAssignment,
    respondToAssignment: exports.respondToAssignment
};