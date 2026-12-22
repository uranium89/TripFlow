// Integration verification for #18 against a real PostgreSQL (needs
// DATABASE_URL with migrations applied, incl. policy_fts).
// Run: DATABASE_URL=... node --experimental-strip-types scripts/verify-policy-retriever.ts
import { PrismaClient } from "@prisma/client";
import {
  createPgPolicyRetriever,
  type RawSqlExecutor,
} from "../src/knowledge/retriever.ts";

const prisma = new PrismaClient();
const executor: RawSqlExecutor = {
  $queryRaw: ((strings: TemplateStringsArray, ...values: unknown[]) =>
    (prisma.$queryRaw as (
      s: TemplateStringsArray,
      ...v: unknown[]
    ) => Promise<unknown>)(strings, ...values)) as RawSqlExecutor["$queryRaw"],
};
const retriever = createPgPolicyRetriever(executor);

function assert(cond: boolean, label: string) {
  console.log(`${cond ? "PASS" : "FAIL"} ${label}`);
  if (!cond) process.exitCode = 1;
}

const createdIds: string[] = [];
try {
  const active = await prisma.policyDocument.create({
    data: {
      title: "Chính sách hủy tour (kiểm chứng)",
      category: "CANCELLATION",
      content:
        "Hủy tour trước 15 ngày được hoàn 100% tiền đặt cọc. Hủy trong vòng 7 ngày bị phạt 100% tiền cọc.",
      version: 7,
      isActive: true,
    },
  });
  createdIds.push(active.id);
  const inactive = await prisma.policyDocument.create({
    data: {
      title: "Chính sách hủy tour cũ đã ngừng",
      category: "CANCELLATION",
      content: "huy tour tai lieu noi bo khong ap dung",
      version: 1,
      isActive: false,
    },
  });
  createdIds.push(inactive.id);

  const withDiacritics = await retriever.search("hủy tour");
  assert(
    withDiacritics.some((h) => h.id === active.id && h.version === 7),
    "AC-1 query WITH diacritics returns active doc with title+version",
  );

  const withoutDiacritics = await retriever.search("huy tour");
  assert(
    withoutDiacritics.some((h) => h.id === active.id),
    "AC-1 query WITHOUT diacritics matches via unaccent",
  );

  assert(
    ![...withDiacritics, ...withoutDiacritics].some((h) => h.id === inactive.id),
    "AC-2 inactive document excluded from all results",
  );

  const injection = await retriever.search("'; DROP TABLE \"PolicyDocument\"; --");
  assert(
    injection.every((h) => h.id === active.id || h.id === inactive.id) &&
      injection.length >= 0,
    "injection payload treated as data (no error, table intact)",
  );
  const count = await prisma.policyDocument.count();
  assert(count >= 2, `PolicyDocument table intact (count=${count})`);
} finally {
  await prisma.policyDocument.deleteMany({ where: { id: { in: createdIds } } });
  await prisma.$disconnect();
}
