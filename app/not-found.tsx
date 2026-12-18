import Link from "next/link";
import { currentUser } from "@/lib/auth";

export default async function NotFound() {
  const user = await currentUser();
  return (
    <div className="auth-wrap center">
      <div className="card card-section center-card">
        <p className="page-kicker">Something went wrong</p>
        <h1>404</h1>
        <p className="lede">The requested page or record was not found.</p>
        <Link className="btn btn-primary" href={user ? "/dashboard" : "/login"} style={{ marginTop: "1rem" }}>
          {user ? "Back to dashboard" : "Back to sign in"}
        </Link>
      </div>
    </div>
  );
}
