import type { Metadata } from "next";
import Link from "next/link";
import { DashboardCharts } from "@/components/DashboardCharts";
import { StatusPill } from "@/components/StatusPill";
import { requireUser } from "@/lib/auth";
import { dashboardStats, fullName, recentAlumni } from "@/lib/data";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const stats = await dashboardStats();
  const recent = user.role === "admin" ? await recentAlumni() : [];
  const cards = [
    ["Approved alumni", stats.total],
    ["Waiting for approval", stats.pending],
    ["Male members", stats.male],
    ["Female members", stats.female],
  ] as const;

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-kicker">Overview</p>
          <h1>Dashboard</h1>
          <p>A snapshot of Azaboys Alumni membership.</p>
        </div>
        {user.role === "admin" && (
          <div className="toolbar">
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
        )}
      </div>
      <div className="stats">
        {cards.map(([label, value]) => (
          <article key={label} className="card stat-card">
            <div className="stat-label">{label}</div>
            <div className="stat-value">{value}</div>
          </article>
        ))}
      </div>
      <DashboardCharts male={stats.male} female={stats.female} areas={stats.areas} />
      {user.role === "admin" ? (
        <section className="card card-section" style={{ marginTop: "1rem" }}>
          <div className="page-head" style={{ marginBottom: "0.6rem" }}>
            <h2 style={{ margin: 0 }}>Latest registrations</h2>
            <Link href="/admin/members?status=All">Manage members</Link>
          </div>
          <div className="table-wrap table-cards">
            <table>
              <thead>
                <tr>
                  <th>Membership no.</th>
                  <th>Name</th>
                  <th>Gender</th>
                  <th>Residential area</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.length === 0 ? (
                  <tr>
                    <td className="empty" colSpan={5}>
                      No registrations yet.
                    </td>
                  </tr>
                ) : (
                  recent.map((row) => (
                    <tr key={row.alumni_id}>
                      <td data-label="Membership no.">{row.membership_no || "—"}</td>
                      <td data-label="Name">{fullName(row)}</td>
                      <td data-label="Gender">{row.gender}</td>
                      <td data-label="Residential area">{row.residential_area || "—"}</td>
                      <td data-label="Status">
                        <StatusPill status={row.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="callout" style={{ marginTop: "1rem" }}>
          <h2>Your membership</h2>
          <p className="lede">Open your profile to request an update. An administrator reviews every change before it is published.</p>
          <Link className="btn btn-primary" href="/profile" style={{ marginTop: "0.9rem" }}>
            Open my profile
          </Link>
        </section>
      )}
    </>
  );
}
