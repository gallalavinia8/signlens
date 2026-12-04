import React, { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { PasswordField } from "../components/PasswordField";
import { Button, Field } from "../components/ui";
import { useSettings } from "../store/settings";

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const { login, resetPassword, user, authReady } = useSettings();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  // Already signed in (e.g. opened /login on a device that remembers you).
  if (authReady && user && !loading) return <Navigate to={from} replace />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      setError("Enter your email and password to continue.");
      return;
    }
    setError("");
    setInfo("");
    setLoading(true);
    const err = await login(email, password, remember);
    setLoading(false);
    if (err) return setError(err);
    navigate(from, { replace: true });
  }

  async function forgot() {
    setError("");
    setInfo("");
    if (!email) return setError("Enter your email above first, then tap Forgot password.");
    const err = await resetPassword(email);
    if (err) return setError(err);
    setInfo("Password reset link sent. Check your email (and the spam folder).");
  }

  return (
    <AuthLayout tagline="Communication has no barriers.">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Welcome back</h1>
      <p className="mt-1.5 text-sm text-muted">Log in to continue your learning journey.</p>
      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <Field id="email" label="Email address" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <PasswordField id="password" label="Password" placeholder="Enter your password" value={password} onChange={setPassword} />
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-muted">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-line accent-accent" />
            Remember me
          </label>
          <button type="button" onClick={forgot} className="text-muted transition-colors duration-150 hover:text-ink">
            Forgot password?
          </button>
        </div>
        {error &&
        <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        }
        {info &&
        <p role="status" className="text-sm text-success">
            {info}
          </p>
        }
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Logging in…" : "Log in"}
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Don't have an account?{" "}
        <Link to="/register" className="font-medium text-ink hover:underline">
          Sign up
        </Link>
      </p>
    </AuthLayout>);

}