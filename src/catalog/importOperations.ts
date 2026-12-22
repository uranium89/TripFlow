import { HttpError, prisma } from "wasp/server";
import type { CommitImport, DryRunImport } from "wasp/server/operations";
import { recordAuditEvent } from "../audit/audit";
import { requireRole } from "../auth/guards";
import {
  ImportMalformedError,
  ImportTooLargeError,
  detectFormat,
  parseCatalog,
  planImport,
  validateImportRows,
  type ImportRowError,
} from "./import";

// Import operations (#17). ADMIN-only. Dry-run never writes (AC-1); commit
// upserts idempotently by (Tour.code, departureDate) inside one transaction
// and refuses to write anything when any row is invalid.

export type ImportArgs = { fileName: string; content: string };
export type DryRunResult = {
  validCount: number;
  errorCount: number;
  errors: ImportRowError[];
};
export type CommitResult = { tours: number; departures: number };

function parseAndValidate(args: ImportArgs) {
  try {
    const format = detectFormat(args.fileName);
    const rawRows = parseCatalog(args.content, format);
    return validateImportRows(rawRows);
  } catch (err) {
    if (err instanceof ImportTooLargeError) throw new HttpError(413, err.message);
    if (err instanceof ImportMalformedError) {
      throw new HttpError(400, err.message);
    }
    throw err;
  }
}

export const dryRunImport: DryRunImport<ImportArgs, DryRunResult> = (
  args,
  context,
) => {
  requireRole(context, ["ADMIN"]);
  const { valid, errors } = parseAndValidate(args);
  return { validCount: valid.length, errorCount: errors.length, errors };
};

export const commitImport: CommitImport<ImportArgs, CommitResult> = async (
  args,
  context,
) => {
  const actor = requireRole(context, ["ADMIN"]);
  const { valid, errors } = parseAndValidate(args);
  if (errors.length > 0) {
    throw new HttpError(
      400,
      `Import aborted: ${errors.length} invalid row(s). First: ${errors[0].message}`,
    );
  }
  const plan = planImport(valid);
  // context.entities is entity-scoped (no $transaction); use the shared
  // Prisma client for the atomic multi-upsert.
  await prisma.$transaction(async (tx) => {
    for (const tour of plan.tours.values()) {
      await tx.tour.upsert({
        where: { code: tour.code },
        create: {
          code: tour.code,
          title: tour.title,
          slug: tour.slug,
          category: tour.category,
          summary: tour.summary ?? null,
          durationDays: tour.durationDays,
          depositPercent: tour.depositPercent,
          holdTtlHours: tour.holdTtlHours,
          reminderDaysJson: tour.reminderDays,
        },
        update: {
          title: tour.title,
          slug: tour.slug,
          category: tour.category,
          summary: tour.summary ?? null,
          durationDays: tour.durationDays,
          depositPercent: tour.depositPercent,
          holdTtlHours: tour.holdTtlHours,
          reminderDaysJson: tour.reminderDays,
        },
      });
    }
    for (const row of plan.departures.values()) {
      const tour = await tx.tour.findUniqueOrThrow({
        where: { code: row.tour.code },
      });
      await tx.tourDeparture.upsert({
        where: {
          tourId_departureDate: {
            tourId: tour.id,
            departureDate: row.departure.departureDate,
          },
        },
        create: { tourId: tour.id, ...row.departure },
        update: { ...row.departure },
      });
    }
  });
  await recordAuditEvent(context.entities, {
    actorId: actor.id,
    actorRole: actor.role,
    action: "catalog.import",
    entityType: "Tour",
    after: {
      fileName: args.fileName,
      tours: plan.tours.size,
      departures: plan.departures.size,
    },
  });
  return { tours: plan.tours.size, departures: plan.departures.size };
};
