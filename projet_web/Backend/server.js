// backend/server.js
const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const cloudinary = require('cloudinary').v2;
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

dotenv.config();

const app = express();

/* =========================
   CONFIG CLOUDINARY
========================= */
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

console.log('🔑 Cloudinary configuré');

/* =========================
   MIDDLEWARES
========================= */
app.use(express.json({ limit: '10mb' }));
app.use(cors());

// fichiers statiques (uploads) - optionnel si cloudinary
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

/* =========================
   ROUTE TEST
========================= */
app.get('/', (req, res) => {
    res.send('API TaskMe est en marche 🚀');
});

/* =========================
   ROUTES API
========================= */
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/tasks', require('./routes/taskRoutes'));
app.use('/api/vehicles', require('./routes/vehicleRoutes'));
app.use('/api/assignments', require('./routes/assignmentRoutes'));
app.use('/api/history', require('./routes/historyRoutes'));

/* =========================
   MONGODB
========================= */
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB connecté'))
    .catch((err) => {
        console.error('❌ Erreur MongoDB :', err.message);
        process.exit(1);
    });

/* =========================
   SOCKET.IO
========================= */
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST'],
    },
});

io.on('connection', (socket) => {
    console.log('🟢 Socket connecté :', socket.id);

    socket.on('disconnect', () => {
        console.log('🔴 Socket déconnecté :', socket.id);
    });
});

// accessible partout
global.io = io;

/* =========================
   LANCEMENT SERVEUR
========================= */
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
});