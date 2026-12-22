## Linked Tracking
- Closes #<story-id>
- Refs #<epic-id>
- Milestone: <milestone-title>

## Summary of Changes
- Map changes directly to `AC-1..N`:
  - `AC-1`: ...
  - `AC-2`: ...

## Verification Evidence
<!-- Paste exact commands run and pass/fail summary (never claim checks passed without running them). -->
- [ ] Tests / lint / build:
- [ ] Security checks (secret scan, SAST, SCA, IaC/container scan as applicable):

## Security & DevSecOps Check
- [ ] No secrets, credentials, tokens, or populated `.env` files committed.
- [ ] No PII/CCCD/passport data logged or exposed.
- [ ] Least-privilege RBAC/token scopes preserved; no security gates bypassed or weakened.
- [ ] Security impact / risk note: None | `<describe>`

## GitOps Impact & Rollback
- **Config / Manifests / Migrations:** None | `<paths>`
- **Target Environment(s):** None | `dev` | `staging` | `prod`
- **Rollback Plan:** `git revert <merge-commit>` | `<additional migration note>`

## Post-Merge Checklist
- [ ] Source branch deleted on remote & local (`--delete-branch` / `git branch -d`).
- [ ] Parent Epic checklist updated.
- [ ] GitOps reconciliation verified (if infra/deploy files changed).
