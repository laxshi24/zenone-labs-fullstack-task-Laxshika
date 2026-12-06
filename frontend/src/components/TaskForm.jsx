import { useState } from "react";
import api, { getErrorMessage } from "../api/client";
import { STATUSES } from "../constants";

export default function TaskForm({ task, onClose, onSaved, admin = false }) {
  const [form, setForm] = useState({
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? "ToDo",
    dueDate: task?.dueDate ?? "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = "Title is required.";
    else if (form.title.length > 200) e.title = "Max 200 characters.";
    if (form.description.length > 2000) e.description = "Max 2000 characters.";
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    setServerError("");
    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      status: form.status,
      dueDate: form.dueDate || null,
    };
    try {
      if (task && admin) await api.put(`/admin/tasks/${task.id}`, payload);
      else if (task) await api.put(`/tasks/${task.id}`, payload);
      else await api.post("/tasks", payload);
      onSaved(!task);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const input = "mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400";

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={submit} noValidate
        className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold">{task ? "Edit task" : "New task"}</h2>

        {serverError && <p className="rounded bg-red-50 p-2 text-sm text-red-600">{serverError}</p>}

        <div>
          <label className="text-sm font-medium">Title *</label>
          <input name="title" value={form.title} onChange={change} className={input} />
          {errors.title && <p className="text-xs text-red-600">{errors.title}</p>}
        </div>

        <div>
          <label className="text-sm font-medium">Description</label>
          <textarea name="description" rows={3} value={form.description}
            onChange={change} className={input} />
          {errors.description && <p className="text-xs text-red-600">{errors.description}</p>}
        </div>

        <div className={`grid ${task && (admin || task.reviewStatus === "Approved") ? "grid-cols-2" : "grid-cols-1"} gap-3`}>
          {task && (admin || task.reviewStatus === "Approved") && (
            <div>
              <label className="text-sm font-medium">Progress</label>
              <select name="status" value={form.status} onChange={change} className={input}>
                {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="text-sm font-medium">Due Date</label>
            <input type="date" name="dueDate" value={form.dueDate} onChange={change} className={input} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">Cancel</button>
          <button disabled={saving}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50">
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}