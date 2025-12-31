import React from "react";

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

interface TaskTableProps {
  tasks: Task[];
  onDelete: (task: Task) => void;
  onEdit: (task: Task) => void;
}

const TaskTable: React.FC<TaskTableProps> = ({ tasks, onDelete, onEdit }) => {
  return (
    <section>
      <h2>Liste des tâches</h2>
      <table>
        <thead>
          <tr>
            <th>Intitulé</th>
            <th>Description</th>
            <th>Date limite</th>
            <th>Rémunération</th>
            <th>Véhicule requis</th>
            <th>Mode</th>
            <th>Statut</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td>{task.taskName}</td>
              <td>{task.description}</td>
              <td>{task.dueDate}</td>
              <td>{task.remuneration}€</td>
              <td>{task.vehicle ? "Oui" : "Non"}</td>
              <td>{task.mode}</td>
              <td>{task.taskStatus}</td>
              <td>
                <button className="success" onClick={() => onEdit(task)}>
                  Éditer
                </button>{" "}
                <button className="danger" onClick={() => onDelete(task)}>
                  Supprimer
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

export default TaskTable;