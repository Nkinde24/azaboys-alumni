import { denyUnlessAdmin } from "@/lib/auth";
import { reportRows } from "@/lib/data";

export const runtime = "nodejs";

const HEADERS = [
  "Membership No",
  "First Name",
  "Middle Name",
  "Surname",
  "Gender",
  "Work",
  "Number of Children",
  "Wife Name",
  "Child Name(s)",
  "Father's Name",
  "Mother's Name",
  "Residential Area",
  "Status",
];

function csvCell(value: string | number | null | undefined) {
  const text = value == null ? "" : String(value);
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export async function GET(request: Request) {
  const denied = await denyUnlessAdmin(request);
  if (denied) return denied;
  const lines = [HEADERS.join(",")];
  for (const row of await reportRows()) {
    lines.push(
      [
        row.membership_no,
        row.first_name,
        row.middle_name,
        row.surname,
        row.gender,
        row.work,
        row.child_count,
        row.wife_name,
        row.child_names,
        row.father_name,
        row.mother_name,
        row.residential_area,
        row.status,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return new Response(`\uFEFF${lines.join("\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="azaboys_alumni_register.csv"',
      "Cache-Control": "no-store",
    },
  });
}
