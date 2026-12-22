import { describe, expect, it } from "vitest";
import {
  detectFormat,
  neutralizeFormula,
  parseCatalog,
  parseCsv,
  planImport,
  validateImportRows,
} from "./import";

const header =
  "code,title,slug,category,durationDays,depositPercent,holdTtlHours,reminderDays,departureDate,returnDate,adultPriceVnd,childPriceVnd,capacity";

describe("catalog import (#17)", () => {
  it("AC-1: dry-run returns row-level errors and zero valid rows for invalid data", () => {
    const csv = [
      header,
      "BAD-CODE!,,bad slug,DOMESTIC,0,150,24,[14,7,3,1],2027-01-10,2027-01-12,-5,0,20",
    ].join("\n");
    const { valid, errors } = validateImportRows(parseCatalog(csv, "csv"));
    expect(valid).toHaveLength(0);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].row).toBe(2);
  });

  it("parses valid CSV incl. quoted commas and imports plan keys", () => {
    const csv = [
      header,
      'SGN-DALAT,"Đà Lạt, thành phố ngàn hoa",da-lat,DOMESTIC,3,30,24,"[14, 7, 3, 1]",2027-02-01,2027-02-03,5990000,3990000,30',
    ].join("\n");
    const { valid, errors } = validateImportRows(parseCsv(csv));
    expect(errors).toEqual([]);
    expect(valid[0].tour.title).toContain("Đà Lạt,");
    const plan = planImport(valid);
    expect(plan.tours.has("SGN-DALAT")).toBe(true);
    expect(plan.departures.size).toBe(1);
  });

  it("AC-2: importing the same rows twice plans identical upsert keys (no duplicates)", () => {
    const rows = parseCatalog(
      JSON.stringify([
        {
          code: "SGN-PQ",
          title: "Phú Quốc",
          slug: "phu-quoc",
          category: "DOMESTIC",
          durationDays: 4,
          depositPercent: 30,
          holdTtlHours: 24,
          reminderDays: [14, 7, 3, 1],
          departureDate: "2027-03-01",
          returnDate: "2027-03-04",
          adultPriceVnd: 8990000,
          childPriceVnd: 5990000,
          capacity: 40,
        },
      ]),
      "json",
    );
    const first = validateImportRows(rows);
    const second = validateImportRows(rows);
    expect(first.errors).toEqual([]);
    const plan1 = planImport(first.valid);
    const plan2 = planImport(second.valid);
    expect([...plan1.tours.keys()]).toEqual([...plan2.tours.keys()]);
    expect([...plan1.departures.keys()]).toEqual([...plan2.departures.keys()]);
  });

  it("AC-4: oversized content and malformed JSON are rejected with typed errors", () => {
    expect(() =>
      detectFormat("catalog.xlsx"),
    ).toThrowError(/Only .csv or .json/);
    expect(() => parseCatalog("{not json", "json")).toThrowError(/Malformed JSON/);
    expect(() =>
      parseCatalog("x".repeat(5 * 1024 * 1024 + 1), "csv"),
    ).toThrowError(/exceeds/);
  });

  it("neutralizes spreadsheet formula injection in echoed cells", () => {
    expect(neutralizeFormula("=cmd|'/C calc'!A0")).toBe("'=cmd|'/C calc'!A0");
    expect(neutralizeFormula("  +2+2")).toBe("'  +2+2");
    expect(neutralizeFormula("Đà Lạt")).toBe("Đà Lạt");
  });
});
