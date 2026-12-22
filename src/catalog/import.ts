import { z } from "zod";
import { vi } from "../i18n/vi";
import {
  departureInputSchema,
  firstErrorMessage,
  tourInputSchema,
} from "./validation";

// Catalog import core (#17) — pure parsing/validation/planning, no DB access.
// Dry-run = parse + validate only (zero writes, AC-1). Commit planning keys
// tours by `code` and departures by `(code, departureDate)` so re-imports
// upsert idempotently (AC-2).

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB (AC-4)

export class ImportTooLargeError extends Error {
  readonly status = 413;
  constructor() {
    super(`Import file exceeds ${MAX_IMPORT_BYTES} bytes limit.`);
  }
}

export class ImportMalformedError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
  }
}

/** Neutralize spreadsheet formula injection on echoed/imported cells. */
export function neutralizeFormula(cell: string): string {
  const trimmed = cell.replace(/^[ \t]+/, "");
  return /^[=+\-@|%]/.test(trimmed) ? `'${cell}` : cell;
}

export type CatalogImportRow = {
  tour: z.infer<typeof tourInputSchema>;
  departure: z.infer<typeof departureInputSchema>;
};

export type ImportRowError = { row: number; field?: string; message: string };

const tourRowSchema = tourInputSchema.extend({
  // Flat CSV/JSON row: tour fields are flattened with a departure per row.
});

const departurePartSchema = z.object({
  departureDate: z.coerce.date(),
  returnDate: z.coerce.date(),
  adultPriceVnd: z.coerce.number().int().min(0),
  childPriceVnd: z.coerce.number().int().min(0),
  capacity: z.coerce.number().int().min(0),
});

function coerceReminderDays(value: unknown): unknown {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.startsWith("[")) {
      try {
        return JSON.parse(trimmed) as unknown;
      } catch {
        return value;
      }
    }
    return trimmed === ""
      ? []
      : trimmed.split(/[;|]/).map((part) => Number(part.trim()));
  }
  return value;
}

/** Validate raw flat rows; returns normalized rows + per-row vi errors. */
export function validateImportRows(rawRows: unknown[]): {
  valid: CatalogImportRow[];
  errors: ImportRowError[];
} {
  const valid: CatalogImportRow[] = [];
  const errors: ImportRowError[] = [];
  rawRows.forEach((raw, index) => {
    const rowNumber = index + 2; // header is row 1 (CSV) / first element for JSON
    if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
      errors.push({ row: rowNumber, message: vi.catalogErrors.invalidInput });
      return;
    }
    const record = { ...(raw as Record<string, unknown>) };
    record.reminderDays = coerceReminderDays(record.reminderDays);
    // CSV cells arrive as strings — coerce tour numeric fields.
    for (const key of ["durationDays", "depositPercent", "holdTtlHours"]) {
      if (typeof record[key] === "string") record[key] = Number(record[key]);
    }
    for (const key of Object.keys(record)) {
      const value = record[key];
      if (typeof value === "string") record[key] = neutralizeFormula(value);
    }
    const tourParsed = tourRowSchema.safeParse(record);
    const depParsed = departurePartSchema.safeParse(record);
    if (!tourParsed.success) {
      errors.push({
        row: rowNumber,
        field: (tourParsed.error.issues[0]?.path ?? []).join(".") || undefined,
        message: firstErrorMessage(tourParsed.error),
      });
      return;
    }
    if (!depParsed.success) {
      errors.push({
        row: rowNumber,
        field: (depParsed.error.issues[0]?.path ?? []).join(".") || undefined,
        message: firstErrorMessage(depParsed.error),
      });
      return;
    }
    const depFull = departureInputSchema.safeParse(depParsed.data);
    if (!depFull.success) {
      errors.push({
        row: rowNumber,
        field: (depFull.error.issues[0]?.path ?? []).join(".") || undefined,
        message: firstErrorMessage(depFull.error),
      });
      return;
    }
    valid.push({ tour: tourParsed.data, departure: depFull.data });
  });
  return { valid, errors };
}

/** Parse CSV text (quoted fields, CRLF, BOM) into raw row objects. */
export function parseCsv(content: string): Record<string, string>[] {
  const text = content.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (inQuotes) throw new ImportMalformedError("Unterminated quoted CSV field.");
  row.push(field);
  if (row.some((cell) => cell !== "")) rows.push(row);
  if (rows.length === 0) throw new ImportMalformedError("Empty CSV import.");
  const [headers, ...dataRows] = rows;
  return dataRows.map((cells) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header.trim()] = cells[idx] ?? "";
    });
    return record;
  });
}

/** Parse JSON import content: an array, or `{ rows: [...] }`. */
export function parseJson(content: string): unknown[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content) as unknown;
  } catch {
    throw new ImportMalformedError("Malformed JSON import.");
  }
  if (Array.isArray(parsed)) return parsed;
  if (
    parsed !== null &&
    typeof parsed === "object" &&
    Array.isArray((parsed as { rows?: unknown }).rows)
  ) {
    return (parsed as { rows: unknown[] }).rows;
  }
  throw new ImportMalformedError("JSON import must be an array of rows.");
}

export function parseCatalog(
  content: string,
  format: "csv" | "json",
): unknown[] {
  if (new TextEncoder().encode(content).length > MAX_IMPORT_BYTES) {
    throw new ImportTooLargeError();
  }
  return format === "csv" ? parseCsv(content) : parseJson(content);
}

export function detectFormat(fileName: string): "csv" | "json" {
  if (/\.json$/i.test(fileName)) return "json";
  if (/\.csv$/i.test(fileName)) return "csv";
  throw new ImportMalformedError("Only .csv or .json imports are supported.");
}

export type ImportPlan = {
  tours: Map<string, CatalogImportRow["tour"]>;
  departures: Map<string, CatalogImportRow>; // key: `${code}|${departureDateISO}`
};

/** Group valid rows into idempotent upsert plans (dedupe by natural keys). */
export function planImport(rows: CatalogImportRow[]): ImportPlan {
  const tours = new Map<string, CatalogImportRow["tour"]>();
  const departures = new Map<string, CatalogImportRow>();
  for (const row of rows) {
    tours.set(row.tour.code, row.tour);
    const key = `${row.tour.code}|${row.departure.departureDate.toISOString()}`;
    departures.set(key, row);
  }
  return { tours, departures };
}
