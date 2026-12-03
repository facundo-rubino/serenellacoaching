import { parseCsv, templateCsv } from "../model/import-clients";

export type Rows = (string | number | boolean | null)[][];

/** Reads an Excel (.xlsx) or .csv file in the browser; the server parses it again. */
export async function readRows(file: File): Promise<Rows> {
  if (/\.csv$/i.test(file.name)) return parseCsv(await file.text());
  const { readSheet } = await import("read-excel-file/browser");
  const data = await readSheet(file);
  return data.map((row) =>
    row.map((cell) => {
      if (cell instanceof Date) return cell.toISOString().slice(0, 10);
      return cell as string | number | boolean | null;
    }),
  );
}

export function downloadTemplate() {
  const url = URL.createObjectURL(new Blob([templateCsv()], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), {
    href: url,
    download: "plantilla-clientes.csv",
  });
  link.click();
  URL.revokeObjectURL(url);
}

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
