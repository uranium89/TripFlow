# AGENT.MD — TripFlow AI Coding Agent Operating Guide

> **Non-Negotiable Rule:** Every implementation task (feature, behavior change, config, infrastructure, or refactor) MUST be traced through **Milestone → Epic → User Story (GitHub Issue) → Branch → Pull Request → Merge → GitOps Reconciliation**, applying a **shift-left DevSecOps mindset** at every stage.
> Do **not** write implementation code, edit deployment configs, or mutate environments without a linked GitHub User Story issue following the format below.

Repository: `uranium89/TripFlow`
Default Branch: `main` (protected — Pull Requests only)

---

## 1. Work Item Hierarchy & Traceability

```text
Milestone (release / phase / delivery boundary)
 └── Epic — GitHub Issue [type:epic] (capability or outcome)
      └── User Story — GitHub Issue [type:story] (smallest shippable vertical slice)
           └── Branch (<type>/<story-id>-<short-slug>)
                └── Commits (Conventional Commits referencing #<story-id>)
                     └── Pull Request (Closes #<story-id>, Refs #<epic-id>, Milestone set)
                          └── Merge to main
                               └── GitOps Reconciliation (declarative sync & verify)
```

| Level | Artifact | Rules |
| --- | --- | --- |
| **Milestone** | GitHub Milestone | Defines a concrete delivery target, scope boundary, and exit criteria. |
| **Epic** | GitHub Issue (`type:epic`) | Assigned to **1 Milestone**. Groups cohesive User Stories and tracks completion via GitHub sub-issues or a Markdown checklist (`- [ ] #<story-id>`). |
| **User Story** | GitHub Issue (`type:story`) | Assigned to **1 Milestone** and linked to **1 parent Epic**. Represents one independently implementable, testable PR. |
| **Supporting Work** | GitHub Issue (`type:bug`, `type:chore`, `type:docs`) | Uses the same Issue → Branch → PR workflow; link to an Epic when part of a capability, or to the active Milestone for maintenance. |

---

## 2. User Story Format (AI-Coding-Agent Optimized)

Every implementation issue (`type:story`) MUST use this structured format so an AI coding agent can execute without guessing.

Title format: `[STORY] <concise imperative outcome>`

```markdown
## Metadata
- **Parent Epic:** #<epic-issue-number>
- **Milestone:** <milestone-title>
- **Type:** story | bug | chore | docs
- **Priority:** p0 | p1 | p2 | p3
- **Target Scope / Paths:** `<file-or-dir-1>`, `<file-or-dir-2>` (or `TBD — define before coding`)
- **Dependencies:** None | Blocked by #<id>
- **Security Risk:** low | medium | high (high if touching auth, secrets, PII, permissions, network, or prod infra)
- **Rollback Strategy:** `git revert` PR | <specific safe rollback note>

## User Story
**As a** <specific user / system actor>
**I want** <single concrete capability or change>
**So that** <measurable outcome or value>

## Context & Current State
- Verified facts about current behavior/files/contracts.
- Links to relevant issues, PRs, ADRs, or docs.

## Goals & Non-Goals
### In Scope
- <exact behavior/artifact to deliver>

### Out of Scope (Do Not Touch)
- <explicit boundary to prevent scope creep>

## Technical Constraints & Contracts
- Interfaces, API/data schemas, invariants, env vars, error handling, compatibility rules.

## Security & DevSecOps Considerations
- **Authn / Authz & Least Privilege:** <roles, scopes, permissions, CI token scope>
- **Input Validation & Secure Defaults:** <boundary validation, failure mode (fail closed), rate/size limits>
- **Data Protection / Privacy:** <PII/sensitive fields, no secrets in code/logs/Git>
- **Supply Chain / Dependencies:** <new packages, pinned versions/SHAs, license/CVE check>

## Acceptance Criteria
- [ ] **AC-1:** Given <precondition>, when <action>, then <observable deterministic result>.
- [ ] **AC-2:** Given <edge case or failure>, when <action>, then <expected handling>.
- [ ] **AC-3:** <non-functional / regression constraint, if applicable>.

## Verification Plan
- Exact commands/checks required to prove each AC passes (e.g., unit/integration tests, lint, build, manifest validation, dry-run).
- Security checks applicable to this story (e.g., secret scan, SAST, dependency/SCA audit, IaC/container scan).
- Map checks to ACs (e.g., `AC-1`, `AC-2` → `<command>`).

## GitOps Impact
- **Config / Manifests / IaC Changed:** None | `<paths>`
- **Secrets / Env Vars Required:** None | `<reference names only — never values>`
- **Database / State Migrations:** None | `<forward & rollback plan>`
- **Target Environment(s):** None | `dev` | `staging` | `prod`

## Definition of Done (DoD)
- [ ] All Acceptance Criteria (`AC-1..N`) verified with concrete command/test output.
- [ ] Diff is minimal, scoped strictly to this story, with no untracked hacks or dead code.
- [ ] No secrets, PII leaks, weakened auth/permissions, or new unmitigated Critical/High vulnerabilities introduced.
- [ ] Documentation, configs, and tests updated together in the same PR.
- [ ] PR opened against `main` with `Closes #<story-id>`, `Refs #<epic-id>`, and Milestone assigned.
- [ ] Required CI and security checks pass and review comments are resolved.
- [ ] Source branch deleted after merge (remote + local).
- [ ] Post-merge GitOps sync/reconciliation verified (when infra/deploy artifacts change).
```

### Sizing & Splitting Rules
- **One story = one cohesive PR.** If a story touches multiple unrelated subsystems or has more than ~5 distinct ACs, split it into smaller User Stories under the same Epic *before* writing code.
- **No ambiguous ACs.** Avoid vague terms like "fast", "clean", "works properly". Specify exact inputs, outputs, states, or error codes.
- **If requirements are missing**, stop and ask the user (or mark `status:blocked`) before creating code.

---

## 3. Epic & Milestone Templates

### Epic Template
Title format: `[EPIC] <capability or outcome>`

```markdown
## Metadata
- **Milestone:** <milestone-title>
- **Owner:** <person or agent>
- **Status:** planning | active | done

## Outcome / Goal
What user or system outcome defines success for this Epic.

## Scope
- **In Scope:** ...
- **Out of Scope:** ...

## Child User Stories
- [ ] #<story-id-1> — <short title>
- [ ] #<story-id-2> — <short title>

## Exit Criteria
- [ ] All child User Stories closed and merged to `main`.
- [ ] End-to-end verification completed for the Milestone scope.
- [ ] No open Critical/High security findings introduced by this Epic.
- [ ] No unresolved drift or rollback debt remains.
```

### Milestone Description Template
```markdown
**Goal:** <single clear delivery outcome>
**Included Epics:** #<epic-1>, #<epic-2>
**Exit Criteria:**
- All linked Epics and User Stories are closed.
- CI checks pass on `main`.
- Declarative deployment/release state is synced and verified (if applicable).
```

---

## 4. Recommended GitHub Labels

| Category | Labels |
| --- | --- |
| **Type** | `type:epic`, `type:story`, `type:bug`, `type:chore`, `type:docs`, `type:security` |
| **Status** | `status:ready`, `status:in-progress`, `status:blocked`, `status:in-review` |
| **Priority** | `priority:p0`, `priority:p1`, `priority:p2`, `priority:p3` |
| **Area** | `area:app`, `area:gitops`, `area:ci`, `area:security`, `area:docs` |

---

## 5. Mandatory Agent Workflow

Execute steps in order for every task:

1. **Discover existing tracking first.**
   Check open Milestones, Epics, and Issues on GitHub before creating duplicates.
2. **Create/verify Milestone → Epic → User Story.**
   - Ensure the Milestone exists.
   - Ensure the parent Epic issue exists and is assigned to that Milestone.
   - Ensure the User Story issue exists using the Section 2 format, assigned to the Milestone, and linked in the parent Epic's checklist (or as a GitHub sub-issue).
   - Mark the story `status:in-progress` before starting implementation.
3. **Create a scoped branch from up-to-date `main`.**
   - Naming convention: `<type>/<issue-id>-<short-kebab-slug>`
   - Allowed `<type>`: `feat`, `fix`, `refactor`, `chore`, `docs`, `ci`, `infra`.
   - Example: `feat/12-trip-itinerary-crud`, `infra/18-staging-gitops-manifest`.
4. **Implement strictly within the User Story scope.**
   - Meet `AC-1..N` and respect **Out of Scope**.
   - If you discover extra required work, do **not** sneak it into the PR: create a new User Story under the same Epic (or comment on the Epic) and reference it.
5. **Verify against the Verification Plan.**
   - Run the exact automated tests, linters, builds, config/manifest validators, and applicable security checks (secret scan, SAST, dependency/SCA, IaC/container scan).
   - Never claim an AC or security check passed without real passing output.
6. **Commit with traceability.**
   - Use Conventional Commits referencing the issue number:
     - `feat(itinerary): add CRUD endpoints (#12)`
     - `fix(sync): handle empty manifest diff (#18)`
     - `docs(agent): define story and gitops rules (#1)`
7. **Open a Pull Request against `main`.**
   - Assign the **Milestone** and relevant labels (add `area:security` / `type:security` when applicable).
   - Set PR body to include:
     - `Closes #<story-id>`
     - `Refs #<epic-id>`
     - Summary of changes mapped to `AC-1..N`
     - Verification commands & results (including security checks run)
     - Security & GitOps impact + rollback note (exact commit/PR revert impact)
   - Update story label from `status:in-progress` → `status:in-review`.
8. **CI gates, merge & delete branch.**
   - All required CI and security checks must pass and review comments must be resolved.
   - **Never disable, skip, weaken, or silently suppress security scanners/linters to turn CI green.**
   - Merge via Pull Request only and **delete the source branch immediately after merge** (`--delete-branch` / remote auto-delete enabled). Never merge red CI or bypass protections.
   - Do not reuse merged branches; start follow-up work on a fresh branch from `main`.
9. **Post-merge sync, cleanup & reconciliation.**
   - Delete the local merged branch and prune stale remote refs (`git checkout main && git pull --prune && git branch -d <branch>`).
   - If the PR was squash- or rebase-merged, verify the PR state is `MERGED` before removing the local branch with `git branch -D <branch>`.
   - Confirm `#<story-id>` closed and check it off on the parent Epic `#<epic-id>`.
   - If the PR changed deployment/config/infra manifests, verify the GitOps reconciler applied the change and the environment matches `main`.
   - Close the Epic once all child stories and Exit Criteria pass; close the Milestone once all Epics pass.

---

## 6. GitOps Principles (Single Source of Truth)

All application, configuration, CI/CD, and infrastructure changes MUST follow GitOps:

1. **Git is the single source of truth.** Desired state for code, configuration, CI workflows, and deployment manifests lives declaratively in Git.
2. **Pull Requests only — no direct mutations.**
   - Never push directly to `main` (or protected release/env branches).
   - Never apply manual, imperative changes to staging/production (`kubectl apply`, ad-hoc cloud console edits, untracked env/DB changes). Change Git and let automation reconcile.
3. **Declarative & reproducible.**
   - Prefer idempotent manifests and versioned migrations.
   - Pin dependencies, images, and tool versions explicitly (avoid mutable tags like `:latest` in production configs).
   - Validate manifests/configs automatically in CI before merge.
4. **Zero secrets in Git.**
   - Never commit plaintext credentials, API keys, tokens, or populated `.env` files.
   - Commit only non-secret config, `.env.example` placeholders, or encrypted/external secret references.
5. **Promotion & drift handling.**
   - Promote between environments via Git commits/PRs (no manual copy-paste overrides).
   - If live state drifts from Git, treat it as a bug: reconcile back to Git or capture the intended state via an Issue + PR.
6. **Rollback via Git revert.**
   - Roll back faulty changes using `git revert` in a new PR.
   - Never rewrite history on `main` or shared branches (`git push --force` is forbidden).
7. **Tooling alignment.**
   - Do not invent or assume unconfigured CD/IaC tooling (e.g., Argo CD, Flux, Terraform) until the repo adopts it via an approved Epic/Story. Inspect the repository first and follow whatever declarative layout exists.

---

## 7. DevSecOps Principles (Shift-Left Security)

Security is a shared, automated quality gate across planning, coding, CI/CD, and operations — not a final checklist item:

1. **Shift-left by default.** Capture authn/authz, data exposure, validation, and abuse cases in the User Story *before* writing code.
2. **Least privilege & zero trust.**
   - Apply minimal permissions for application roles, API scopes, service accounts, and CI/CD tokens (e.g., explicit least-privilege `permissions:` in GitHub Actions).
   - Default-deny access; run workloads as non-root with hardened configs where applicable.
3. **Secrets & sensitive data hygiene.**
   - Never commit credentials, tokens, private keys, or populated `.env` files.
   - Never log secrets, tokens, passwords, or raw PII.
   - If a secret is ever committed to Git, treat it as compromised: stop, notify the user immediately, and rotate/revoke it (removing it in a later commit does **not** undo exposure).
4. **Input validation & fail-closed defaults.**
   - Validate and sanitize untrusted input at every boundary; use parameterized queries and safe parsers.
   - Enforce safe defaults (TLS, strict CORS, explicit auth checks) and **fail closed** on error or missing config.
5. **Supply-chain & dependency security.**
   - Prefer vetted, actively maintained dependencies; commit lockfiles; pin versions and container digests (and pin CI actions to commit SHAs where practical).
   - Review advisories/CVEs when adding or upgrading packages; do not introduce unnecessary dependencies.
6. **Automated security gates (no silent bypasses).**
   - Enforce repo-configured secret scanning, SAST, dependency/SCA auditing, and IaC/container scanning on PRs.
   - Block merge on new Critical/High findings unless explicitly risk-accepted in a tracked issue by an authorized owner.
   - Never suppress warnings with blanket ignore rules without documented justification.
7. **Auditability & non-sensitive observability.**
   - Log security-relevant events (auth failures, permission denials, config/state changes) structurally without sensitive payloads.
   - Preserve end-to-end traceability (`Milestone → Epic → Story → Commit → PR → Merge → Sync`).
8. **Tooling honesty.**
   - Use whatever security scanners/tooling are configured in the repo; never claim a scan passed if it is not installed or was not actually executed.

---

## 8. GitHub CLI (`gh`) Quick Reference

Use `gh` to manage Milestones, Epics, Stories, and PRs directly:

```bash
# List existing milestones
gh api repos/uranium89/TripFlow/milestones

# Create a milestone
gh api repos/uranium89/TripFlow/milestones \
  -f title="v0.1 Foundation" \
  -f description="Goal: ... Exit Criteria: ..."

# Search / list open issues
gh issue list --state open

# Create an Epic issue
gh issue create \
  --title "[EPIC] <capability>" \
  --label "type:epic" \
  --milestone "<milestone-title>" \
  --body-file epic.md

# Create a User Story issue
gh issue create \
  --title "[STORY] <imperative outcome>" \
  --label "type:story,status:ready" \
  --milestone "<milestone-title>" \
  --body-file story.md

# Create a Pull Request linked to Story & Epic
# (pr.md should include Closes #<story-id>, Refs #<epic-id>, AC verification, and GitOps rollback note)
gh pr create \
  --base main \
  --title "feat(scope): <summary> (#<story-id>)" \
  --milestone "<milestone-title>" \
  --body-file pr.md

# Merge PR and delete remote branch (adjust strategy if repo enforces --squash or --rebase)
gh pr merge <pr-number> --merge --delete-branch

# Clean up local branch after merge
git checkout main && git pull --prune && git branch -d <branch>
```

---

## 9. Stop Conditions (Ask Before Proceeding)

Stop immediately and ask the user (or report `status:blocked` on the issue) when any of the following occurs:

- The task has no linked User Story, Epic, or Milestone and requirements are too ambiguous to draft concrete `AC-1..N`.
- Implementing the request would expand scope outside the active User Story.
- A change requires secrets/credentials, production access, destructive operations, or irreversible migrations.
- A secret/token/credential exposure is detected in code, logs, or Git history.
- A change weakens authentication, authorization, encryption, least privilege, or CI/security gates.
- A new Critical/High security vulnerability is detected without an approved fix or documented risk acceptance.
- CI checks fail for reasons unrelated to the active story, or required tooling/auth (e.g., `gh`, git remote permissions) is unavailable.
- Live environment state conflicts with Git (drift detected) and reconciliation direction is unclear.
