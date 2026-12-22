# TripFlow — Delivery Roadmap

> Source of truth for live status is GitHub Milestones and Issues on `uranium89/TripFlow`.  
> Every implementation PR must reference a User Story (`Closes #<id>`) and its parent Epic (`Refs #<id>`).

## Milestone 1 — `v0.1 Pilot Core (Saigontourist B2C)` (Milestone #1)

**Goal:** Run a closed-loop B2C Sales → Deposit → Final Payment pilot on Open SaaS (Wasp `0.26.x` + PostgreSQL) deployed declaratively on Fly.io.

### Epic #1 — Repository Governance, DevSecOps CI & Open SaaS Foundation
- **#10** `S1.1` — Bootstrap Open SaaS (Wasp `0.26.x` + PostgreSQL) & local dev contract
- **#11** `S1.2` — Add GitHub Issue/PR templates, labels & docs baseline
- **#12** `S1.3` — Configure GitHub Actions DevSecOps CI pipeline
- **#13** `S1.4` — Implement 3-role RBAC, Vietnamese i18n scaffold & append-only AuditLog
- **#14** `S1.5` — Add Fly.io declarative deploy config & hardened Dockerfile

### Epic #2 — Tour Catalog, Departures & Policy Knowledge Base
- **#15** `S2.1` — Define Prisma schema for Tours, Departures, Bookings, Ledger & Policies
- **#16** `S2.2` — Build Admin CRUD for Tours, Departures & deposit/reminder rules
- **#17** `S2.3` — Implement validated CSV/JSON catalog import & sample Saigontourist seed data
- **#18** `S2.4` — Implement Vietnamese Policy & FAQ Retriever (PG FTS + `unaccent` + `pg_trgm`)

### Epic #3 — AI Sales Agent, Guardrails & Omnichannel Adapter (Web + Email)
- **#19** `S3.1` — Build OpenAI-compatible AI Gateway (OpenCode) with rate limits & token budget
- **#20** `S3.2` — Implement strict catalog & booking tool-calling layer
- **#21** `S3.3` — Define `OmnichannelAdapter` interface & Email outbound adapter
- **#22** `S3.4` — Build embeddable Web Chat Widget with signed session token & consent
- **#23** `S3.5` — Implement Tiered Autonomy router & HITL escalation rules

### Epic #4 — Deposit, Seat-Hold & Cash Flow Engine (VietQR)
- **#24** `S4.1` — Implement atomic seat-hold creation & 24h TTL auto-release cron
- **#25** `S4.2` — Implement NAPAS VietQR generator & `PaymentProvider` adapter
- **#26** `S4.3` — Build SePay-compatible webhook reconciler (HMAC + idempotency)
- **#27** `S4.4` — Build automated T-14/T-7/T-3/T-1 final-payment reminder cron

### Epic #5 — Sales Copilot, HITL Approvals & Cash Flow KPI Dashboard
- **#28** `S5.1` — Build Sales Inbox & 1-click HITL approval queue
- **#29** `S5.2` — Build manual payment confirmation fallback & AuditLog viewer
- **#30** `S5.3` — Build Sales & Cash Flow KPI Dashboard

---

## Milestone 2 — `v0.2 Omnichannel & Payment Expansion` (Milestone #2)

- **Epic #6** — Zalo OA & Meta (Messenger/Instagram) Channel Adapters
- **Epic #7** — Additional Payment Rails (VNPay / MoMo / Stripe)
- **Epic #8** — Semantic RAG (`pgvector`), English i18n & Multi-Tenant Readiness
- **Epic #9** — Yield / Flash-Sale Engine & B2B/MICE Proposal Expansion
