import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Backup" };

export default async function BackupPage() {
  await requireAdmin();

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-kicker">Administration</p>
          <h1>Backup and restore</h1>
          <p>Membership data is stored in Supabase Postgres. Use exports and the Supabase dashboard for copies.</p>
        </div>
      </div>

      <section className="card card-section" style={{ marginBottom: "1rem" }}>
        <h2>Download a member export</h2>
        <p className="lede">These files are generated from the live database and are suitable for offline records.</p>
        <div className="toolbar" style={{ marginTop: "0.9rem" }}>
          <a className="btn btn-outline" href="/reports/export.csv">
            Download CSV
          </a>
          <a className="btn btn-outline" href="/reports/export.xlsx">
            Download Excel
          </a>
          <a className="btn btn-outline" href="/reports/export.pdf">
            Download PDF
          </a>
        </div>
      </section>

      <section className="card card-section">
        <h2>Database backups</h2>
        <p className="lede">
          Full database backups and point-in-time recovery are managed in the Supabase project dashboard under Database → Backups.
          Restoring a production database should be done there, not from this app.
        </p>
        <div className="alert alert-warning" role="note" style={{ marginTop: "1rem", marginBottom: 0 }}>
          <span>
            Keep export downloads private. They can include personal membership details. Prefer Supabase dashboard restores for disaster recovery.
          </span>
        </div>
        <p className="help-note">
          Need the live register? Open the <Link href="/dashboard">dashboard</Link> export buttons or use the links above.
        </p>
      </section>
    </>
  );
}
