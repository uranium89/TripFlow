# TripFlow — Deployment (Fly.io + Managed PostgreSQL)

> Declarative deploy config lives in Git: `Dockerfile`, `.dockerignore`, `fly.toml`.
> Git is the single source of truth (AGENT.MD §6) — never hand-edit a live machine;
> change Git, merge the PR, then deploy from `main`.

## Topology

- **App:** one Fly Machine (`sin` region) built from the pinned multi-stage
  `Dockerfile` (Wasp `0.26.2` build → bundled Express server, **non-root** `node` user).
- **Database:** Fly Postgres (managed PostgreSQL ≥ 15). The server entrypoint runs
  `prisma migrate deploy` on boot (`npm run start-production` in the generated bundle),
  so schema always matches the merged `schema.prisma`.
- **Health:** Fly checks `GET /health` (15s interval); HTTPS is forced (`force_https`).

## Provision (one-time)

```bash
fly apps create tripflow
fly postgres create --name tripflow-db --region sin
fly postgres attach tripflow-db --app tripflow   # sets DATABASE_URL secret
```

## Secrets (runtime only — never in Git)

```bash
fly secrets set \
  AI_BASE_URL="https://opencode.ai/inference/openai/v1" \
  AI_API_KEY="…" \
  AI_MODEL="…" \
  SEPAY_WEBHOOK_SECRET="…" \
  WIDGET_SESSION_SECRET="…" \
  WIDGET_ALLOWED_ORIGINS="https://…your storefront…" \
  VIETQR_BANK_BIN="…" VIETQR_ACCOUNT_NO="…" VIETQR_ACCOUNT_NAME="…" \
  SMTP_HOST="…" SMTP_PORT="587" SMTP_USER="…" SMTP_PASSWORD="…" \
  EMAIL_FROM_ADDRESS="…" EMAIL_FROM_NAME="TripFlow" \
  --app tripflow
# DATABASE_URL is injected by `fly postgres attach` above.
```

## Deploy

```bash
git checkout main && git pull
fly deploy --app tripflow        # builds ./Dockerfile, rolling release
fly status --app tripflow        # machines healthy, /health green
fly logs --app tripflow          # follow boot logs (PII-masked by app logging)
```

## Rollback

Preferred (GitOps): revert the faulty merge on `main`, then redeploy.

```bash
git revert <merge-commit>        # opens the revert as its own commit/PR per AGENT.MD
git push origin main             # via PR — never force-push
fly deploy --app tripflow
```

Emergency (image-level, still declarative): `fly releases` → `fly deploy --image <previous-image>`
from the last known-good release, then fix forward on `main`.

## Notes

- Bump the pinned base image (`node:24.22.1-alpine3.23`) and Wasp CLI (`@0.26.2` in
  `Dockerfile`) deliberately in a PR; never use `:latest`.
- `.dockerignore` excludes `.env*` (except `.env.example`), `node_modules`, `.wasp`, `.git`.
- First ADMIN bootstrap: register the first user via `/signup`, then set
  `role = 'ADMIN'` in the database (Prisma Studio / SQL) — new users default to
  least-privilege `SALES_AGENT` by design (#13).
