import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../api/client";

export default function Login({ adminOnly = false }) {
  const { login, logout } = useAuth();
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
      const data = await login(form.email, form.password);
      if (adminOnly && data.user.role !== "Admin") {
        logout();
        setServerError("This account does not have administrator access.");
        return;
      }
      navigate(data.user.role === "Admin" ? "/admin" : "/tasks");
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const input = "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 transition placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10";

  return (
    <div className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-[minmax(360px,0.92fr)_minmax(450px,1.08fr)]">
      <section className="relative flex min-h-0 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#181a47] via-[#23245d] to-[#303078] px-[25px] py-6 text-white lg:min-h-screen lg:px-[clamp(36px,6vw,88px)] lg:py-[42px]">
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-[240px] -right-[180px] h-[540px] w-[540px] rounded-full border border-white/10 shadow-[0_0_0_48px_rgba(255,255,255,0.025),0_0_0_96px_rgba(255,255,255,0.02)]" />
        <div className="relative z-10 inline-flex items-center gap-[10px] text-[19px] font-bold tracking-[-0.045em]">
          <span className="grid h-[31px] w-[31px] place-items-center rounded-[10px] bg-gradient-to-br from-[#918aff] to-[#6e63f2] text-base font-bold text-white shadow-[0_5px_12px_rgba(79,70,229,0.22)]">T</span> Taskflow
        </div>
        <div className="relative z-10 mt-10 max-w-[450px] lg:-mt-[30px]">
          <span className="text-[10px] font-bold tracking-[0.15em] text-[#b7b9ff]">WORK, IN GOOD ORDER</span>
          <h2 className="my-[19px] text-[38px] font-semibold leading-[1.08] tracking-[-0.06em] lg:text-[clamp(38px,4.4vw,60px)]">Make every task<br />move forward.</h2>
          <p className="hidden max-w-[380px] text-[15px] leading-[1.8] text-[#c3c4df] lg:block">One clear place to plan work, review requests, and keep everyone in sync.</p>
        </div>
        <div className="relative z-10 hidden text-xs text-[#a4a6ce] lg:block">A calmer way to get things done.</div>
      </section>
      <section className="grid min-h-0 place-items-center bg-gradient-to-br from-indigo-50/60 via-white to-white px-[25px] py-10 lg:min-h-screen lg:px-7 lg:py-12">
        <form onSubmit={submit} noValidate className="w-full max-w-[420px]">
          <span className="text-[10px] font-bold tracking-[0.15em] text-indigo-600">{adminOnly ? "ADMINISTRATOR ACCESS" : "WELCOME BACK"}</span>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{adminOnly ? "Admin sign in" : "Sign in to your workspace"}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">{adminOnly ? "Sign in with your configured administrator account." : "Enter your details to continue to Taskflow."}</p>
          {serverError && <p className="mt-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{serverError}</p>}
          <div className="mt-7">
            <label className="text-sm font-medium text-slate-700">Email address</label>
            <input name="email" type="email" autoComplete="email" value={form.email} onChange={change} className={input} placeholder="you@company.com" />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
          </div>
          <div className="mt-5">
            <label className="text-sm font-medium text-slate-700">Password</label>
            <input type="password" name="password" autoComplete="current-password" value={form.password} onChange={change} className={input} placeholder="Enter your password" />
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
          </div>
          <button disabled={loading} className="mt-7 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-50">
            {loading ? "Signing in..." : "Sign in"}
          </button>
          {adminOnly ? (
            <p className="mt-6 text-center text-sm text-slate-500">Looking for user access? <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">User sign in</Link></p>
          ) : (
            <div className="mt-6 flex flex-col items-center justify-center gap-3 text-sm sm:flex-row sm:gap-5">
              <p className="text-slate-500">New to Taskflow? <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">Create an account</Link></p>
              <Link to="/admin-login" className="rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700">Admin login</Link>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}