---
name: file-system-convention
description: Enforces backend technical extensions naming rules, camelCase standard, and standard folder layouts.
---

<skill_trigger>
The agent MUST read this file when:
- Creating, naming, or organizing files and directories inside any backend workspace (`apps/api` or shared database libraries).
- Structuring feature folders, services, controllers, or repositories within the monorepo directory layout.
- Reviewing or auditing workspace file-system compliance.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 1: Workspace Directory Structure & Conventions Setup (Backend Scope)
- **Next Phase:** Phase 2: Monorepo Separation Bounds & Caching Pipelines
- **Next Skill Route:** `../monorepo-architecture/skill.md`
- **Chaining Condition:** Once backend directories layout and files align with singularization guidelines, chain immediately to monorepo strict boundaries configurations.
</skill_funnel>

<critical_guardrails>
- **Rigid Extension Suffixes (Singularization Rule):** Filenames within any backend workspace (apps or shared library) must strictly align with the parent group directory they reside in, dropping the trailing "s" (singularization):
  - `services/` $\rightarrow$ `[name].service.ts`
  - `controllers/` $\rightarrow$ `[name].controller.ts`
  - `middlewares/` $\rightarrow$ `[name].middleware.ts`
  - `validators/` $\rightarrow$ `[name].validator.ts`
  - `repositories/` $\rightarrow$ `[name].repository.ts`
  - `utils/` $\rightarrow$ `[name].util.ts`
  - `types/` $\rightarrow$ `[name].type.ts`
  - `json/` $\rightarrow$ `[name].json`
- **Zero-Hyphens CamelCase Standard:** Multi-word filenames MUST NEVER contain hyphens (`-`). They must strictly use **camelCase** for filenames (e.g., `apiResponse.util.ts`, `jwtAuth.middleware.ts`, `endpoints.json`).
- **Dedicated Group-Based Folders (No Root Modules):** Technical group directory layouts must strictly prohibit root-level `modules/` folders containing mixed technical code. All backend projects must structure assets inside dedicated functional folders at the root level of `src/` (e.g., `controllers/`, `services/`, `repositories/`, `validators/`).
- **Feature Subfolder Encapsulation:** To prevent file clutter and maintain top-tier scaling, every feature must reside in a dedicated, isolated subfolder named after the feature inside its functional parent group (e.g. `controllers/user/`, `services/user/`, `validators/user/`).
</critical_guardrails>

<rule_group name="monorepo_folder_layout_backend">
#### Standard Monorepo Workspace Folder Layout (Backend Scope)
```text
.
├── apps/                         # Executable Applications (Target builds)
│   └── api/                      # Node.js (Express or NestJS) Backend Application
│       ├── src/
│       │   ├── app.ts            # Server boot, routes routing configurations
│       │   ├── config/
│       │   │   └── env.config.ts # Strict Server Zod Env Parser (reads BASE_URL, DB, etc.)
│       │   ├── controllers/      # Functional Group: controllers
│       │   │   └── user/         # Subfolder: user (feature)
│       │   │       └── user.controller.ts
│       │   ├── services/         # Functional Group: services
│       │   │   └── user/         # Subfolder: user (feature)
│       │   │       └── user.service.ts
│       │   └── repositories/     # Functional Group: repositories
│       │       └── user/         # Subfolder: user (feature)
│       │           └── user.repository.ts
│       └── package.json
│
├── packages/                     # Shared Workspaces (Symlinked dependencies)
│   ├── database/                 # Central ORM database client & Prisma setups
│   │   ├── prisma/
│   │   │   └── schema.prisma     # Central DB models schema definition
│   │   ├── src/
│   │   │   └── prisma.db.ts      # Serverless-ready Client Singleton (caching connection)
│   │   └── package.json
│   │
│   ├── shared/                   # Shared validation rules, route lists, and types
│   │   ├── src/
│   │   │   ├── json/
│   │   │   │   └── endpoints.json # Standard decoupled API internal endpoints mapping (camelCase)
│   │   │   ├── validators/       # Functional Group: validators (Zod schemas)
│   │   │   │   └── user/         # Subfolder: user (feature)
│   │   │   │       └── user.validator.ts
│   │   │   └── utils/            # Functional Group: utils
│   │   │       └── user/         # Subfolder: user (feature)
│   │   │           ├── apiError.util.ts
│   │   │           └── apiResponse.util.ts
│   │   └── package.json
│   │
│   └── tsconfig/                 # Shared TypeScript configurations
│       ├── base.json
│       └── node.json
│
├── package.json                  # Root Monorepo configuration, pnpm/yarn workspaces mapping
├── pnpm-workspace.yaml            # pnpm Workspaces definition file
├── turbo.json                    # Turborepo build caching configuration
└── .env                          # Root system level environment (UPPER_SNAKE_CASE)
```
</rule_group>

<strict_prohibitions>
- PROHIBIT generic root `modules/` folders containing technical code.
- PROHIBIT placing mixed modules in a root container.
- PROHIBIT camelCase non-singularized technical filenames inside matching folders.
</strict_prohibitions>
