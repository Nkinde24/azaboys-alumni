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
  const isAdmin = user.role === "admin";
  const cards = [
    {
      label: "Approved alumni",
      value: stats.total,
      href: isAdmin ? "/admin/members?status=Approved" : null,
    },
    {
      label: "Waiting for approval",
      value: stats.pending,
      href: isAdmin ? "/admin/members?status=Pending" : null,
    },
    { label: "Male members", value: stats.male, href: null },
    { label: "Female members", value: stats.female, href: null },
  ] as const;

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-kicker">Overview</p>
          <h1>Dashboard</h1>
          <p>A snapshot of Azaboys Alumni membership.</p>
        </div>
        {isAdmin && (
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
        {cards.map((card) =>
          card.href ? (
            <Link key={card.label} href={card.href} className="card stat-card stat-card-link">
              <div className="stat-label">{card.label}</div>
              <div className="stat-value">{card.value}</div>
            </Link>
          ) : (
            <article key={card.label} className="card stat-card">
              <div className="stat-label">{card.label}</div>
              <div className="stat-value">{card.value}</div>
            </article>
          ),
        )}
      </div>
      <DashboardCharts male={stats.male} female={stats.female} areas={stats.areas} />
      {isAdmin ? (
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
                    <tr key={row.alumni_id} className="row-link">
                      <td data-label="Membership no.">
                        <Link href={`/admin/members/${row.alumni_id}`}>{row.membership_no || "—"}</Link>
                      </td>
                      <td data-label="Name">
                        <Link href={`/admin/members/${row.alumni_id}`}>
                          <strong>{fullName(row)}</strong>
                        </Link>
                      </td>
                      <td data-label="Gender">
                        <Link href={`/admin/members/${row.alumni_id}`}>{row.gender}</Link>
                      </td>
                      <td data-label="Residential area">
                        <Link href={`/admin/members/${row.alumni_id}`}>{row.residential_area || "—"}</Link>
                      </td>
                      <td data-label="Status">
                        <Link href={`/admin/members/${row.alumni_id}`}>
                          <StatusPill status={row.status} />
                        </Link>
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
