// Export the rows a demo table currently shows. Only primitive fields are written; nested objects are skipped.
export function toCsv<T extends object>(rows: T[]) {
  const records = rows as Record<string, unknown>[];
  const keys = new Set(records.flatMap(row => Object.keys(row)));
  const columns = [...keys].filter(key => records.every(row =>
    row[key] == null || ["string", "number", "boolean"].includes(typeof row[key]),
  ));
  const escape = (value: unknown) => {
    const text = value === undefined || value === null ? "" : String(value);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [columns.map(escape).join(","), ...records.map((row) => columns.map((column) => escape(row[column])).join(","))].join("\n");
}

export function downloadCsv<T extends object>(filename: string, rows: T[]) {
  const csv = toCsv(rows);
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: filename });
  link.click();
  URL.revokeObjectURL(url);
}
