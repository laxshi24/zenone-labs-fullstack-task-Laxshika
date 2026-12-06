import { STATUSES } from "../constants";

export default function TaskItem({ task, onStatusChange, onEdit, onDelete }) {
  const meta = STATUSES.find((s) => s.value === task.status);
  const review = {
    Pending: "border-amber-200 bg-amber-50 text-amber-700",
    Approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
    Rejected: "border-rose-200 bg-rose-50 text-rose-700",
  }[task.reviewStatus];
  const today = new Date().toISOString().slice(0, 10);
  const overdue = task.dueDate && task.dueDate < today && task.status !== "Completed";

  return (
    <li className="px-5 py-[19px] transition-colors hover:bg-[#fafbff]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className={`text-base font-semibold ${task.status === "Completed" ? "line-through text-slate-400" : "text-slate-900"}`}>
            {task.title}
          </h3>
          {task.description && <p className="mt-1.5 break-words text-sm leading-6 text-slate-500">{task.description}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className={`rounded-lg px-2.5 py-1 font-medium ${meta.cls}`}>{meta.label}</span>
            <span className={`rounded-lg border px-2.5 py-1 font-medium ${review}`}>
              {task.reviewStatus === "Pending" ? "Awaiting review" : task.reviewStatus}
            </span>
            {task.dueDate && (
              <span className={`rounded-lg px-2 py-1 ${overdue ? "bg-rose-50 font-medium text-rose-600" : "text-slate-500"}`}>
                Due {task.dueDate}{overdue && " · overdue"}
              </span>
            )}
          </div>
          {task.reviewNote && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">Admin note: {task.reviewNote}</p>}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {task.reviewStatus === "Approved" && (
            <select aria-label={`Progress for ${task.title}`} value={task.status} onChange={(e) => onStatusChange(task, e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400">
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          )}
          {task.reviewStatus !== "Approved" && (
            <button onClick={() => onEdit(task)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50">
              {task.reviewStatus === "Rejected" ? "Edit & resubmit" : "Edit"}
            </button>
          )}
          <button onClick={() => onDelete(task)} className="rounded-xl border border-rose-100 px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50">Delete</button>
        </div>
      </div>
    </li>
  );
}