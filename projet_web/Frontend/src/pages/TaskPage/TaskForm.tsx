import React, { useState, useEffect } from "react";

interface Task {
  id: string;
  taskName: string;
  description: string;
  dueDate: string;
  remuneration: string | number;
  vehicle: boolean;
  mode: string;
  taskStatus: string;
}

interface TaskFormProps {
  editingTask: Task | null;
  setEditingTask: (task: Task | null) => void;
  onTaskSaved: () => void;
}

const TaskForm: React.FC<TaskFormProps> = ({ editingTask, setEditingTask, onTaskSaved }) => {
  const [taskName, setTaskName] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [remuneration, setRemuneration] = useState<number | "">("");
  const [vehicle, setVehicle] = useState(false);
  const [mode, setMode] = useState("manuel");
  const [taskStatus, setTaskStatus] = useState("ouverte");

  // Pre-fill form when editing
  useEffect(() => {
    if (editingTask) {
      setTaskName(editingTask.taskName);
      setDescription(editingTask.description);
      setDueDate(editingTask.dueDate);
      setRemuneration(Number(editingTask.remuneration));
      setVehicle(editingTask.vehicle);
      setMode(editingTask.mode);
      setTaskStatus(editingTask.taskStatus);
    } else {
      resetForm();
    }
  }, [editingTask]);

  const resetForm = () => {
    setTaskName("");
    setDescription("");
    setDueDate("");
    setRemuneration("");
    setVehicle(false);
    setMode("manuel");
    setTaskStatus("ouverte");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const taskData: Task = {
      id: editingTask?.id || Date.now().toString(),
      taskName,
      description,
      dueDate,
      remuneration,
      vehicle,
      mode,
      taskStatus,
    };

    try {
      const method = editingTask ? "PUT" : "POST";
      const url = editingTask
        ? `http://localhost:4000/tasks/${editingTask.id}`
        : "http://localhost:4000/tasks";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(taskData),
      });

      if (response.ok) {
        resetForm();
        setEditingTask(null);
        onTaskSaved();
      }
    } catch (error) {
      console.error("Erreur lors de la sauvegarde:", error);
    }
  };

  const handleCancel = () => {
    resetForm();
    setEditingTask(null);
  };

  return (
    <aside>
      <h2>{editingTask ? "Éditer une tâche" : "Créer une nouvelle tâche"}</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="taskName">Intitulé</label>
        <input
          id="taskName"
          type="text"
          value={taskName}
          onChange={(e) => setTaskName(e.target.value)}
          placeholder="Ex: Livraison de colis"
          required
        />

        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Détails de la tâche..."
        />

        <label htmlFor="dueDate">Date limite</label>
        <input
          id="dueDate"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          required
        />

        <label htmlFor="remuneration">Rémunération (€)</label>
        <input
          id="remuneration"
          type="number"
          value={remuneration}
          onChange={(e) => setRemuneration(e.target.value ? Number(e.target.value) : "")}
          placeholder="Ex: 25"
          required
        />

        <label htmlFor="vehicle">
          <input
            id="vehicle"
            type="checkbox"
            checked={vehicle}
            onChange={(e) => setVehicle(e.target.checked)}
          />
          Véhicule requis
        </label>

        <label htmlFor="mode">Mode</label>
        <select id="mode" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="manuel">Manuel</option>
          <option value="automatisé">Automatisé</option>
        </select>

        <label htmlFor="taskStatus">Statut</label>
        <select id="taskStatus" value={taskStatus} onChange={(e) => setTaskStatus(e.target.value)}>
          <option value="ouverte">Ouverte</option>
          <option value="en_cours">En cours</option>
          <option value="fermée">Fermée</option>
        </select>

        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button type="submit" className="success">
            {editingTask ? "Éditer la tâche" : "Ajouter la tâche"}
          </button>
          {editingTask && (
            <button type="button" className="danger" onClick={handleCancel}>
              Annuler
            </button>
          )}
        </div>
      </form>
    </aside>
  );
};

export default TaskForm;