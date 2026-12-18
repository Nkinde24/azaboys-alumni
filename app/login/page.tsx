import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PasswordInput } from "@/components/PasswordInput";
import { loginAction } from "@/lib/actions";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/dashboard");
  return (
    <div className="auth-wrap center">
      <div className="auth-card card card-section">
        <div className="auth-intro">
          <p className="page-kicker">Member sign in</p>
          <h1>Welcome back</h1>
          <p>Use your alumni account to open the directory and your profile.</p>
        </div>
        <form action={loginAction}>
          <div className="field">
            <label className="form-label" htmlFor="username">
              Username
            </label>
            <input className="form-control" id="username" name="username" required autoFocus autoComplete="username" />
          </div>
          <div className="field">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <PasswordInput id="password" name="password" required autoComplete="current-password" />
          </div>
          <button className="btn btn-primary w-100" type="submit">
            Sign in
          </button>
        </form>
        <p className="help-note">
          New member? <Link href="/register">Submit an alumni registration</Link>
        </p>
      </div>
    </div>
  );
}
