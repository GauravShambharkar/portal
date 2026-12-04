---
name: workflow-guidelines
description: Enforces 15-step configuration setup operational checklists and monorepo strategic best practices.
---

<skill_trigger>
The agent MUST read this file when:
- Bootstrapping, linking, or configuring the overall monorepo structure, Turborepo settings, or workspace properties.
- Setting up build configs, package scripts, or deploying the multi-project applications.
- Running operational/setup checklists inside the workspace.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 10: Deployments Checklists & Operational Checkpoints
- **Next Phase:** Phase 11: Final Audits & Strategic Response Approvals
- **Next Skill Route:** `../response-approach/skill.md`
- **Chaining Condition:** Once all operational checklists and strategic rules match monorepo deployments patterns, chain immediately to the strategic validation response approach.
</skill_funnel>

<critical_guardrails>
- **Monorepo Mapping:** Workspace configurations MUST map root projects correctly using the symlinked `@repo/` workspace namespaces. Cross-border relative imports outside of symlinked protocols are strictly banned.
- **Dependency Isolation Strategy:** Every app and shared package must be strictly separated. Maintain consistent versions of external dependencies across the entire monorepo.
</critical_guardrails>

<rule_group name="operational_guidelines">
#### Configuration & Operational Guidelines
1. **Workspace Mapping**: Setup the workspace engine at the root. Use `pnpm-workspace.yaml` or root `package.json` `"workspaces"` to register the `apps/*` and `packages/*` segments.
2. **Setup Global Task Runner**: Initialize `turbo.json` at the root. Declare task pipelines, dependencies (e.g., run `build` on all dependent workspaces before compiling parent apps), and specify file caching outputs.
3. **Establish Shared Configs**: Build standard TypeScript configuration extensions inside `packages/tsconfig/` to maintain absolute compiler alignment.
4. **ORM and DB Bootstrapping**: Construct `packages/database`. Place schemas, migrations, and write the Prisma cached Singleton Client inside `src/prisma.db.ts` to prevent lambda overload.
5. **Decouple API Endpoints**: Setup the `packages/shared` workspace. Define static paths inside `src/json/endpoints.json` (strictly camelCase, e.g., `endpoints.user.profile`).
6. **Implement Reusable Response Classes**: Construct the standard constructor-based `ApiResponse` and `ApiError` utilities inside `packages/shared/src/utils/user/`.
7. **Write Unified Input Validators**: Declare central validator schemas (such as Zod validators) inside `packages/shared/src/validators/user/` to ensure frontend inputs and backend boundaries validate against the exact same rules.
8. **Link Packages to Apps**: Link the shared packages (e.g., `@repo/database`, `@repo/shared`) directly into target apps' `package.json` dependencies using local workspace protocol mappings (`"workspace:*"`).
9. **Environment Variable Configuration**: Setup `.env` files locally in both apps and root workspaces in **`UPPER_SNAKE_CASE`** (e.g. `BASE_URL`, `DATABASE_URL`). Add strict env schemas inside `apps/web/src/config/env.config.ts` and `apps/api/src/config/env.config.ts` using Zod validation. Ensure **zero client-side exposure** of secrets via `NEXT_PUBLIC_` prefixes.
10. **Build App Route Handlers & Controllers**: Build the applications inside `apps/web` (Next.js) and `apps/api` (Express/NestJS). Ensure all handlers use dynamic URL resolution via `${env.BASE_URL}${endpoints.[module].[action]}` and are organized under roots.
11. **Local Dev Initialization**: Start the shared global hot dev server via `turbo dev` at the root, letting Turborepo spin up parallel dev pipelines.
12. **Containerization Pipelines**: Configure root-level or app-level Dockerfiles. Ensure container builds leverage caching layers by copying lock files and compiling workspaces independently.
13. **Route-Level Page Constraint Auditing**: Audit all client route folders in `apps/` to ensure `page.tsx` files are lean container shells delegating rendering to a single feature-level parent component.
14. **Button Debouncing Primitive Verification**: Ensure that the shared component packages (`packages/ui`) or frontend applications compile standardized, debounced button components with timer/Promise loaders.
15. **Backend Idempotency Integration**: Mount Redis-backed idempotency filters or guards inside API gateways or standalone backend projects to block duplicate transactional requests.
</rule_group>

<rule_group name="strategic_best_practices">
#### Strategic Best Practices
- **No Relative Cross-Border Imports:** Apps must never import from package subfolders directly; they must resolve paths via symlinked `@repo/` workspace namespaces.
- **Public secrets exposure is a Critical bug:** Actively scan Next.js client-facing environments. Prevent any key containing private secrets from using `NEXT_PUBLIC_` prefixes.
- **Zero Hardcoded Routes in Handlers:** Keep API route lists separated. Route paths must reside in `endpoints.json` inside the shared library workspace.
- **No Inline/Hyphenated Filenames:** Strictly maintain the **camelCase** naming standard without hyphens across all workspace directories.
- **No Direct DB Connections in Controllers:** Query layers must flow through shared Repositories. Maintain the serverless database Singleton client.
- **No Modular Directory Bloat:** Never use a generic root `modules/` folder containing technical code. Always group files in dedicated root group directories inside `src/` or packages with feature subfolders (e.g., `services/user/`).
- **No Unprotected Action Re-Entrancy:** Never allow Server Actions, Route Handlers, or backend APIs to run concurrent duplicate mutation queries without idempotency checks.
- **Lean Page Convention:** Keep route entrypoints (`page.tsx`) strictly as structural wrappers. Delegate layout and component orchestration to feature-level parent components.
- **Double-Click Prevention:** Ban generic, un-debounced button actions for data-modifying mutations; use standard `LoadingButton` primitives with loading spinners and Promise/timer-based disabling.
</rule_group>

<strict_prohibitions>
- PROHIBIT cross-border relative workspace directory importing.
- PROHIBIT using `NEXT_PUBLIC_` prefixes for private tokens or secrets.
- PROHIBIT committing `.env` credentials to git/version control.
</strict_prohibitions>

<reference_templates>
#### 1. Central Turborepo Configuration (`turbo.json`)
```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": [".env"],
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "dist/**", "build/**"]
    },
    "lint": {
      "outputs": []
    },
    "test": {
      "outputs": []
    },
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

#### 2. Prisma Serverless Client Singleton (`packages/database/src/prisma.db.ts`)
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
