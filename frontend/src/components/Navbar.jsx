import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import NotificationsBell from "./NotificationsBell";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const dashboardPath = user?.role === "Admin" ? "/admin" : "/tasks";

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <div className="flex items-center gap-9">
          <Link to={dashboardPath} className="inline-flex items-center gap-[10px] text-[19px] font-bold tracking-[-0.045em] text-slate-950 no-underline">
            <span className="grid h-[31px] w-[31px] place-items-center rounded-[10px] bg-gradient-to-br from-[#7165f5] to-indigo-600 text-base font-bold text-white shadow-[0_5px_12px_rgba(79,70,229,0.22)]">T</span> Taskflow
          </Link>
          <nav className="hidden items-center gap-1 sm:flex">
            <Link to={dashboardPath} className={`rounded-[10px] px-[13px] py-[9px] text-[13px] font-semibold transition-colors ${
              location.pathname === dashboardPath
                ? "bg-[#f1f0ff] text-[#5145d8]"
                : "text-slate-500 hover:bg-[#f1f0ff] hover:text-[#5145d8]"
            }`}>
              {user?.role === "Admin" ? "Overview" : "My tasks"}
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <NotificationsBell />
          <div className="hidden items-center gap-3 border-l border-slate-200 pl-4 sm:flex">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
              {user?.name?.slice(0, 1).toUpperCase()}
            </span>
            <div className="hidden leading-tight md:block">
              <p className="max-w-36 truncate text-sm font-semibold text-slate-800">{user?.name}</p>
              <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">{user?.role}</p>
            </div>
          </div>
          <button onClick={logout} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600">
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}