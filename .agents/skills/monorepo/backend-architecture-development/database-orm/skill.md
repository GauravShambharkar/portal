---
name: database-orm
description: Enforces backend Prisma ORM package isolation and serverless client singleton connections protection.
---

<skill_trigger>
The agent MUST read this file when:
- Setting up or altering database configuration, Prisma schemas, migrations, or connections within backend APIs.
- Executing database migrations or initializing client connection pools.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 4: Shared Database & Connection Pool Management
- **Next Phase:** Phase 5: Reusable Standard Envelopes & Exceptions
- **Next Skill Route:** `../response-wrapping/skill.md`
- **Chaining Condition:** Once database connections caches are verified via Prisma client cached singleton to prevent connection leaks, chain immediately to standard response wrappers.
</skill_funnel>

<critical_guardrails>
- **ORM Workspace Isolation:** Database client logic, schemas, and migrations MUST live strictly in an isolated package (e.g. `packages/database`).
- **Cached Client Singleton:** Avoid connection pool leakages across serverless runtimes and local hot-reloads by enforcing a global cached Prisma Client instance.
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
