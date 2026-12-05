import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="bg-white shadow-sm">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <h1 className="text-lg font-bold text-indigo-600">TaskManager</h1>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden sm:inline text-gray-600">{user?.name}</span>
          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
            {user?.role}
          </span>
          <button onClick={logout} className="rounded-md border px-3 py-1 hover:bg-gray-50">
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}