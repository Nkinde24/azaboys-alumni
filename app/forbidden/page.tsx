import Link from "next/link";
import { currentUser } from "@/lib/auth";

export default async function ForbiddenPage() {
  const user = await currentUser();
  return (
    <div className="auth-wrap center">
      <div className="card card-section center-card">
        <p className="page-kicker">Something went wrong</p>
        <h1>403</h1>
        <p className="lede">You do not have permission to access this page.</p>
        <Link className="btn btn-primary" href={user ? "/dashboard" : "/login"} style={{ marginTop: "1rem" }}>
          {user ? "Back to dashboard" : "Back to sign in"}
        </Link>
      </div>
    </div>
  );
}
