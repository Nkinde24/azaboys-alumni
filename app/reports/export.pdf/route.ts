import PDFDocument from "pdfkit";
import { denyUnlessAdmin } from "@/lib/auth";
import { reportRows } from "@/lib/data";

export const runtime = "nodejs";

const HEADERS = ["Member No.", "First Name", "Middle", "Surname", "Gender", "Work", "Children", "Wife", "Father", "Mother", "Residential Area", "Status"];
const WIDTHS = [68, 62, 54, 62, 42, 70, 46, 58, 58, 58, 90, 48];

export async function GET(request: Request) {
  const denied = await denyUnlessAdmin(request);
  if (denied) return denied;
  const rows = await reportRows();

  const doc = new PDFDocument({ size: "A4", layout: "landscape", margins: { top: 28, bottom: 28, left: 18, right: 18 } });
  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));
  const done = new Promise<Buffer>((resolve) => doc.on("end", () => resolve(Buffer.concat(chunks))));

  doc.font("Helvetica-Bold").fontSize(16).fillColor("#183153").text("Azaboys Alumni 1998–2001 Register");
  doc.moveDown(0.2);
  doc.font("Helvetica").fontSize(9).fillColor("#5d6b80").text(`Generated: ${new Date().toLocaleString("en-GB")}`);
  doc.moveDown(0.8);

  const drawHeader = () => {
    let x = doc.page.margins.left;
    const y = doc.y;
    HEADERS.forEach((header, index) => {
      doc.rect(x, y, WIDTHS[index], 18).fill("#183153");
      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(7).text(header, x + 3, y + 5, { width: WIDTHS[index] - 6, height: 12 });
      x += WIDTHS[index];
    });
    doc.y = y + 18;
  };

  drawHeader();
  rows.forEach((row, index) => {
    const values = [
      row.membership_no || "",
      row.first_name || "",
      row.middle_name || "",
      row.surname || "",
      row.gender || "",
      row.work || "",
      String(row.child_count),
      row.wife_name || "",
      row.father_name || "",
      row.mother_name || "",
      row.residential_area || "",
      row.status || "",
    ];
    if (doc.y > doc.page.height - doc.page.margins.bottom - 20) {
      doc.addPage();
      drawHeader();
    }
    let x = doc.page.margins.left;
    const y = doc.y;
    const fill = index % 2 === 0 ? "#ffffff" : "#EEF3F8";
    values.forEach((value, column) => {
      doc.rect(x, y, WIDTHS[column], 16).fill(fill).strokeColor("#c5ced8").lineWidth(0.3).stroke();
      doc.fillColor("#172033").font("Helvetica").fontSize(7).text(value, x + 3, y + 4, { width: WIDTHS[column] - 6, height: 10, ellipsis: true });
      x += WIDTHS[column];
    });
    doc.y = y + 16;
  });

  doc.end();
  const pdf = await done;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="azaboys_alumni_register.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
