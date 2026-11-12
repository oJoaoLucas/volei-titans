import ExcelJS from "exceljs";

/**
 * Planilhas com a cara do Titans: faixa azul-marinho com o título em dourado, cabeçalho fixo com filtro,
 * linhas alternadas, valores de verdade (data é data, dinheiro é número) e linha de total com fórmula.
 * Abre certo no Excel, no Google Planilhas e no celular, e já sai pronta pra imprimir.
 */

export const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const NAVY = "FF001854";
const GOLD = "FFEEBB42";
const ZEBRA = "FFF3F5FA";
const BORDER = "FFD5D9E3";
const MUTED = "FF4A5268";

/** Cores de situação (texto, fundo): verde pago/presente, vermelho atrasado/falta, âmbar pendente/justificada. */
export const TONE = {
  ok: { font: "FF1B7F3B", fill: "FFE3F4E8" },
  bad: { font: "FFB42318", fill: "FFFDECEC" },
  warn: { font: "FF8A5A00", fill: "FFFFF4D6" },
  info: { font: "FF001854", fill: "FFEEF1F8" },
} as const;
export type Tone = keyof typeof TONE;

export type ColType = "text" | "money" | "date" | "int" | "decimal" | "percent" | "center";
export type Col = {
  header: string;
  type?: ColType;
  /** largura fixa; sem ela, calcula pelo conteúdo */
  width?: number;
  /** soma (dinheiro/número) ou conta as linhas preenchidas na linha de total */
  total?: "sum" | "count" | "avg";
};
export type CellValue = string | number | Date | null | undefined;

const FMT: Partial<Record<ColType, string>> = {
  money: '"R$" #,##0.00;[Red]-"R$" #,##0.00',
  date: "dd/mm/yyyy",
  int: "0",
  decimal: "#,##0.0#",
  percent: "0%",
};

/** "AAAA-MM-DD" (ou timestamp) vira data de verdade, sem deslocar o dia pelo fuso. */
export function xDate(v: string | null | undefined): Date | null {
  if (!v) return null;
  const [y, m, d] = v.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

export function newWorkbook() {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Titans Araras";
  wb.company = "Vôlei Titans Araras";
  wb.created = new Date();
  return wb;
}

export async function workbookBuffer(wb: ExcelJS.Workbook): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array((await wb.xlsx.writeBuffer()) as ArrayBuffer);
}

function generatedAt() {
  return new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const colLetter = (n: number) => {
  let s = "";
  for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s;
  return s;
};

const thin = { style: "thin" as const, color: { argb: BORDER } };
const box = { top: thin, left: thin, bottom: thin, right: thin };

/** Faixa de título (linha 1) e linha de período/geração (linha 2). Devolve a próxima linha livre. */
function banner(sheet: ExcelJS.Worksheet, cols: number, title: string, subtitle?: string) {
  const last = colLetter(Math.max(cols, 4));
  sheet.mergeCells(`A1:${last}1`);
  const t = sheet.getCell("A1");
  t.value = `TITANS ARARAS  ·  ${title.toUpperCase()}`;
  t.font = { bold: true, size: 14, color: { argb: GOLD } };
  t.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
  t.alignment = { vertical: "middle", indent: 1 };
  sheet.getRow(1).height = 30;

  sheet.mergeCells(`A2:${last}2`);
  const s = sheet.getCell("A2");
  s.value = [subtitle, `Gerado em ${generatedAt()}`].filter(Boolean).join("  ·  ");
  s.font = { italic: true, size: 10, color: { argb: MUTED } };
  s.alignment = { vertical: "middle", indent: 1 };
  sheet.getRow(2).height = 20;
  return 4; // linha 3 fica de respiro
}

export type TableOptions = {
  name: string;
  title: string;
  subtitle?: string;
  columns: Col[];
  rows: CellValue[][];
  /** texto da linha de total (sem `total` nas colunas, não tem linha de total) */
  totalLabel?: string;
  /** cor por célula (ex.: situação "Atrasado" em vermelho) */
  tone?: (col: number, value: CellValue, row: CellValue[]) => Tone | null;
  /** congela a 1ª coluna (bom para nome do atleta em tabelas largas) */
  freezeFirstCol?: boolean;
  /** texto quando não há linhas */
  empty?: string;
  /** observação em itálico embaixo da tabela */
  note?: string;
};

/** Aba com uma tabela completa: título, cabeçalho fixo com filtro, linhas alternadas, total e impressão. */
export function addTable(wb: ExcelJS.Workbook, o: TableOptions) {
  const n = o.columns.length;
  const sheet = wb.addWorksheet(o.name.slice(0, 31), {
    views: [{ state: "frozen", ySplit: 4, xSplit: o.freezeFirstCol ? 1 : 0, showGridLines: false }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: n > 6 ? "landscape" : "portrait",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
      printTitlesRow: "4:4",
    },
    headerFooter: { oddFooter: "&LTitans Araras&RPágina &P de &N" },
  });
  const headerRow = banner(sheet, n, o.title, o.subtitle);

  const head = sheet.getRow(headerRow);
  o.columns.forEach((c, i) => {
    const cell = head.getCell(i + 1);
    cell.value = c.header;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.alignment = { vertical: "middle", horizontal: c.type && c.type !== "text" ? "center" : "left", wrapText: true };
    cell.border = box;
  });
  head.height = 24;

  const first = headerRow + 1;
  o.rows.forEach((values, r) => {
    const row = sheet.getRow(first + r);
    o.columns.forEach((c, i) => {
      const cell = row.getCell(i + 1);
      const v = values[i];
      cell.value = v === undefined || v === "" ? null : v;
      const fmt = c.type ? FMT[c.type] : undefined;
      if (fmt) cell.numFmt = fmt;
      cell.border = box;
      cell.alignment = {
        vertical: "middle",
        horizontal: c.type === "center" ? "center" : c.type && c.type !== "text" ? "right" : "left",
      };
      const tone = o.tone?.(i, v, values);
      if (tone) {
        cell.font = { bold: true, color: { argb: TONE[tone].font } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: TONE[tone].fill } };
      } else if (r % 2 === 1) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ZEBRA } };
      }
    });
    row.height = 18;
  });

  const lastData = first + o.rows.length - 1;
  if (o.rows.length === 0) {
    const r = sheet.getRow(first);
    r.getCell(1).value = o.empty ?? "Nada para mostrar neste período.";
    r.getCell(1).font = { italic: true, color: { argb: MUTED } };
  } else {
    sheet.autoFilter = { from: { row: headerRow, column: 1 }, to: { row: headerRow, column: n } };
  }

  let after = Math.max(lastData, first) + 1;
  if (o.rows.length > 0 && o.columns.some((c) => c.total)) {
    const tr = sheet.getRow(lastData + 1);
    tr.getCell(1).value = o.totalLabel ?? "Total";
    o.columns.forEach((c, i) => {
      const cell = tr.getCell(i + 1);
      if (c.total && i > 0) {
        const L = colLetter(i + 1);
        const fn = c.total === "sum" ? "SUM" : c.total === "avg" ? "AVERAGE" : "COUNTA";
        // resultado já calculado: aparece certo até em visualizador que não recalcula fórmula
        const nums = o.rows.map((x) => x[i]).filter((x) => x !== null && x !== undefined && x !== "");
        const result =
          c.total === "count" ? nums.length
          : c.total === "avg" ? (nums.length ? nums.reduce((a: number, x) => a + Number(x), 0) / nums.length : 0)
          : nums.reduce((a: number, x) => a + Number(x), 0);
        cell.value = { formula: `${fn}(${L}${first}:${L}${lastData})`, result };
        cell.numFmt = c.total === "count" ? "0" : (c.type && FMT[c.type]) || "0";
      }
      cell.font = { bold: true, color: { argb: NAVY } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE4E9F5" } };
      cell.border = { top: { style: "double", color: { argb: NAVY } }, bottom: thin, left: thin, right: thin };
      cell.alignment = { vertical: "middle", horizontal: i === 0 ? "left" : "right" };
    });
    tr.height = 20;
    after = lastData + 2;
  }

  if (o.note) {
    const c = sheet.getCell(`A${after + 1}`);
    c.value = o.note;
    c.font = { italic: true, size: 9, color: { argb: MUTED } };
  }

  // largura pelo conteúdo (com limite), a não ser que a coluna tenha largura fixa
  o.columns.forEach((c, i) => {
    if (c.width) {
      sheet.getColumn(i + 1).width = c.width;
      return;
    }
    const lens = o.rows.map((r) => {
      const v = r[i];
      if (v instanceof Date) return 10;
      if (typeof v === "number") return c.type === "money" ? String(Math.round(v)).length + 8 : String(v).length + 2;
      return String(v ?? "").length;
    });
    const longest = Math.max(c.header.length, ...lens, 6);
    sheet.getColumn(i + 1).width = Math.min(Math.max(longest + 3, 10), 48);
  });
  return sheet;
}

export type SummaryItem = {
  label: string;
  value: CellValue;
  type?: ColType;
  /** linha em destaque (ex.: saldo final) */
  strong?: boolean;
  tone?: Tone;
};

/** Aba "Resumo": título e uma lista de indicadores (rótulo à esquerda, valor à direita). */
export function addSummary(wb: ExcelJS.Workbook, o: { name?: string; title: string; subtitle?: string; items: SummaryItem[]; note?: string }) {
  const sheet = wb.addWorksheet((o.name ?? "Resumo").slice(0, 31), {
    views: [{ showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  let r = banner(sheet, 4, o.title, o.subtitle);
  for (const it of o.items) {
    sheet.mergeCells(`A${r}:B${r}`);
    sheet.mergeCells(`C${r}:D${r}`);
    const l = sheet.getCell(`A${r}`);
    const v = sheet.getCell(`C${r}`);
    l.value = it.label;
    v.value = it.value ?? null;
    const fmt = it.type ? FMT[it.type] : undefined;
    if (fmt) v.numFmt = fmt;
    const fill = it.strong ? NAVY : it.tone ? TONE[it.tone].fill : r % 2 ? "FFFFFFFF" : ZEBRA;
    const color = it.strong ? GOLD : it.tone ? TONE[it.tone].font : NAVY;
    for (const c of [l, v, sheet.getCell(`B${r}`), sheet.getCell(`D${r}`)]) {
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
      c.border = box;
    }
    l.font = { bold: !!it.strong, size: it.strong ? 12 : 11, color: { argb: it.strong ? "FFFFFFFF" : "FF1F2433" } };
    v.font = { bold: true, size: it.strong ? 13 : 11, color: { argb: color } };
    l.alignment = { vertical: "middle", indent: 1 };
    v.alignment = { vertical: "middle", horizontal: "right", indent: 1 };
    sheet.getRow(r).height = it.strong ? 26 : 20;
    r++;
  }
  if (o.note) {
    sheet.mergeCells(`A${r + 1}:D${r + 1}`);
    const c = sheet.getCell(`A${r + 1}`);
    c.value = o.note;
    c.font = { italic: true, size: 9, color: { argb: MUTED } };
    c.alignment = { wrapText: true, vertical: "top" };
    sheet.getRow(r + 1).height = 30;
  }
  sheet.getColumn(1).width = 26;
  sheet.getColumn(2).width = 18;
  sheet.getColumn(3).width = 12;
  sheet.getColumn(4).width = 16;
  return sheet;
}
