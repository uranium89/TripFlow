import { z } from "zod";
import { vi } from "../i18n/vi";

// Server-side validation for catalog mutations (#16). All user-facing errors
// are Vietnamese strings from src/i18n/vi.ts (AC-3).

const reminderDays = z
  .array(z.number().int().min(0).max(60))
  .refine((days) => new Set(days).size === days.length, {
    message: vi.catalogErrors.reminderDays,
  });

export const tourInputSchema = z.object({
  code: z
    .string()
    .regex(/^[A-Z0-9][A-Z0-9-]{1,30}$/, vi.catalogErrors.tourCode),
  title: z.string().trim().min(1, vi.catalogErrors.tourTitle).max(200),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, vi.catalogErrors.slug)
    .max(120),
  category: z.enum(["DOMESTIC", "OUTBOUND"]),
  summary: z.string().max(500).optional(),
  durationDays: z.number().int().min(1, vi.catalogErrors.durationDays),
  depositPercent: z
    .number()
    .int()
    .min(1, vi.catalogErrors.depositPercent)
    .max(100, vi.catalogErrors.depositPercent),
  holdTtlHours: z
    .number()
    .int()
    .min(1, vi.catalogErrors.holdTtlHours)
    .max(720, vi.catalogErrors.holdTtlHours),
  reminderDays: reminderDays.default([14, 7, 3, 1]),
});

export type TourInput = z.infer<typeof tourInputSchema>;
/** Raw client payload shape (reminderDays optional — server applies default). */
export type TourInputRaw = z.input<typeof tourInputSchema>;

export const departureInputSchema = z
  .object({
    departureDate: z.coerce.date(),
    returnDate: z.coerce.date(),
    adultPriceVnd: z
      .number()
      .int(vi.catalogErrors.priceNotInteger)
      .min(0, vi.catalogErrors.negativePrice),
    childPriceVnd: z
      .number()
      .int(vi.catalogErrors.priceNotInteger)
      .min(0, vi.catalogErrors.negativePrice),
    capacity: z.number().int().min(0, vi.catalogErrors.capacity),
  })
  .refine((d) => d.returnDate >= d.departureDate, {
    message: vi.catalogErrors.returnBeforeDeparture,
    path: ["returnDate"],
  });

export type DepartureInput = z.infer<typeof departureInputSchema>;
/** Raw client payload shape (JSON-compatible; dates arrive as ISO strings). */
export type DepartureInputRaw = {
  departureDate: string;
  returnDate: string;
  adultPriceVnd: number;
  childPriceVnd: number;
  capacity: number;
};

/**
 * Capacity invariant (#16 AC-3): never reduce capacity below seats already
 * held + booked. Returns a Vietnamese error message, or null when valid.
 */
export function capacityError(
  capacity: number,
  seatsHeld: number,
  seatsBooked: number,
): string | null {
  return capacity < seatsHeld + seatsBooked
    ? vi.catalogErrors.capacityBelowBooked
    : null;
}

/** First validation message (vi) for a failed parse, or the generic fallback. */
export function firstErrorMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? vi.catalogErrors.invalidInput;
}
