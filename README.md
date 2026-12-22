# TripFlow

B2C tour sales platform (Customer 0: Saigontourist) — closed loop
**AI tư vấn → Giữ chỗ → Đặt cọc VietQR → Thanh toán cuối**, xây trên
[Wasp](https://wasp.sh) `0.26.x` (React + Express RPC/API + Prisma + PostgreSQL).

- Kiến trúc: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Lộ trình & Milestone 1: [docs/ROADMAP.md](docs/ROADMAP.md)
- Quy trình agent/GitOps/DevSecOps: [AGENT.MD](AGENT.MD)

## Prerequisites (local dev)

| Tool | Version | Install |
| --- | --- | --- |
| Node.js | `>= 20` (developed on 24.x) | https://nodejs.org |
| npm | bundled with Node | — |
| Wasp CLI | `0.26.x` | `npm i -g @wasp.sh/wasp-cli@0.26` |
| Docker | current stable | https://docs.docker.com/get-docker (for local PostgreSQL via `wasp db start`) |
| PostgreSQL | `>= 15` | Docker container or managed instance |

## Local setup

```bash
# 1. Environment contract (placeholders only — never commit real secrets)
cp .env.example .env.server

# 2. Install app dependencies (generates Wasp SDK + Prisma client)
wasp install

# 3. Start a local PostgreSQL (Docker) and apply migrations
wasp db start
wasp db migrate-dev

# 4. Verify the project compiles, then run it
wasp compile
wasp start        # client http://localhost:3000 · server http://localhost:3001
```

Alternative database: point `DATABASE_URL` in `.env.server` at any reachable
PostgreSQL `>= 15` instance and skip `wasp db start`.

## Verification commands

```bash
wasp compile      # Wasp spec + type-check of user code
npm run lint      # ESLint
npm test          # unit tests (Vitest)
npx prisma validate --schema schema.prisma   # schema sanity (needs DATABASE_URL set)
```

## Notes

- **Bootstrap choice (#10):** the app is scaffolded from the Wasp `0.26` basic
  template (same React/Shadcn-ready/Prisma/Express stack as Open SaaS) instead
  of vendoring the full `wasp-lang/open-saas` template, so there are **no unused
  Stripe/demo payment routes** to disable (AC-3) and no unauthenticated starter
  webhook surface. Domain features are added story-by-story under Milestone 1.
- Secrets live only in runtime env (`AI_API_KEY`, `SEPAY_WEBHOOK_SECRET`,
  `WIDGET_SESSION_SECRET`, `VIETQR_*`, `DATABASE_URL`, SMTP credentials).
  `.env.example` contains placeholders only.
- Rollback for any story PR: `git revert` the merge commit (see AGENT.MD §6).
