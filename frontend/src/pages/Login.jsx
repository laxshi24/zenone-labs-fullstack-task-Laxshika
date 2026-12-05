import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../api/client";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Enter a valid email.";
    if (!form.password) e.password = "Password is required.";
    setErrors(e);
    if (Object.keys(e).length) return;

    setLoading(true);
    setServerError("");
    try {
      await login(form.email, form.password);
      navigate("/");
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const input = "mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400";

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} noValidate className="w-full max-w-sm space-y-4 rounded-xl bg-white p-6 shadow">
        <h1 className="text-xl font-bold">Login</h1>
        {serverError && <p className="rounded bg-red-50 p-2 text-sm text-red-600">{serverError}</p>}
        <div>
          <label className="text-sm font-medium">Email</label>
          <input name="email" value={form.email} onChange={change} className={input} />
          {errors.email && <p className="text-xs text-red-600">{errors.email}</p>}
        </div>
        <div>
          <label className="text-sm font-medium">Password</label>
          <input type="password" name="password" value={form.password} onChange={change} className={input} />
          {errors.password && <p className="text-xs text-red-600">{errors.password}</p>}
        </div>
        <button disabled={loading} className="w-full rounded-md bg-indigo-600 py-2 text-white hover:bg-indigo-700 disabled:opacity-50">
          {loading ? "Logging in..." : "Login"}
        </button>
        <p className="text-center text-sm">No account? <Link to="/register" className="text-indigo-600">Register</Link></p>
      </form>
    </div>
  );
}