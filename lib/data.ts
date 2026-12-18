import { getSql, ready } from "./db";
import type { AccountRow, AlumniRow, AreaStat, ReportRow } from "./types";

export function membershipNo(alumniId: number) {
  return `AZB-98-01-${String(alumniId).padStart(5, "0")}`;
}

export async function saveChildren(alumniId: number, raw: string) {
  await ready();
  const sql = getSql();
  const names = raw
    .split(/\r?\n/)
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => name.slice(0, 120));
  await sql`DELETE FROM children WHERE alumni_id = ${alumniId}`;
  for (const name of names) {
    await sql`INSERT INTO children(alumni_id, child_name) VALUES (${alumniId}, ${name})`;
  }
}

export async function childrenText(alumniId: number) {
  await ready();
  const sql = getSql();
  const rows = await sql<{ child_name: string }[]>`
    SELECT child_name FROM children WHERE alumni_id = ${alumniId} ORDER BY child_id
  `;
  return rows.map((row) => row.child_name).join("\n");
}

export function fullName(row: { first_name: string; middle_name?: string | null; surname: string }) {
  return [row.first_name, row.middle_name, row.surname].filter(Boolean).join(" ");
}

function asNumber(value: unknown) {
  return Number(value ?? 0);
}

export async function dashboardStats() {
  await ready();
  const sql = getSql();
  const [totals] = await sql<{ total: number; pending: number; male: number; female: number }[]>`
    SELECT
      COUNT(*) FILTER (WHERE status = 'Approved')::int AS total,
      COUNT(*) FILTER (WHERE status = 'Pending')::int AS pending,
      COUNT(*) FILTER (WHERE status = 'Approved' AND gender = 'Male')::int AS male,
      COUNT(*) FILTER (WHERE status = 'Approved' AND gender = 'Female')::int AS female
    FROM alumni
  `;
  const areas = await sql<{ area: string; total: number }[]>`
    SELECT COALESCE(NULLIF(residential_area, ''), 'Not provided') AS area,
           COUNT(*)::int AS total
    FROM alumni
    WHERE status = 'Approved'
    GROUP BY area
    ORDER BY total DESC
    LIMIT 8
  `;
  return {
    total: asNumber(totals?.total),
    pending: asNumber(totals?.pending),
    male: asNumber(totals?.male),
    female: asNumber(totals?.female),
    areas: areas as AreaStat[],
  };
}

export async function recentAlumni() {
  await ready();
  const sql = getSql();
  return (await sql<AlumniRow[]>`
    SELECT alumni_id, membership_no, first_name, middle_name, surname, gender, residential_area, status
    FROM alumni
    ORDER BY alumni_id DESC
    LIMIT 8
  `) as AlumniRow[];
}

export async function searchDirectory(query: string, includeUnapproved: boolean) {
  await ready();
  const sql = getSql();
  if (!query) {
    return (await sql<AlumniRow[]>`
      SELECT a.*,
             (SELECT COUNT(*)::int FROM children c WHERE c.alumni_id = a.alumni_id) AS child_count
      FROM alumni a
      WHERE (${includeUnapproved} OR a.status = 'Approved')
      ORDER BY a.surname, a.first_name
    `) as AlumniRow[];
  }
  const pattern = `%${query}%`;
  return (await sql<AlumniRow[]>`
    SELECT a.*,
           (SELECT COUNT(*)::int FROM children c WHERE c.alumni_id = a.alumni_id) AS child_count
    FROM alumni a
    WHERE (${includeUnapproved} OR a.status = 'Approved')
      AND (
        a.first_name ILIKE ${pattern}
        OR a.middle_name ILIKE ${pattern}
        OR a.surname ILIKE ${pattern}
        OR a.membership_no ILIKE ${pattern}
        OR a.residential_area ILIKE ${pattern}
      )
    ORDER BY a.surname, a.first_name
  `) as AlumniRow[];
}

export async function getAlumni(alumniId: number) {
  await ready();
  const sql = getSql();
  const [row] = await sql<AlumniRow[]>`
    SELECT * FROM alumni WHERE alumni_id = ${alumniId}
  `;
  return row as AlumniRow | undefined;
}

export async function listMembers(status: string) {
  await ready();
  const sql = getSql();
  if (status === "All") {
    return (await sql<AlumniRow[]>`SELECT * FROM alumni ORDER BY alumni_id DESC`) as AlumniRow[];
  }
  return (await sql<AlumniRow[]>`
    SELECT * FROM alumni WHERE status = ${status} ORDER BY alumni_id DESC
  `) as AlumniRow[];
}

export async function listAccounts() {
  await ready();
  const sql = getSql();
  return (await sql<AccountRow[]>`
    SELECT u.user_id, u.username, u.role, u.is_active, a.membership_no, a.first_name, a.surname
    FROM users u
    LEFT JOIN alumni a ON a.alumni_id = u.alumni_id
    ORDER BY u.user_id
  `) as AccountRow[];
}

export async function reportRows() {
  await ready();
  const sql = getSql();
  return (await sql<ReportRow[]>`
    SELECT a.membership_no, a.first_name, a.middle_name, a.surname, a.gender, a.work,
      (SELECT COUNT(*)::int FROM children c WHERE c.alumni_id = a.alumni_id) AS child_count,
      a.wife_name,
      (SELECT string_agg(child_name, '; ' ORDER BY child_id) FROM children c WHERE c.alumni_id = a.alumni_id) AS child_names,
      a.father_name, a.mother_name, a.residential_area, a.status
    FROM alumni a
    ORDER BY surname, first_name
  `) as ReportRow[];
}
