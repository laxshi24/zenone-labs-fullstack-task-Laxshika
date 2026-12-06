import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/useAuth";

export default function NotificationsBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState({ items: [], unreadCount: 0 });
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await api.get("/notifications");
        if (active) {
          setData(response.data);
          setError("");
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      }
    };

    load();
    const interval = window.setInterval(load, 20000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const markAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setData((current) => ({
        ...current,
        unreadCount: 0,
        items: current.items.map((item) => ({ ...item, isRead: true })),
      }));
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const openNotification = async (item) => {
    if (!item.isRead) {
      try {
        await api.patch(`/notifications/${item.id}/read`);
        setData((current) => ({
          ...current,
          unreadCount: Math.max(0, current.unreadCount - 1),
          items: current.items.map((notification) =>
            notification.id === item.id ? { ...notification, isRead: true } : notification),
        }));
      } catch (err) {
        setError(getErrorMessage(err));
        return;
      }
    }
    setOpen(false);
    if (item.taskId) navigate(user.role === "Admin" ? "/admin" : "/tasks");
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Notifications${data.unreadCount ? `, ${data.unreadCount} unread` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="relative grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-200 hover:text-indigo-600"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" />
        </svg>
        {data.unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
            {data.unreadCount > 9 ? "9+" : data.unreadCount}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+13px)] z-50 w-[min(360px,calc(100vw-28px))] overflow-hidden rounded-2xl border border-[#e8ebf2] bg-white shadow-[0_20px_50px_rgba(15,23,42,0.16)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">Notifications</p>
              <p className="mt-0.5 text-xs text-slate-500">{data.unreadCount} unread</p>
            </div>
            {data.unreadCount > 0 && (
              <button onClick={markAllRead} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                Mark all read
              </button>
            )}
          </div>
          {error && <p className="px-4 py-3 text-xs text-red-600">{error}</p>}
          {data.items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">You're all caught up.</p>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              {data.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => openNotification(item)}
                  className={`w-full border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 ${item.isRead ? "bg-white" : "bg-indigo-50/50"}`}
                >
                  <span className="flex items-start gap-3">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.isRead ? "bg-slate-200" : "bg-indigo-500"}`} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-800">{item.title}</span>
                      <span className="mt-1 block text-xs leading-5 text-slate-500">{item.message}</span>
                      <span className="mt-1 block text-[11px] text-slate-400">{new Date(item.createdAt).toLocaleString()}</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
