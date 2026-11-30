import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { PasswordField } from "../components/PasswordField";
import { Button, Field } from "../components/ui";
import { useSettings } from "../store/settings";

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useSettings();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      setError("Enter your email and password to continue.");
      return;
    }
    setError("");
    setLoading(true);
    const err = await login(email, password);
    setLoading(false);
    if (err) return setError(err);
    navigate("/dashboard");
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
            <input type="checkbox" className="h-4 w-4 rounded border-line accent-accent" /> Remember me
          </label>
          <button type="button" className="text-muted transition-colors duration-150 hover:text-ink">
            Forgot password?
          </button>
        </div>
        {error &&
        <p role="alert" className="text-sm text-danger">
            {error}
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