import { STATUSES } from "../constants";
import { useAuth } from "../context/AuthContext";

export default function TaskItem({ task, onStatusChange, onEdit, onDelete }) {
  const { user } = useAuth();
  const meta = STATUSES.find((s) => s.value === task.status);
  const today = new Date().toISOString().slice(0, 10);
  const overdue = task.dueDate && task.dueDate < today && task.status !== "Completed";

  return (
    <li className="rounded-lg bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className={`font-semibold ${task.status === "Completed" ? "line-through text-gray-400" : ""}`}>
            {task.title}
          </h3>
          {task.description && <p className="mt-1 text-sm text-gray-600 break-words">{task.description}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className={`rounded-full px-2 py-0.5 ${meta.cls}`}>{meta.label}</span>
            {task.dueDate && (
              <span className={overdue ? "font-medium text-red-600" : "text-gray-500"}>
                Due: {task.dueDate}{overdue && " (overdue)"}
              </span>
            )}
            {user.role === "Admin" && <span className="text-gray-400">by {task.ownerName}</span>}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <select value={task.status} onChange={(e) => onStatusChange(task, e.target.value)}
            className="rounded-md border px-2 py-1 text-sm">
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <button onClick={() => onEdit(task)} className="rounded-md border px-2 py-1 text-sm hover:bg-gray-50">Edit</button>
          <button onClick={() => onDelete(task)} className="rounded-md border border-red-200 px-2 py-1 text-sm text-red-600 hover:bg-red-50">Delete</button>
        </div>
      </div>
    </li>
  );
}