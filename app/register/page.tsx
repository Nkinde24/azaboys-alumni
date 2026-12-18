import type { Metadata } from "next";
import Link from "next/link";
import { AlumniFields } from "@/components/AlumniFields";
import { PasswordInput } from "@/components/PasswordInput";
import { registerAction } from "@/lib/actions";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <div className="auth-wrap">
      <div className="auth-card wide card card-section">
        <div className="auth-intro">
          <p className="page-kicker">Join the association</p>
          <h1>Alumni registration</h1>
          <p>An administrator reviews every registration before the account is approved. Fields marked * are required.</p>
        </div>
        <form action={registerAction} className="form-grid">
          <AlumniFields />
          <div className="span-all">
            <div className="section-title">Account</div>
          </div>
          <div className="field-6">
            <label className="form-label" htmlFor="username">
              Username *
            </label>
            <input className="form-control" id="username" name="username" required minLength={3} autoComplete="username" />
          </div>
          <div className="field-6">
            <label className="form-label" htmlFor="password">
              Password *
            </label>
            <PasswordInput id="password" name="password" required minLength={10} autoComplete="new-password" />
            <p className="help-note">At least 10 characters.</p>
          </div>
          <div className="span-all gap">
            <button className="btn btn-primary" type="submit">
              Submit registration
            </button>
            <Link className="btn btn-outline" href="/login">
              Back to sign in
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
