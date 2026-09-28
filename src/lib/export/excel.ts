import ExcelJS from "exceljs";

export type ColumnFormat = "text" | "currency" | "percent" | "date";

export async function buildExcelBuffer(params: {
  sheetName: string;
  headers: string[];
  rows: (string | number | null)[][];
  formats?: ColumnFormat[];
}): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Titans Araras";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(params.sheetName);
  sheet.addRow(params.headers);
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.alignment = { vertical: "middle" };

  for (const row of params.rows) {
    sheet.addRow(row);
  }

  params.headers.forEach((header, i) => {
    const column = sheet.getColumn(i + 1);
    column.width = Math.max(header.length + 4, 14);
    const format = params.formats?.[i];
    if (format === "currency") {
      column.numFmt = '"R$" #,##0.00';
    } else if (format === "percent") {
      column.numFmt = '0"%"';
    }
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
