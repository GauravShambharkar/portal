---
name: response-approach
description: Enforces strategic monorepo architectural design and validation approach directives.
---

<skill_trigger>
The agent MUST read this file when:
- Resolving, reviewing, or formulating technical response plans for monorepo tasks.
- Auditing workspace bounds, camelCase conventions, client secrets, dynamic paths, task pipelines, group folders, and persistent storage.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 11: Final Audits & Strategic Response Approvals
- **Next Phase:** None (Terminating node of the development cycle pipeline)
- **Chaining Condition:** Ensure that all previous phases are fully verified before concluding execution.
</skill_funnel>

<critical_guardrails>
- **Design Resolution Flow:** Always verify boundaries and folder placements before suggesting changes.
</critical_guardrails>

<rule_group name="response_approach">
#### Monorepo Architect Response Approach
When tasked with designing, auditing, or refactoring monorepo architectures, the agent must strictly execute the following steps:
1. **Verify Workspace Bounds**: Structure applications inside `apps/` and shared systems inside `packages/`.
2. **Apply camelCase Conventions**: Enforce **camelCase** for filenames (no hyphens) and apply the **Group Singularization Rule** across all features and shared packages (e.g. `apiError.util.ts`, `prisma.db.ts`).
3. **Safeguard Client-Side Secrets**: Audit all env variables to ensure absolutely no secrets or private keys utilize `NEXT_PUBLIC_` prefixes, securing them strictly on the server-side `.env`.
4. **Decouple Dynamic Paths**: Check that all route paths utilize dynamic URL resolution via `${env.BASE_URL}${endpoints.[module].[action]}` mapping from the shared package assets.
5. **Enforce Task Pipelines**: Configure Turborepo pipelines safely, capturing output builds in proper caching layers.
6. **Enforce Group Folders Architecture**: Prohibit mixed root `modules/` folders. Organize backend code under root technical folders containing dedicated feature subdirectories (e.g. `src/controllers/user/user.controller.ts`).
7. **Audit Persistent Storage**: Enforce hydration safety, Zod payload schemas, and TTL wraps on any code caching network responses or UI states in `localStorage` / `sessionStorage`.
</rule_group>

<strict_prohibitions>
- PROHIBIT skipping response validation guidelines or conventions.
- PROHIBIT using non-singularized technical filenames inside matching folders.
</strict_prohibitions>
