import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../api/client";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (form.name.trim().length < 2) e.name = "Name must be at least 2 characters.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Enter a valid email.";
    if (form.password.length < 6) e.password = "Password must be at least 6 characters.";
    if (form.password !== form.confirm) e.confirm = "Passwords do not match.";
    setErrors(e);
    if (Object.keys(e).length) return;

    setLoading(true);
    setServerError("");
    try {
      const data = await register(form.name, form.email, form.password);
      navigate(data.user.role === "Admin" ? "/admin" : "/tasks");
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const input = "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 transition placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10";
  const field = (name, label, type = "text") => (
    <div>
      <label className="text-sm font-medium text-slate-700">{label}</label>
      <input type={type} name={name} autoComplete={name === "password" || name === "confirm" ? "new-password" : name} value={form[name]} onChange={change} className={input} />
      {errors[name] && <p className="mt-1 text-xs text-red-600">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-[minmax(360px,0.92fr)_minmax(450px,1.08fr)]">
      <section className="relative flex min-h-0 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#181a47] via-[#23245d] to-[#303078] px-[25px] py-6 text-white lg:min-h-screen lg:px-[clamp(36px,6vw,88px)] lg:py-[42px]">
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-[240px] -right-[180px] h-[540px] w-[540px] rounded-full border border-white/10 shadow-[0_0_0_48px_rgba(255,255,255,0.025),0_0_0_96px_rgba(255,255,255,0.02)]" />
        <div className="relative z-10 inline-flex items-center gap-[10px] text-[19px] font-bold tracking-[-0.045em]">
          <span className="grid h-[31px] w-[31px] place-items-center rounded-[10px] bg-gradient-to-br from-[#918aff] to-[#6e63f2] text-base font-bold text-white shadow-[0_5px_12px_rgba(79,70,229,0.22)]">T</span> Taskflow
        </div>
        <div className="relative z-10 mt-10 max-w-[450px] lg:-mt-[30px]">
          <span className="text-[10px] font-bold tracking-[0.15em] text-[#b7b9ff]">A BETTER WAY TO WORK</span>
          <h2 className="my-[19px] text-[38px] font-semibold leading-[1.08] tracking-[-0.06em] lg:text-[clamp(38px,4.4vw,60px)]">Start with a plan.<br />Finish with progress.</h2>
          <p className="hidden max-w-[380px] text-[15px] leading-[1.8] text-[#c3c4df] lg:block">Create your workspace account and bring your next great idea to life.</p>
        </div>
        <div className="relative z-10 hidden text-xs text-[#a4a6ce] lg:block">Thoughtful work starts here.</div>
      </section>
      <section className="grid min-h-0 place-items-center bg-gradient-to-br from-indigo-50/60 via-white to-white px-[25px] py-10 lg:min-h-screen lg:px-7 lg:py-12">
        <form onSubmit={submit} noValidate className="w-full max-w-[420px]">
          <span className="text-[10px] font-bold tracking-[0.15em] text-indigo-600">GET STARTED</span>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Create your account</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">A few details and you're ready to get moving.</p>
          {serverError && <p className="mt-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{serverError}</p>}
          <div className="mt-7 space-y-4">
            {field("name", "Full name")}
            {field("email", "Email address", "email")}
            {field("password", "Password", "password")}
            {field("confirm", "Confirm password", "password")}
          </div>
          <button disabled={loading} className="mt-7 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-50">
            {loading ? "Creating account..." : "Create account"}
          </button>
          <p className="mt-6 text-center text-sm text-slate-500">Already have an account? <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">Sign in</Link></p>
        </form>
      </section>
    </div>
  );
}