---
name: workflow-guidelines
description: Enforces backend configuration checklists, operational setups, and monorepo strategic best practices.
---

<skill_trigger>
The agent MUST read this file when:
- Bootstrapping, linking, or configuring backend monorepo workspaces, shared config TS extension extensions, or server pipelines.
- Editing root configuration, running operational/setup checklists inside the workspace.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 6: Operational Workflow & Deployments Checklist
- **Next Phase:** Phase 7: Final Audits & Strategic Response Approvals
- **Next Skill Route:** `../response-approach/skill.md`
- **Chaining Condition:** Once all operational checklists and backend strategical rules resolve, chain immediately to the strategic validation response approach.
</skill_funnel>

<critical_guardrails>
- **Monorepo Mapping:** Workspace configurations MUST map root projects correctly using the symlinked `@repo/` workspace namespaces. Cross-border relative imports outside of symlinked protocols are strictly banned.
- **Dependency Isolation Strategy:** Every app and shared package must be strictly separated. Maintain consistent versions of external dependencies across the entire monorepo.
</critical_guardrails>

<rule_group name="operational_guidelines_backend">
#### Configuration & Operational Guidelines (Backend Scope)
Follow these consecutive operational steps to build and manage a secure, scalable Monorepo backend workspace:

1. **Workspace Mapping**: Setup the workspace engine at the root. Use `pnpm-workspace.yaml` or root `package.json` `"workspaces"` to register the `apps/*` and `packages/*` segments.
2. **Setup Global Task Runner**: Initialize `turbo.json` at the root. Declare task pipelines and dependencies (e.g., run `build` on dependent packages before compiling dependent apps).
3. **Establish Shared Configs**: Build standard TypeScript configuration extensions inside `packages/tsconfig/tsconfig.node.json` to maintain absolute compiler alignment.
4. **ORM and DB Bootstrapping**: Construct `packages/database`. Place schemas, migrations, and write the Prisma cached Singleton Client inside `src/prisma.db.ts` to prevent database connection leakage.
5. **Decouple API Endpoints**: Setup the `packages/shared` workspace. Define static paths inside `src/json/endpoints.json` (strictly camelCase, e.g., `endpoints.user.profile`).
6. **Implement Reusable Response Classes**: Construct the standard constructor-based `ApiResponse` and `ApiError` utilities inside `packages/shared/src/utils/user/`.
7. **Write Unified Input Validators**: Declare central validator schemas (such as Zod validators) inside `packages/shared/src/validators/user/` to ensure backend validation matches client-side forms.
8. **Link Packages to Apps**: Link the shared packages (e.g., `@repo/database`, `@repo/shared`) directly into `apps/api` dependencies using local workspace protocol mappings (`"workspace:*"`).
9. **Environment Variable Configuration**: Setup `.env` files locally in `apps/api` in **`UPPER_SNAKE_CASE`** (e.g. `DATABASE_URL`, `JWT_SECRET`). Enforce type-safety via Zod schema parsers inside `apps/api/src/config/env.config.ts`.
10. **Build Route Handlers & Controllers**: Build route endpoints under `apps/api/src/controllers/`. Standardize exported methods (`GET`, `POST`) delegating parsing to controllers or directly fetching from isolated services.
11. **Backend Idempotency Integration**: Mount Redis-backed idempotency filters or guards inside API controllers or standalone backend projects to block duplicate transactional requests.
12. **Local Dev Initialization**: Start the shared backend hot dev server via `turbo dev` at the root, letting Turborepo spin up parallel dev pipelines.
13. **Containerization Pipelines**: Configure root-level or app-level Dockerfiles. Ensure container builds leverage caching layers by copying lock files and compiling workspaces independently.
</rule_group>

<rule_group name="strategic_best_practices_backend">
#### Strategic Best Practices
- **No Relative Cross-Border Imports:** Apps must never import from package subfolders directly; they must resolve paths via symlinked `@repo/` workspace namespaces.
- **Secrets Leakage is a Critical bug:** Actively scan backend environments. Prevent private secrets or credentials from leaking into frontend builds or public repositories.
- **Zero Hardcoded Routes in Handlers:** Keep API route lists separated. Route paths must reside in `endpoints.json` inside the shared library workspace.
- **No Inline/Hyphenated Filenames:** Strictly maintain the **camelCase** naming standard without hyphens across all workspace directories.
- **No Direct DB Connections in Controllers:** Query layers must flow through shared Repositories. Maintain the serverless database Singleton client.
- **No Modular Directory Bloat:** Never use a generic root `modules/` folder containing technical code. Always group files in dedicated root group directories inside `src/` or packages with feature subfolders (e.g., `services/user/`).
- **No Unprotected Action Re-Entrancy:** Never allow Server Actions, Route Handlers, or backend APIs to run concurrent duplicate mutation queries without idempotency checks.
</rule_group>

<strict_prohibitions>
- PROHIBIT cross-border relative workspace directory importing.
- PROHIBIT committing sensitive server-side credentials to git/version control.
</strict_prohibitions>
