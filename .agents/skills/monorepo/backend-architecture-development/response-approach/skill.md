---
name: response-approach
description: Enforces strategic monorepo architectural design and validation approach directives for the backend scope.
---

<skill_trigger>
The agent MUST read this file when:
- Resolving, reviewing, or formulating technical response plans for monorepo backend tasks.
- Auditing workspace boundaries, camelCase conventions, database connections, dynamic paths, idempotency, or group folder architectures.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 7: Final Audits & Strategic Response Approvals
- **Next Phase:** None (Terminating node of the development cycle pipeline)
- **Chaining Condition:** Ensure that all previous phases are fully verified before concluding execution.
</skill_funnel>

<critical_guardrails>
- **Backend Design Resolution Flow:** Always verify boundaries and folder placements before suggesting changes.
</critical_guardrails>

<rule_group name="response_approach_backend">
#### Monorepo Backend Response Approach
When tasked with designing, auditing, or refactoring monorepo backend architectures, the agent must strictly execute the following steps:

1. **Verify Workspace Bounds**: Structure applications inside `apps/` and shared database/utility systems inside `packages/`.
2. **Apply camelCase Conventions**: Enforce **camelCase** for filenames (no hyphens) and apply the **Group Singularization Rule** across all features and shared packages (e.g. `apiError.util.ts`, `prisma.db.ts`).
3. **Safeguard Database Connection Pools**: Verify connection leaks are prevented using the cached prisma client singleton.
4. **Decouple Dynamic Paths**: Check that all route paths utilize dynamic URL resolution via `${env.BASE_URL}${endpoints.[module].[action]}` mapping from the shared package assets.
5. **Ensure Idempotent Mutations**: Verify that all mutating API endpoints check for idempotency keys (e.g., `X-Idempotency-Key` header) via Redis locks to prevent duplicate submissions.
6. **Enforce Group Folders Architecture**: Prohibit mixed root `modules/` folders. Organize backend code under root technical folders containing dedicated feature subdirectories (e.g. `src/controllers/user/user.controller.ts`).
</rule_group>

<strict_prohibitions>
- PROHIBIT skipping response validation guidelines or conventions.
- PROHIBIT using non-singularized technical filenames inside matching folders.
</strict_prohibitions>
