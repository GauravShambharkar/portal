---
name: database-orm
description: Enforces ORM isolation packages and Prisma serverless cached singleton connection pooling.
---

<skill_trigger>
The agent MUST read this file when:
- Setting up or altering database configuration, Prisma schemas, migrations, or connections within Next.js API route handlers or server-side functions.
- Resolving serverless Prisma client pool depletion or connection limits.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 4: Shared Database & Connection Pool Management
- **Next Phase:** Phase 5: Reusable Standard Envelopes & Exceptions
- **Next Skill Route:** `../response-wrapping/skill.md`
- **Chaining Condition:** Once Prisma models are mapped inside database packaging workspaces and the cached singleton resolves successfully, chain immediately to API responses wrapping.
</skill_funnel>

<critical_guardrails>
- **ORM Workspace Isolation:** Database client logic, schemas, and migrations MUST live strictly in an isolated package (e.g. `packages/database`).
- **Cached Client Singleton:** Avoid connection pool leakage across serverless runs (Next.js serverless functions) and local hot-reloads by enforcing a global cached Prisma Client instance.
</critical_guardrails>

<strict_prohibitions>
- PROHIBIT initiating direct database client queries outside of dedicated repository layers.
- PROHIBIT multiple standalone PrismaClient client instantiations.
</strict_prohibitions>

<reference_templates>
#### Prisma Serverless Client Singleton (`packages/database/src/prisma.db.ts`)
```typescript
import { PrismaClient } from "@prisma/client";

const prismaClientSingleton = () => {
  return new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
};

declare global {
  var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>;
}

// Prevents connection pool leakage across serverless runs and development hot-reloads
export const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();

if (process.env.NODE_ENV !== "production") globalThis.prismaGlobal = prisma;
```
</reference_templates>
