import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { PasswordField } from "../components/PasswordField";
import { Button, Field } from "../components/ui";
import { useSettings } from "../store/settings";

export function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { register } = useSettings();

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) return setError("Please fill in every field.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setError("Please enter a valid email address.");
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    if (form.password !== form.confirm) return setError("Passwords don't match.");
    setError("");
    setLoading(true);
    const err = await register(form.name, form.email, form.password);
    if (err) {
      setLoading(false);
      return setError(err);
    }
    navigate("/dashboard", { replace: true });
  }

  return (
    <AuthLayout tagline="Together for a more inclusive community." backToLogin>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Create your account</h1>
      <p className="mt-1.5 text-sm text-muted">Join SignLens and start learning ASL today.</p>
      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <Field id="name" label="Full name" placeholder="Enter your full name" value={form.name} onChange={(e) => set("name")(e.target.value)} />
        <Field id="email" label="Email address" type="email" placeholder="you@example.com" value={form.email} onChange={(e) => set("email")(e.target.value)} />
        <PasswordField id="password" label="Password" placeholder="At least 8 characters" value={form.password} onChange={set("password")} />
        <PasswordField id="confirm" label="Confirm password" placeholder="Repeat your password" value={form.confirm} onChange={set("confirm")} />
        {error &&
        <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        }
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Creating account…" : "Sign up"}
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-ink hover:underline">
          Log in
        </Link>
      </p>
    </AuthLayout>);

}