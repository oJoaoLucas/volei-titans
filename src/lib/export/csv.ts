/** CSV UTF-8 com BOM e separador `;` (padrão que o Excel em pt-BR espera). */
export function buildCsv(headers: string[], rows: (string | number)[][]): string {
  const escape = (value: string | number) => {
    const str = String(value ?? "");
    if (str.includes(";") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.map(escape).join(";"), ...rows.map((row) => row.map(escape).join(";"))];
  const BOM = "﻿";
  return BOM + lines.join("\r\n");
}
