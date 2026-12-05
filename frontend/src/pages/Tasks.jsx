import { useCallback, useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client";
import Navbar from "../components/Navbar";
import TaskForm from "../components/TaskForm";
import TaskItem from "../components/TaskItem";
import Pagination from "../components/Pagination";
import { STATUSES } from "../constants";

const PAGE_SIZE = 5;

export default function Tasks() {
  const [data, setData] = useState({ items: [], totalCount: 0 });
  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formTask, setFormTask] = useState(undefined); // undefined=closed, null=new, obj=edit

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/tasks", {
        params: { status: status || undefined, search: search || undefined, page, pageSize: PAGE_SIZE },
      });
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [status, search, page]);

  useEffect(() => { load(); }, [load]);

  const changeStatus = async (task, newStatus) => {
    try {
      await api.put(`/tasks/${task.id}`, {
        title: task.title, description: task.description,
        status: newStatus, dueDate: task.dueDate,
      });
      load();
    } catch (err) { setError(getErrorMessage(err)); }
  };

  const remove = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    try {
      await api.delete(`/tasks/${task.id}`);
      if (data.items.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err) { setError(getErrorMessage(err)); }
  };

  const saved = () => { setFormTask(undefined); load(); };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-4xl p-4">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search tasks..." className="flex-1 rounded-md border px-3 py-2 text-sm" />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="rounded-md border px-3 py-2 text-sm">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <button onClick={() => setFormTask(null)}
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700">
            + New Task
          </button>
        </div>

        {error && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-600">{error}</p>}

        {loading ? (
          <p className="py-10 text-center text-gray-500">Loading...</p>
        ) : data.items.length === 0 ? (
          <p className="py-10 text-center text-gray-500">No tasks found.</p>
        ) : (
          <ul className="space-y-3">
            {data.items.map((t) => (
              <TaskItem key={t.id} task={t} onStatusChange={changeStatus}
                onEdit={setFormTask} onDelete={remove} />
            ))}
          </ul>
        )}

        <Pagination page={page} pageSize={PAGE_SIZE} total={data.totalCount} onChange={setPage} />
      </main>

      {formTask !== undefined && (
        <TaskForm task={formTask} onClose={() => setFormTask(undefined)} onSaved={saved} />
      )}
    </div>
  );
}