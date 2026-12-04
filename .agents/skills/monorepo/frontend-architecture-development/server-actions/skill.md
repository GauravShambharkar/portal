---
name: server-actions
description: Enforces double-submit request idempotency locks and X-Idempotency-Key validation.
---

<skill_trigger>
The agent MUST read this file when:
- Designing, creating, or auditing Next.js Server Actions, API route handlers (`route.ts`), or server mutations.
- Implementing transaction safety, idempotency filters, double-submit protection, or locking mechanisms for critical user actions (e.g. payments, orders).
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 6: Server Mutations & Request Idempotency
- **Next Phase:** Phase 7: UI Components & Debounced Buttons Layout
- **Next Skill Route:** `../component-design/skill.md`
- **Chaining Condition:** Once Server Actions and dynamic route handler mutations incorporate X-Idempotency-Key validation and temporary Redis locks, chain immediately to UI Component Design.
</skill_funnel>

<critical_guardrails>
- **Request Idempotency & Double-Submit Protection:** Safeguard critical mutation endpoints (such as payments, order creation, or forms) against duplicate submissions caused by client double-clicks. Support and enforce the use of a unique request key (e.g., via `X-Idempotency-Key` header), utilizing a temporary Redis-backed lock (TTL of 2–5 seconds) to reject identical, concurrent requests before they reach the service/database layer.
- **No Unprotected Action Re-Entrancy:** Never allow Server Actions or API Route Handlers to run concurrent duplicate mutation queries without performing an active idempotency/double-submit check first.
</critical_guardrails>

<strict_prohibitions>
- PROHIBIT critical mutation queries from executing without a validation locking mechanism.
- PROHIBIT concurrent duplicate requests from executing service layer business logic.
</strict_prohibitions>
