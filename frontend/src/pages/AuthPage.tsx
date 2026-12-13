import { ArrowRight, Ticket } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { api } from "../lib/api";

export function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session, login } = useAuth();
  const isRegister = location.pathname === "/register";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const from = (location.state as { from?: string } | null)?.from;
  const redirectTarget =
    from && (from !== "/admin" || session?.user.role === "admin") ? from : "/";

  if (session) return <Navigate to={redirectTarget} replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const next = isRegister
        ? await api.register({
            name: String(form.get("name")),
            email: String(form.get("email")),
            password: String(form.get("password")),
          })
        : await api.login({
            email: String(form.get("email")),
            password: String(form.get("password")),
          });
      login(next);
      const target =
        from && (from !== "/admin" || next.user.role === "admin") ? from : "/";
      navigate(target, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-ink px-5 py-10 text-white">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl items-center gap-12 lg:grid-cols-[1fr_.85fr]">
        <div className="hidden lg:block">
          <Link to="/" className="flex items-center gap-2 text-xl font-extrabold">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-coral"><Ticket size={20} /></span>
            Seatly
          </Link>
          <p className="mt-24 max-w-xl font-display text-6xl font-extrabold leading-[1.05]">
            The next great night starts <span className="text-coral">here.</span>
          </p>
          <p className="mt-6 max-w-lg text-lg text-slate-300">Discover live moments, secure your seats, and keep every booking in one place.</p>
        </div>
        <div className="rounded-[2rem] bg-white p-7 text-ink shadow-2xl sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-coral">{isRegister ? "Join Seatly" : "Welcome back"}</p>
          <h1 className="mt-3 font-display text-3xl font-extrabold">{isRegister ? "Create your account" : "Sign in to continue"}</h1>
          <form onSubmit={submit} className="mt-8 space-y-5">
            {isRegister && (
              <label className="block text-sm font-semibold">
                Full name
                <input name="name" required minLength={2} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-coral" placeholder="Ada Lovelace" />
              </label>
            )}
            <label className="block text-sm font-semibold">
              Email address
              <input name="email" type="email" required className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-coral" placeholder="you@example.com" />
            </label>
            <label className="block text-sm font-semibold">
              Password
              <input name="password" type="password" required minLength={8} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-coral" placeholder="At least 8 characters" />
            </label>
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-coral px-5 py-3 font-bold text-white hover:bg-[#e95739] disabled:opacity-60">
              {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"} <ArrowRight size={18} />
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">
            {isRegister ? "Already have an account?" : "New to Seatly?"}{" "}
            <Link to={isRegister ? "/login" : "/register"} className="font-bold text-coral">
              {isRegister ? "Sign in" : "Create account"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
