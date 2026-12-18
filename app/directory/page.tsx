import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { fullName, searchDirectory } from "@/lib/data";

export const metadata: Metadata = { title: "Directory" };

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; notice?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const query = (params.q ?? "").trim();
  const records = await searchDirectory(query, user.role === "admin");

  return (
    <>
      {params.notice === "no-profile" && (
        <div className="alert alert-info" role="status">
          <span>Administrators do not have an alumni profile. Use Alumni Directory to manage records.</span>
        </div>
      )}
      <div className="page-head">
        <div>
          <p className="page-kicker">Members</p>
          <h1>Alumni directory</h1>
          <p>
            {user.role === "admin"
              ? "Search every record by name, membership number, or area."
              : "Search approved members by name, membership number, or area."}
          </p>
        </div>
        {user.role === "admin" && (
          <Link className="btn btn-primary" href="/admin/members?status=All">
            Manage records
          </Link>
        )}
      </div>
      <form className="search-bar" action="/directory">
        <input
          name="q"
          defaultValue={query}
          className="form-control"
          placeholder="Search name, membership number, or area"
          aria-label="Search alumni"
        />
        <button className="btn btn-primary" type="submit">
          Search
        </button>
        <Link className="btn btn-outline" href="/directory">
          Clear
        </Link>
      </form>
      <section className="card card-section">
        <div className="table-wrap table-cards">
          <table>
            <thead>
              <tr>
                <th>Membership no.</th>
                <th>Full name</th>
                <th>Gender</th>
                <th>Work</th>
                <th>Children</th>
                <th>Residential area</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr>
                  <td className="empty" colSpan={6}>
                    No matching members. Try a different name or area.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr key={row.alumni_id}>
                    <td data-label="Membership no.">{row.membership_no}</td>
                    <td data-label="Full name">
                      <strong>{fullName(row)}</strong>
                    </td>
                    <td data-label="Gender">{row.gender}</td>
                    <td data-label="Work">{row.work || "—"}</td>
                    <td data-label="Children">{row.child_count ?? 0}</td>
                    <td data-label="Residential area">{row.residential_area || "—"}</td>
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
