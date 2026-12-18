import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AlumniFields } from "@/components/AlumniFields";
import { StatusPill } from "@/components/StatusPill";
import { updateProfileAction } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { childrenText, getAlumni } from "@/lib/data";

export const metadata: Metadata = { title: "My profile" };

export default async function ProfilePage() {
  const user = await requireUser();
  if (user.role === "admin" || !user.alumni_id) redirect("/directory?notice=no-profile");
  const record = await getAlumni(user.alumni_id);
  if (!record) redirect("/directory?notice=no-profile");
  const kids = await childrenText(record.alumni_id);

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-kicker">{record.membership_no || "Pending membership"}</p>
          <h1>My profile</h1>
          <p>
            Status: <StatusPill status={record.status} />
          </p>
        </div>
      </div>
      <section className="card card-section">
        <p className="lede" style={{ marginBottom: "1rem" }}>
          Submit changes here. They stay pending until an administrator approves them.
        </p>
        <form action={updateProfileAction} className="form-grid">
          <AlumniFields values={record} childrenText={kids} />
          <div className="span-all">
            <button className="btn btn-primary" type="submit">
              Submit profile changes
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
