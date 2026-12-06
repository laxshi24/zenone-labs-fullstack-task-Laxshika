import { useCallback, useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client";
import Navbar from "../components/Navbar";
import Pagination from "../components/Pagination";
import TaskForm from "../components/TaskForm";

const PAGE_SIZE = 8;
const FILTERS = [
  { value: "", label: "All tasks" },
  { value: "Pending", label: "Needs review" },
  { value: "Approved", label: "Approved" },
  { value: "Rejected", label: "Rejected" },
];

const reviewStyles = {
  Pending: "border-amber-200 bg-amber-50 text-amber-700",
  Approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Rejected: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function AdminDashboard() {
  const [summary, setSummary] = useState({
    totalUsers: 0, totalTasks: 0, pendingTasks: 0, approvedTasks: 0, rejectedTasks: 0,
  });
  const [data, setData] = useState({ items: [], totalCount: 0 });
  const [filter, setFilter] = useState("Pending");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formTask, setFormTask] = useState(undefined);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dashboardResponse, tasksResponse] = await Promise.all([
        api.get("/admin/dashboard"),
        api.get("/admin/tasks", {
          params: {
            reviewStatus: filter || undefined,
            search: search || undefined,
            page,
            pageSize: PAGE_SIZE,
          },
        }),
      ]);
      setSummary(dashboardResponse.data);
      setData(tasksResponse.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filter, search, page]);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const review = async (task, reviewStatus) => {
    let reviewNote = "";
    if (reviewStatus === "Rejected") {
      const reason = window.prompt(`Why are you rejecting "${task.title}"?`);
      if (reason === null) return;
      if (!reason.trim()) {
        setError("Add a short reason before rejecting a task.");
        return;
      }
      reviewNote = reason.trim();
    }

    try {
      await api.patch(`/admin/tasks/${task.id}/review`, { reviewStatus, reviewNote });
      setNotice(`"${task.title}" ${reviewStatus.toLowerCase()}. The user has been notified.`);
      if (data.items.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const saved = () => {
    setFormTask(undefined);
    setNotice("Task changes saved. The owner has been notified.");
    load();
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-5 pb-12 pt-9 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <span className="text-[10px] font-bold tracking-[0.15em] text-indigo-600">ADMIN WORKSPACE</span>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Review and manage</h1>
            <p className="mt-2 text-sm text-slate-500">Keep submissions moving and your team up to date.</p>
          </div>
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-800">
            <span className="font-semibold">{summary.pendingTasks} tasks</span> are waiting for your review
          </div>
        </div>

        <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <div className="flex min-h-[104px] items-center gap-[14px] rounded-[18px] border border-[#e9edf4] bg-white/90 p-[18px] shadow-[0_4px_16px_rgba(15,23,42,0.025)]">
            <span className="grid h-[43px] w-[43px] shrink-0 place-items-center rounded-[14px] bg-indigo-50 text-xl font-semibold text-indigo-600">♙</span>
            <div><p className="text-sm text-slate-500">Team members</p><p className="mt-1 text-2xl font-semibold text-slate-900">{summary.totalUsers}</p></div>
          </div>
          <div className="flex min-h-[104px] items-center gap-[14px] rounded-[18px] border border-[#e9edf4] bg-white/90 p-[18px] shadow-[0_4px_16px_rgba(15,23,42,0.025)]">
            <span className="grid h-[43px] w-[43px] shrink-0 place-items-center rounded-[14px] bg-sky-50 text-xl font-semibold text-sky-600">▤</span>
            <div><p className="text-sm text-slate-500">All submissions</p><p className="mt-1 text-2xl font-semibold text-slate-900">{summary.totalTasks}</p></div>
          </div>
          <div className="flex min-h-[104px] items-center gap-[14px] rounded-[18px] border border-[#e9edf4] bg-white/90 p-[18px] shadow-[0_4px_16px_rgba(15,23,42,0.025)]">
            <span className="grid h-[43px] w-[43px] shrink-0 place-items-center rounded-[14px] bg-amber-50 text-xl font-semibold text-amber-600">◷</span>
            <div><p className="text-sm text-slate-500">Needs review</p><p className="mt-1 text-2xl font-semibold text-slate-900">{summary.pendingTasks}</p></div>
          </div>
          <div className="flex min-h-[104px] items-center gap-[14px] rounded-[18px] border border-[#e9edf4] bg-white/90 p-[18px] shadow-[0_4px_16px_rgba(15,23,42,0.025)]">
            <span className="grid h-[43px] w-[43px] shrink-0 place-items-center rounded-[14px] bg-emerald-50 text-xl font-semibold text-emerald-600">✓</span>
            <div><p className="text-sm text-slate-500">Approved</p><p className="mt-1 text-2xl font-semibold text-slate-900">{summary.approvedTasks}</p></div>
          </div>
          <div className="flex min-h-[104px] items-center gap-[14px] rounded-[18px] border border-[#e9edf4] bg-white/90 p-[18px] shadow-[0_4px_16px_rgba(15,23,42,0.025)]">
            <span className="grid h-[43px] w-[43px] shrink-0 place-items-center rounded-[14px] bg-rose-50 text-xl font-semibold text-rose-600">×</span>
            <div><p className="text-sm text-slate-500">Rejected</p><p className="mt-1 text-2xl font-semibold text-slate-900">{summary.rejectedTasks}</p></div>
          </div>
        </section>

        {notice && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span>{notice}</span>
            <button onClick={() => setNotice("")} aria-label="Dismiss" className="px-2 text-lg leading-none">×</button>
          </div>
        )}
        {error && <p className="mb-4 rounded-xl border border-rose-100 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

        <section className="rounded-[20px] border border-[#e9edf4] bg-white shadow-[0_8px_26px_rgba(15,23,42,0.035)]">
          <div className="border-b border-slate-100 p-4 sm:px-5 sm:py-4">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">Task submissions</h2>
                <p className="mt-1 text-xs text-slate-500">Review requests, update task details, and notify owners.</p>
              </div>
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search title or owner..."
                className="min-h-10 w-full rounded-[11px] border border-slate-200 bg-white px-3 text-[13px] text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 xl:w-64"
              />
            </div>
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {FILTERS.map((item) => (
                <button
                  key={item.value}
                  onClick={() => { setFilter(item.value); setPage(1); }}
                  className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    filter === item.value
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item.label}{item.value === "Pending" ? ` · ${summary.pendingTasks}` : ""}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="py-16 text-center text-sm text-slate-500">Loading submissions...</p>
          ) : data.items.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-xl text-emerald-600">✓</span>
              <h3 className="mt-4 font-semibold text-slate-900">You're all caught up</h3>
              <p className="mt-1 text-sm text-slate-500">There are no tasks in this view.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.items.map((task) => (
                <li key={task.id} className="px-4 py-5 transition hover:bg-slate-50/60 sm:px-5">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-900">{task.title}</h3>
                        <span className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${reviewStyles[task.reviewStatus]}`}>
                          {task.reviewStatus === "Pending" ? "Needs review" : task.reviewStatus}
                        </span>
                      </div>
                      {task.description && <p className="mt-2 max-w-3xl break-words text-sm leading-6 text-slate-500">{task.description}</p>}
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-2">
                          <span className="grid h-6 w-6 place-items-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">{task.ownerName?.slice(0, 1).toUpperCase()}</span>
                          {task.ownerName}
                        </span>
                        <span>Submitted {new Date(task.createdAt).toLocaleDateString()}</span>
                        <span className="rounded-lg bg-slate-100 px-2 py-1">{task.status.replace("InProgress", "In progress")}</span>
                        {task.dueDate && <span>Due {task.dueDate}</span>}
                      </div>
                      {task.reviewNote && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">Previous note: {task.reviewNote}</p>}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {task.reviewStatus === "Pending" && (
                        <>
                          <button onClick={() => review(task, "Approved")} className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700">Approve</button>
                          <button onClick={() => review(task, "Rejected")} className="rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50">Reject</button>
                        </>
                      )}
                      <button onClick={() => setFormTask(task)} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100">Edit task</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-slate-100 px-5 py-3">
            <Pagination page={page} pageSize={PAGE_SIZE} total={data.totalCount} onChange={setPage} />
          </div>
        </section>
      </main>
      {formTask !== undefined && (
        <TaskForm task={formTask} admin onClose={() => setFormTask(undefined)} onSaved={saved} />
      )}
    </div>
  );
}
