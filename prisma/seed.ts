// Sample pilot seed (#17): idempotent upserts of clearly-labeled sample
// Saigontourist data (isSample=true) + Vietnamese policy documents.
// Run: `npx prisma generate && npm run db:seed` (needs DATABASE_URL set and
// migrations applied). Data file: data/sample-tours.json (non-secret, in Git).
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

type SampleData = {
  tours: Array<{
    code: string;
    title: string;
    slug: string;
    category: string;
    summary?: string;
    durationDays: number;
    depositPercent: number;
    holdTtlHours: number;
    reminderDays: number[];
    departures: Array<{
      departureDate: string;
      returnDate: string;
      adultPriceVnd: number;
      childPriceVnd: number;
      capacity: number;
    }>;
  }>;
  policies: Array<{ title: string; category: string; version: number; content: string }>;
};

export async function seedSampleData(prisma: PrismaClient): Promise<{
  tours: number;
  departures: number;
  policies: number;
}> {
  const data = JSON.parse(
    readFileSync(new URL("../data/sample-tours.json", import.meta.url), "utf8"),
  ) as SampleData;

  let departureCount = 0;
  for (const tour of data.tours) {
    const saved = await prisma.tour.upsert({
      where: { code: tour.code },
      create: {
        code: tour.code,
        title: tour.title,
        slug: tour.slug,
        category: tour.category as never,
        summary: tour.summary ?? null,
        durationDays: tour.durationDays,
        depositPercent: tour.depositPercent,
        holdTtlHours: tour.holdTtlHours,
        reminderDaysJson: tour.reminderDays,
        isSample: true,
      },
      update: {
        title: tour.title,
        slug: tour.slug,
        category: tour.category as never,
        summary: tour.summary ?? null,
        durationDays: tour.durationDays,
        depositPercent: tour.depositPercent,
        holdTtlHours: tour.holdTtlHours,
        reminderDaysJson: tour.reminderDays,
        isSample: true,
      },
    });
    for (const departure of tour.departures) {
      await prisma.tourDeparture.upsert({
        where: {
          tourId_departureDate: {
            tourId: saved.id,
            departureDate: new Date(departure.departureDate),
          },
        },
        create: {
          tourId: saved.id,
          departureDate: new Date(departure.departureDate),
          returnDate: new Date(departure.returnDate),
          adultPriceVnd: departure.adultPriceVnd,
          childPriceVnd: departure.childPriceVnd,
          capacity: departure.capacity,
        },
        update: {
          returnDate: new Date(departure.returnDate),
          adultPriceVnd: departure.adultPriceVnd,
          childPriceVnd: departure.childPriceVnd,
          capacity: departure.capacity,
        },
      });
      departureCount++;
    }
  }

  for (const policy of data.policies) {
    const existing = await prisma.policyDocument.findFirst({
      where: { title: policy.title, version: policy.version },
    });
    if (existing) {
      await prisma.policyDocument.update({
        where: { id: existing.id },
        data: { content: policy.content, category: policy.category, isActive: true },
      });
    } else {
      await prisma.policyDocument.create({
        data: { ...policy, isActive: true },
      });
    }
  }

  return { tours: data.tours.length, departures: departureCount, policies: data.policies.length };
}

const isMain =
  process.argv[1] !== undefined &&
  import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const prisma = new PrismaClient();
  seedSampleData(prisma)
    .then((result) => {
      console.log(`Seed complete: ${JSON.stringify(result)} (sample/pilot data)`);
    })
    .finally(() => prisma.$disconnect());
}
