---
name: environment-variables
description: Enforces environments separation, strict Zod schemas config parsing, and NEXT_PUBLIC secrets safety.
---

<skill_trigger>
The agent MUST read this file when:
- Setting up, modifying, or auditing environment variables (`.env`, `.env.local`) or strict config files (e.g. `env.config.ts`).
- Working with server-side secrets, client-side API keys, or dynamic public variables.
- Validating configuration keys or scanning for potential credential exposure.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 3: Environments & Config Isolation
- **Next Phase:** Phase 4: Shared Database & Connection Pool Management
- **Next Skill Route:** `../database-orm/skill.md`
- **Chaining Condition:** Once strict schemas configuration variables and client-side safe env targets resolve without secrets leakage risk, chain immediately to serverless Prisma Singleton setups.
</skill_funnel>

<critical_guardrails>
- **Secrets Placement Policy:** Highly sensitive system keys (`DATABASE_URL`, `JWT_SECRET`, private third-party credentials) MUST be housed strictly in local, application-specific `.env` or `.env.local` files, or parsed in specific container runtime contexts. Never check these into version control.
- **Zero Client-Side Secrets Exposure:** Strictly enforce that **no sensitive parameter, API key, or database credential** in Next.js or React builds uses the `NEXT_PUBLIC_` or `PUBLIC` prefix. Next.js automatically bundles any variable prefixed with `NEXT_PUBLIC_` into the public client-side bundle, exposing it to user inspection.
- **Dynamic Configuration Resolvers:** Endpoint path definitions must be completely detached from system-level environment variables. Mappings must reside inside centralized shared JSON configurations.
- **Strict Zod Env Schema Parsing:** Environment configurations MUST be parsed and validated at runtime or build time using a strict Zod parser schema.
- **Naming Conventions:** All environment variables must be strictly in **`UPPER_SNAKE_CASE`**.
</critical_guardrails>

<rule_group name="environment_naming">
- Enforce uppercase with underscores (e.g. `BASE_URL`, `DATABASE_URL`).
- Reserve the `NEXT_PUBLIC_` prefix strictly for public, non-sensitive config variables (e.g. `NEXT_PUBLIC_APP_URL`).
</rule_group>

<strict_prohibitions>
- PROHIBIT exposing private API keys, connection strings, or JWT keys with `NEXT_PUBLIC_` or `PUBLIC` prefixes.
- PROHIBIT hardcoding dynamic API endpoint pathways inside source code.
</strict_prohibitions>
