---
name: api-security
description: Enforces backend environment variables, secrets isolation, dynamic endpoint mappings, and Redis-backed request idempotency.
---

<skill_trigger>
The agent MUST read this file when:
- Designing or auditing API routes, endpoints, controller handling, or server mutations on the backend.
- Configuring environment variables, API secret tokens, or base URLs for server-side environments.
- Implementing idempotency controls, transaction locking, or rate limiting on backend controllers.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 3: Environments & API Security Checks
- **Next Phase:** Phase 4: Shared Database & Connection Pool Management
- **Next Skill Route:** `../database-orm/skill.md`
- **Chaining Condition:** Once backend env variables validate against schema validators and X-Idempotency-Key locks resolve, chain immediately to serverless connection singleton configurations.
</skill_funnel>

<critical_guardrails>
- **Secrets Isolation Policy:** All database URLs, JWT keys, and third-party credentials MUST be stored in local, application-specific `.env` configurations. Never leak secrets into root/monorepo wide build spaces or commit them to version control.
- **Strict Server-Side Isolation:** All server environment variables must strictly use the **`UPPER_SNAKE_CASE`** convention.
- **Double-Submit Protection:** Critical mutation routes (payment, order creation, transaction forms) MUST implement request idempotency checks via `X-Idempotency-Key` headers, using Redis-backed locks with 2–5 second TTLs.
- **Dynamic Decoupled Endpoints:** All backend request paths MUST be decoupled from variables, mapped inside a centralized `endpoints.json` config, and dynamically resolved at runtime.
</critical_guardrails>

<strict_prohibitions>
- PROHIBIT hardcoding API route strings or paths within handlers or action logic.
- PROHIBIT the use of public prefixes (`NEXT_PUBLIC_`) for credentials or database access keys inside backend workspaces.
- PROHIBIT non-idempotent critical server mutations.
- PROHIBIT running concurrent duplicate mutation queries without performing an active idempotency/double-submit check first.
</strict_prohibitions>

<reference_templates>
#### Decoupled Route Endpoints Mapper (`packages/shared/src/json/endpoints.json`)
```json
{
  "auth": {
    "login": "/api/v1/auth/login",
    "register": "/api/v1/auth/register"
  },
  "user": {
    "profile": "/api/v1/users/profile",
    "settings": "/api/v1/users/settings"
  }
}
```
</reference_templates>
