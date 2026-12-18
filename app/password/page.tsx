import type { Metadata } from "next";
import { changePasswordAction } from "@/lib/actions";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Change password" };

export default async function PasswordPage() {
  await requireUser();
  return (
    <div className="auth-wrap center">
      <div className="auth-card card card-section">
        <div className="auth-intro">
          <p className="page-kicker">Security</p>
          <h1>Change password</h1>
          <p>Choose a password you do not use anywhere else.</p>
        </div>
        <form action={changePasswordAction}>
          <div className="field">
            <label className="form-label" htmlFor="old_password">
              Current password
            </label>
            <input className="form-control" id="old_password" type="password" name="old_password" required autoComplete="current-password" />
          </div>
          <div className="field">
            <label className="form-label" htmlFor="new_password">
              New password
            </label>
            <input className="form-control" id="new_password" type="password" name="new_password" minLength={10} required autoComplete="new-password" />
            <p className="help-note">At least 10 characters.</p>
          </div>
          <button className="btn btn-primary" type="submit">
            Update password
          </button>
        </form>
      </div>
    </div>
  );
}
