import ExcelJS from "exceljs";

export type ParsedRow = {
  rowNumber: number;
  values: Record<string, string>;
};

export type ParsedSheet = {
  name: string;
  headers: string[];
  rows: ParsedRow[];
  totalRows: number;
  headerRowNumber: number;
};

function cellText(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    const obj = value as unknown as Record<string, unknown>;
    if ("result" in obj) return cellText(obj.result as ExcelJS.CellValue);
    if ("text" in obj) return String(obj.text ?? "").trim();
    if ("richText" in obj && Array.isArray(obj.richText)) {
      return (obj.richText as Array<{ text?: string }>).map((part) => part.text ?? "").join("").trim();
    }
    return "";
  }
  return String(value).trim();
}

export function parseCsvText(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function uniqueHeaders(raw: string[]): string[] {
  const counts = new Map<string, number>();
  return raw.map((value, index) => {
    const base = value.trim() || `Column ${index + 1}`;
    const count = (counts.get(base) ?? 0) + 1;
    counts.set(base, count);
    return count === 1 ? base : `${base} (${count})`;
  });
}

function matrixToSheet(name: string, matrix: string[][]): ParsedSheet {
  const searchLimit = Math.min(matrix.length, 12);
  let bestIndex = 0;
  let bestScore = -1;
  for (let i = 0; i < searchLimit; i++) {
    const nonEmpty = matrix[i]?.filter((cell) => cell.trim() !== "").length ?? 0;
    if (nonEmpty > bestScore) {
      bestScore = nonEmpty;
      bestIndex = i;
    }
  }
  const headerRow = matrix[bestIndex] ?? [];
  const headers = uniqueHeaders(headerRow.map((cell) => String(cell ?? "")));
  const width = Math.max(headers.length, ...matrix.slice(bestIndex + 1).map((r) => r.length), 0);
  for (let i = 0; i < width; i++) {
    if (!headers[i]) headers[i] = `Column ${i + 1}`;
  }
  const rows: ParsedRow[] = [];
  for (let r = bestIndex + 1; r < matrix.length; r++) {
    const raw = matrix[r] ?? [];
    if (raw.every((cell) => String(cell ?? "").trim() === "")) continue;
    const values: Record<string, string> = {};
    headers.forEach((header, c) => {
      values[header] = String(raw[c] ?? "").trim();
    });
    rows.push({ rowNumber: r + 1, values });
  }
  return { name, headers, rows, totalRows: rows.length, headerRowNumber: bestIndex + 1 };
}

export async function parseSpreadsheet(buffer: Buffer, filename: string): Promise<ParsedSheet[]> {
  const ext = filename.toLowerCase().split(".").pop() ?? "";
  if (ext === "csv" || ext === "txt") {
    const text = buffer.toString("utf8");
    const matrix = parseCsvText(text).map((row) => row.map((cell) => cell.trim()));
    const sheet = matrixToSheet("CSV", matrix);
    if (sheet.headers.length === 0) throw new Error("The CSV file is empty.");
    return [sheet];
  }
  if (ext === "xlsx" || ext === "xlsm") {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
    const sheets: ParsedSheet[] = [];
    workbook.eachSheet((worksheet) => {
      const matrix: string[][] = [];
      const columnCount = worksheet.columnCount;
      worksheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
        const values: string[] = [];
        for (let c = 1; c <= columnCount; c++) values.push(cellText(row.getCell(c).value));
        while (values.length > 0 && values[values.length - 1] === "") values.pop();
        matrix[rowNumber - 1] = values;
      });
      const sheet = matrixToSheet(worksheet.name, matrix);
      if (sheet.headers.length > 0) sheets.push(sheet);
    });
    if (sheets.length === 0) throw new Error("No readable worksheets were found in this workbook.");
    return sheets;
  }
  throw new Error("Only .xlsx and .csv guest lists are supported.");
}

export function sheetsToCsv(sheets: ParsedSheet[]): string {
  return JSON.stringify(sheets);
}

export function sheetsFromCsv(raw: string): ParsedSheet[] {
  return JSON.parse(raw) as ParsedSheet[];
}
