import ExcelJS from "exceljs";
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

export async function GET(request: Request) {
  const denied = await denyUnlessAdmin(request);
  if (denied) return denied;

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Alumni Register");
  sheet.addRow(HEADERS);
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF183153" } };
  header.alignment = { horizontal: "center" };

  for (const row of await reportRows()) {
    sheet.addRow([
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
    ]);
  }
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: HEADERS.length } };
  sheet.columns.forEach((column) => {
    let width = 13;
    column.eachCell?.({ includeEmpty: true }, (cell) => {
      width = Math.min(32, Math.max(width, String(cell.value ?? "").length + 2));
    });
    column.width = width;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="azaboys_alumni_register.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
