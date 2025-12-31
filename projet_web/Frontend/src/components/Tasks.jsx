import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Tasks = () => {
  const [tasks, setTasks] = useState([]); // Tableau vide par défaut
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  useEffect(() => {
    const fetchTasks = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const res = await axios.get('http://localhost:5000/api/tasks', {
          headers: { Authorization: `Bearer ${token}` }
        });

        // Correction clé : on s'assure que tasks est toujours un tableau
        const tasksData = Array.isArray(res.data) 
          ? res.data 
          : res.data.tasks || res.data.data || []; // adapte si nécessaire

        setTasks(tasksData);
      } catch (err) {
        console.error('Erreur lors du chargement des tâches:', err);
        setError('Impossible de charger les tâches. Token invalide ?');
        handleLogout();
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, [navigate]);

  if (loading) return <p>Chargement des tâches...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h2>Bienvenue ! Voici vos tâches</h2>
      <button 
        onClick={handleLogout} 
        style={{ padding: '10px 20px', marginBottom: '20px', background: '#ff4444', color: 'white', border: 'none', borderRadius: '5px' }}
      >
        Déconnexion
      </button>

      {tasks.length === 0 ? (
        <p>Aucune tâche pour le moment.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {tasks.map((task) => (
            <li 
              key={task._id} 
              style={{ padding: '15px', margin: '10px 0', background: '#f9f9f9', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}
            >
              <strong>{task.title || 'Sans titre'}</strong>
              <p>{task.description || 'Aucune description'}</p>
              <small>Statut : {task.completed ? 'Terminée' : 'En cours'}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Tasks;