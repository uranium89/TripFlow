import { describe, expect, it } from "vitest";
import { vi } from "../i18n/vi";
import {
  capacityError,
  departureInputSchema,
  firstErrorMessage,
  tourInputSchema,
} from "./validation";

const validTour = {
  code: "SGN-DALAT-3D",
  title: "Đà Lạt 3 ngày 2 đêm",
  slug: "da-lat-3-ngay",
  category: "DOMESTIC" as const,
  durationDays: 3,
  depositPercent: 30,
  holdTtlHours: 24,
  reminderDays: [14, 7, 3, 1],
};

describe("catalog validation (#16)", () => {
  it("accepts a valid tour with rules", () => {
    expect(tourInputSchema.safeParse(validTour).success).toBe(true);
  });

  it("AC-3: depositPercent > 100 rejected with Vietnamese message", () => {
    const result = tourInputSchema.safeParse({
      ...validTour,
      depositPercent: 150,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(firstErrorMessage(result.error)).toBe(
        vi.catalogErrors.depositPercent,
      );
    }
  });

  it("AC-3: negative VND price rejected", () => {
    const result = departureInputSchema.safeParse({
      departureDate: "2027-01-10",
      returnDate: "2027-01-12",
      adultPriceVnd: -1000,
      childPriceVnd: 0,
      capacity: 20,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((i) => i.message)).toContain(
        vi.catalogErrors.negativePrice,
      );
    }
  });

  it("AC-3: capacity below held+booked rejected; equal is allowed", () => {
    expect(capacityError(5, 3, 3)).toBe(vi.catalogErrors.capacityBelowBooked);
    expect(capacityError(6, 3, 3)).toBeNull();
  });

  it("return date before departure rejected", () => {
    const result = departureInputSchema.safeParse({
      departureDate: "2027-01-12",
      returnDate: "2027-01-10",
      adultPriceVnd: 1000,
      childPriceVnd: 500,
      capacity: 20,
    });
    expect(result.success).toBe(false);
  });
});
