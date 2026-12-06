import { useCallback, useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client";
import Navbar from "../components/Navbar";
import TaskForm from "../components/TaskForm";
import TaskItem from "../components/TaskItem";
import Pagination from "../components/Pagination";
import { STATUSES } from "../constants";

const PAGE_SIZE = 8;

export default function Tasks() {
  const [data, setData] = useState({ items: [], totalCount: 0 });
  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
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

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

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

  const saved = (created) => {
    setFormTask(undefined);
    if (created) setSuccess("Task submitted. We'll notify you as soon as an admin reviews it.");
    load();
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-5 pb-12 pt-9 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <span className="text-[10px] font-bold tracking-[0.15em] text-indigo-600">YOUR WORKSPACE</span>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">My tasks</h1>
            <p className="mt-2 text-sm text-slate-500">Plan your work and keep an eye on task approvals.</p>
          </div>
          <button onClick={() => setFormTask(null)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/15 transition hover:-translate-y-0.5 hover:bg-indigo-700">
            <span className="text-lg leading-none">+</span> Create a task
          </button>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="flex min-h-[104px] items-center gap-[14px] rounded-[18px] border border-[#e9edf4] bg-white/90 p-[18px] shadow-[0_4px_16px_rgba(15,23,42,0.025)]">
            <span className="grid h-[43px] w-[43px] shrink-0 place-items-center rounded-[14px] bg-indigo-50 text-xl font-semibold text-indigo-600">◎</span>
            <div><p className="text-sm text-slate-500">All tasks</p><p className="mt-1 text-2xl font-semibold text-slate-900">{data.totalCount}</p></div>
          </div>
          <div className="flex min-h-[104px] items-center gap-[14px] rounded-[18px] border border-[#e9edf4] bg-white/90 p-[18px] shadow-[0_4px_16px_rgba(15,23,42,0.025)]">
            <span className="grid h-[43px] w-[43px] shrink-0 place-items-center rounded-[14px] bg-amber-50 text-xl font-semibold text-amber-600">◷</span>
            <div><p className="text-sm text-slate-500">Awaiting review</p><p className="mt-1 text-2xl font-semibold text-slate-900">{data.items.filter((task) => task.reviewStatus === "Pending").length}</p></div>
            <span className="ml-auto self-end text-xs text-slate-400">on this page</span>
          </div>
        </div>

        {success && <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><span>{success}</span><button onClick={() => setSuccess("")} aria-label="Dismiss" className="px-2 text-lg leading-none">×</button></div>}
        {error && <p className="mb-4 rounded-xl border border-rose-100 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

        <section className="rounded-[20px] border border-[#e9edf4] bg-white shadow-[0_8px_26px_rgba(15,23,42,0.035)]">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="font-semibold text-slate-900">Task list</h2>
              <p className="mt-1 text-xs text-slate-500">{data.totalCount} tasks in your workspace</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search tasks..." className="min-h-10 w-full rounded-[11px] border border-slate-200 bg-white px-3 text-[13px] text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 placeholder:text-slate-400 sm:w-56" />
              <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                className="min-h-10 w-full rounded-[11px] border border-slate-200 bg-white px-3 text-[13px] text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 sm:w-40">
                <option value="">All progress</option>
                {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>
          {loading ? (
            <p className="py-16 text-center text-sm text-slate-500">Loading your tasks...</p>
          ) : data.items.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-xl text-indigo-600">✓</span>
              <h3 className="mt-4 font-semibold text-slate-900">Nothing here yet</h3>
              <p className="mt-1 text-sm text-slate-500">Create a task to get started with your plan.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.items.map((task) => (
                <TaskItem key={task.id} task={task} onStatusChange={changeStatus}
                  onEdit={setFormTask} onDelete={remove} />
              ))}
            </ul>
          )}
          <div className="border-t border-slate-100 px-5 py-3">
            <Pagination page={page} pageSize={PAGE_SIZE} total={data.totalCount} onChange={setPage} />
          </div>
        </section>

      </main>

      {formTask !== undefined && (
        <TaskForm task={formTask} onClose={() => setFormTask(undefined)} onSaved={saved} />
      )}
    </div>
  );
}