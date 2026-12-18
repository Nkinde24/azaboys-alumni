import type { Metadata } from "next";
import Link from "next/link";
import { setStatusAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth";
import { fullName, listMembers } from "@/lib/data";
import { StatusPill } from "@/components/StatusPill";

export const metadata: Metadata = { title: "Approvals" };

const FILTERS = ["Pending", "Approved", "Rejected", "All"] as const;

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const selected = FILTERS.includes(params.status as (typeof FILTERS)[number]) ? (params.status as (typeof FILTERS)[number]) : "Pending";
  const records = await listMembers(selected);

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-kicker">Administration</p>
          <h1>Membership</h1>
          <p>Review new registrations and profile updates.</p>
        </div>
      </div>
      <div className="segment">
        {FILTERS.map((status) => (
          <Link key={status} className={selected === status ? "btn btn-sm btn-primary" : "btn btn-sm btn-outline"} href={`/admin/members?status=${status}`}>
            {status}
          </Link>
        ))}
      </div>
      <section className="card card-section">
        <div className="table-wrap table-cards">
          <table>
            <thead>
              <tr>
                <th>Membership no.</th>
                <th>Name</th>
                <th>Gender</th>
                <th>Residential area</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr>
                  <td className="empty" colSpan={6}>
                    Nothing in this list right now.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr key={row.alumni_id}>
                    <td data-label="Membership no.">{row.membership_no || "—"}</td>
                    <td data-label="Name">
                      <strong>{fullName(row)}</strong>
                    </td>
                    <td data-label="Gender">{row.gender}</td>
                    <td data-label="Residential area">{row.residential_area || "—"}</td>
                    <td data-label="Status">
                      <StatusPill status={row.status} />
                    </td>
                    <td data-label="Actions">
                      <div className="actions">
                        <Link className="btn btn-sm btn-outline" href={`/admin/members/${row.alumni_id}`}>
                          Edit
                        </Link>
                        {row.status !== "Approved" && (
                          <form action={setStatusAction}>
                            <input type="hidden" name="alumni_id" value={row.alumni_id} />
                            <input type="hidden" name="status" value="Approved" />
                            <button className="btn btn-sm btn-success" type="submit">
                              Approve
                            </button>
                          </form>
                        )}
                        {row.status !== "Rejected" && (
                          <form action={setStatusAction}>
                            <input type="hidden" name="alumni_id" value={row.alumni_id} />
                            <input type="hidden" name="status" value="Rejected" />
                            <button className="btn btn-sm btn-danger-outline" type="submit">
                              Reject
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
