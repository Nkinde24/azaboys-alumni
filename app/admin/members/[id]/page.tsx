import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlumniFields } from "@/components/AlumniFields";
import { StatusPill } from "@/components/StatusPill";
import { editMemberAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth";
import { childrenText, fullName, getAlumni } from "@/lib/data";

export const metadata: Metadata = { title: "Edit member" };

export default async function EditMemberPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const alumniId = Number(id);
  if (!Number.isInteger(alumniId)) notFound();
  const record = await getAlumni(alumniId);
  if (!record) notFound();
  const kids = await childrenText(record.alumni_id);

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-kicker">{record.membership_no || "No membership number yet"}</p>
          <h1>Edit alumni record</h1>
          <p>
            {fullName(record)} · <StatusPill status={record.status} />
          </p>
        </div>
      </div>
      <section className="card card-section">
        <form action={editMemberAction} className="form-grid">
          <input type="hidden" name="alumni_id" value={record.alumni_id} />
          <AlumniFields values={record} childrenText={kids} />
          <div className="span-all gap">
            <button className="btn btn-primary" type="submit">
              Save changes
            </button>
            <Link className="btn btn-outline" href="/admin/members?status=All">
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </>
  );
}
