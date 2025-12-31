import React, { useState, useEffect } from "react";
import TaskForm from "./TaskForm";
import TaskTable from "./TaskTable";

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

const TaskPage: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Fetch tasks from API
  const getTasks = async () => {
    try {
      const response = await fetch("http://localhost:4000/tasks");
      const data = await response.json();
      setTasks(data);
    } catch (error) {
      console.error("Erreur lors du chargement des tâches:", error);
    }
  };

  useEffect(() => {
    getTasks();
  }, []);

  // Delete task from state
  const handleDeleteTask = (taskToDelete: Task) => {
    setTasks(tasks.filter((task) => task.id !== taskToDelete.id));
  };

  // Delete task from API
  const deleteTask = async (task: Task) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer "${task.taskName}"?`)) {
      return;
    }
    try {
      const response = await fetch(`http://localhost:4000/tasks/${task.id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        handleDeleteTask(task);
      }
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
    }
  };

  // Set editing task
  const handleEditClick = (task: Task) => {
    setEditingTask(task);
  };

  return (
    <>
      <TaskTable tasks={tasks} onDelete={deleteTask} onEdit={handleEditClick} />
      <TaskForm editingTask={editingTask} setEditingTask={setEditingTask} onTaskSaved={getTasks} />
    </>
  );
};

export default TaskPage;