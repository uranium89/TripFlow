# TripFlow — System Architecture

> **Status:** Approved baseline for Milestone 1 (`v0.1 Pilot Core (Saigontourist B2C)`)  
> **Governance:** Follow [AGENT.MD](../AGENT.MD) (Issue-first, GitOps, DevSecOps shift-left, delete branch after PR merge).  
> **Roadmap & Issues:** See [ROADMAP.md](./ROADMAP.md).

## 1. Product Context & Decisions

| Area | Decision |
| --- | --- |
| **MVP Wedge** | Closed-loop **Sales → Deposit → Final Payment** (driving both conversion and cash flow) |
| **Customer 0** | **Lữ hành Saigontourist** (`saigontourist.net`) — **B2C retail tours** (domestic & outbound) first |
| **Tenancy** | **Single-tenant** in M1 with clean domain boundaries for M2+ multi-tenant expansion |
| **Integration Mode** | Standalone pilot: Admin CRUD + CSV/JSON import + realistic sample seed data (no scraping, no core ERP dependency) |
| **Application Stack** | `wasp-lang/open-saas` (Wasp `0.26.x`, React + Shadcn UI + Tailwind CSS, Node.js/Express RPC, Prisma, PostgreSQL, Wasp cron jobs) |
| **UI Language** | Vietnamese-first (`src/i18n/vi.ts`), structured for future English (`en`) expansion |
| **Channels** | Shared `OmnichannelAdapter` contract — **M1 live:** Sales Copilot Dashboard + Web Chat Widget + Email; **M2:** Zalo OA + Messenger/IG |
| **Payments & Cash Flow** | **M1:** NAPAS VietQR + HMAC/idempotent webhook adapter (default **SePay**) + manual `SALES_MANAGER` confirm fallback; **M2:** VNPay/MoMo/Stripe |
| **Booking Rules** | Configurable per tour; defaults: **30% deposit**, **24h seat-hold TTL**, reminders at **T-14 / T-7 / T-3 / T-1** |
| **AI Gateway** | OpenAI-compatible gateway configured via `AI_BASE_URL` (default `https://opencode.ai/inference/openai/v1`), `AI_API_KEY`, `AI_MODEL` |
| **Grounding** | Strict tool-calling to PostgreSQL for prices/dates/seats + PG FTS (`unaccent` / `pg_trgm`) behind `PolicyRetriever` (ready for `pgvector`) |
| **AI Autonomy (HITL)** | Tiered Autonomy: autonomous at listed DB prices; 1-click human approval for discounts, cancels, modifications, complaints, low confidence |
| **RBAC** | `ADMIN`, `SALES_MANAGER`, `SALES_AGENT` + anonymous visitor via HMAC-signed short-lived Web Widget session token |
| **Privacy (NĐ 13/2023)** | Data minimization: M1 collects **only Name + Phone/Email** in chat — **no CCCD/passport**; PII redacted in logs; immutable `AuditLog` |
| **KPIs** | Lead→Deposit conversion, Time-to-first-response, Collected vs Expected cash (7/30/60d), Overdue recovery rate, HITL escalation rate |
| **Hosting & GitOps** | Fly.io + Managed PostgreSQL (`fly.toml`, hardened non-root `Dockerfile`), GitHub Actions DevSecOps CI, PR-only merges to `main` |

## 2. High-Level Architecture

```mermaid
flowchart LR
  subgraph Channels["Channels"]
    W["Web Chat Widget\n(Signed Session)"]
    E["Email\n(SMTP / Resend)"]
    Z["Zalo OA & Meta\n(M2 Adapters)"]
  end

  subgraph App["TripFlow — Open SaaS (Wasp 0.26.x / Fly.io)"]
    API["Express API / RPC\n& RBAC Guard"]
    OMNI["OmnichannelAdapter\n& Rate Limiter"]
    AGENT["AI Sales Agent\n(Tiered Autonomy)"]
    TOOL["Strict DB Tools\n(Search/Quote/Hold)"]
    RET["PolicyRetriever\n(PG FTS + unaccent)"]
    PAY["PaymentProvider\n& VietQR Generator"]
    HOOK["Webhook Reconciler\n(HMAC + Idempotency)"]
    CRON["Wasp Cron Jobs\n(TTL Release + T-Days)"]
    UI["Sales Copilot & KPI\nDashboard (React/Shadcn)"]
  end

  subgraph External["External Services"]
    AI["OpenCode Inference\n/inference/openai/v1"]
    SEPAY["SePay Webhook\n(Bank/VietQR)"]
    DB["Managed PostgreSQL\n(Prisma ORM)"]
  end

  W --> OMNI
  E <--> OMNI
  Z -. M2 .-> OMNI
  OMNI --> AGENT
  AGENT <--> AI
  AGENT --> TOOL --> DB
  AGENT --> RET --> DB
  AGENT --> PAY
  AGENT -- "Discount / Cancel / Low-conf" --> UI
  UI --> API --> DB
  SEPAY --> HOOK --> DB
  CRON --> DB
  CRON --> OMNI
```

## 3. Core Sales → Deposit → Final Payment Flow

```mermaid
sequenceDiagram
  autonumber
  actor C as B2C Customer
  participant W as Web Widget
  participant A as AI Agent (OpenCode)
  participant DB as PostgreSQL (Prisma)
  participant P as VietQR / SePay
  actor S as Sales (HITL)

  C->>W: Ask about tour, dates, headcount
  W->>A: Message (signed session token + rate-limit)
  A->>DB: Tool call searchTours / getDepartureDetail
  DB-->>A: Listed price, departure dates, available seats
  A-->>C: Grounded reply (plus policy citations when asked)
  C->>W: Confirm booking (Name + Phone/Email + consent)
  alt Discount / Cancel / Modify / Complaint / Low confidence
    A->>DB: Create ApprovalRequest (PENDING) + AuditLog
    A-->>S: Route to HITL queue (1-click decision)
    S-->>C: Approved response via OmnichannelAdapter
  else Listed DB price
    A->>DB: Atomic seat hold (30% deposit, 24h TTL)
    A->>P: Generate VietQR (TF-<code>-DEP)
    A-->>C: Hold summary + VietQR + Email confirmation
    P->>DB: Bank webhook (HMAC OK, idempotent) -> PAID
    Note over DB: Cron T-14/T-7/T-3/T-1 sends balance reminders\nCron TTL releases expired unpaid holds
  end
```

## 4. Core Domain Schema (Prisma Draft)

| Entity | Purpose & Key Constraints |
| --- | --- |
| `User` | Open SaaS user extended with `role: ADMIN \| SALES_MANAGER \| SALES_AGENT`, `isActive` |
| `Tour` | `code`, `title`, `slug`, `category` (`DOMESTIC \| OUTBOUND`), `durationDays`, `depositPercent` (`30`), `holdTtlHours` (`24`), `reminderDaysJson` (`[14,7,3,1]`), `status` |
| `TourDeparture` | `tourId`, `departureDate`, `returnDate`, `adultPriceVnd`, `childPriceVnd`, `capacity`, `seatsHeld`, `seatsBooked`, `status` |
| `PolicyDocument` | `title`, `category`, `content`, `version`, `isActive`, FTS index (`unaccent` + `pg_trgm`) |
| `Lead` | `name`, `phone`, `email`, `sourceChannel`, `assignedAgentId`, `consentAt`, `consentVersion` (**no CCCD/passport in M1**) |
| `Conversation` / `Message` | `leadId`, `channel`, `externalSessionId`, `mode` (`AI_ACTIVE \| HITL_PENDING \| HUMAN_TAKEOVER`), `tokenUsage`, `toolCallsJson`, `confidence` |
| `Booking` | `code` (unique), `leadId`, `departureId`, `adults`, `children`, `quotedTotalVnd`, `discountVnd`, `status` (`HELD \| DEPOSIT_PAID \| FULLY_PAID \| EXPIRED \| CANCELLED`), `holdExpiresAt`, `priceSnapshotJson` |
| `PaymentInstallment` | `bookingId`, `type` (`DEPOSIT \| BALANCE`), `amountVnd`, `dueAt`, `referenceCode` (unique), `status` (`PENDING \| PAID \| OVERDUE \| CANCELLED`), `qrPayload`, `paidAt` |
| `PaymentEvent` | `provider` (`SEPAY \| MANUAL \| ...`), `externalEventId` (unique), `signatureValid`, `rawPayloadMasked`, `installmentId`, `processedAt` |
| `ReminderLog` | `installmentId`, `offsetDays`, `channel`, `status`, `sentAt` (unique `(installmentId, offsetDays)`) |
| `ApprovalRequest` | `bookingId`/`conversationId`, `reason` (`DISCOUNT \| CANCEL \| MODIFY \| COMPLAINT \| LOW_CONFIDENCE`), `requestedPayloadJson`, `status`, `decidedById`, `decidedAt`, `note` |
| `AuditLog` | Append-only: `actorId`, `actorRole`, `action`, `entityType`, `entityId`, `beforeMasked`, `afterMasked`, `ipHash`, `createdAt` |

## 5. DevSecOps & Guardrails Baseline

1. **Secrets Hygiene:** `AI_API_KEY`, `SEPAY_WEBHOOK_SECRET`, `WIDGET_SESSION_SECRET`, `DATABASE_URL`, and `VIETQR_*` live only in runtime secrets / local `.env` (never Git). `.env.example` contains placeholders only.
2. **AI Safety:** Strict allowlisted Zod-validated tools; no tool can modify prices, apply discounts, or confirm payments; per-session rate limit and daily token budget.
3. **Webhook & Ledger Safety:** Constant-time signature/token verification (`401` on invalid), unique `externalEventId` idempotency, atomic Prisma `$transaction` updates, short/over/unmatched transfers flagged for `SALES_MANAGER` review.
4. **Widget & PII Safety:** Short-lived HMAC-signed session token, CORS allowlist, explicit NĐ 13/2023 consent gating before contact submission, XSS-safe rendering, PII redaction in logs.
5. **CI Gates:** Least-privilege `GITHUB_TOKEN`, secret scan (Gitleaks), SAST, SCA (`npm audit --audit-level=high`), Prisma validate, lint, typecheck, tests, hardened non-root Docker build. Never bypass security checks to turn CI green.
