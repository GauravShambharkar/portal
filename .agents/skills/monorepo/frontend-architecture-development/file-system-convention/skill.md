---
name: file-system-convention
description: Enforces technical extensions singularization naming rules, camelCase standard, and standard monorepo folder layout.
---

<skill_trigger>
The agent MUST read this file when:
- Creating, naming, or organizing files and directories inside any frontend workspace (`apps/web` or shared libraries).
- Structuring feature folders, pages, or components within the monorepo directory layout.
- Reviewing or auditing workspace file-system compliance.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 1: Workspace Directory Structure & Conventions Setup
- **Next Phase:** Phase 2: Build & Caching Orchestration
- **Next Skill Route:** `../turborepo-config/skill.md`
- **Chaining Condition:** Once workspace folders and files naming conform strictly to group singularization camelCase rules, chain immediately to Turborepo pipeline setup.
</skill_funnel>

<critical_guardrails>
- **Rigid Extension Suffixes (Singularization Rule):** Filenames within any workspace must strictly align with the parent group directory they reside in, dropping the trailing "s" (singularization):
  - `services/` $\rightarrow$ `[name].service.ts`
  - `controllers/` $\rightarrow$ `[name].controller.ts`
  - `middlewares/` $\rightarrow$ `[name].middleware.ts`
  - `validators/` $\rightarrow$ `[name].validator.ts`
  - `utils/` $\rightarrow$ `[name].util.ts`
  - `types/` $\rightarrow$ `[name].type.ts`
  - `actions/` $\rightarrow$ `[name].action.ts`
  - `json/` $\rightarrow$ `[name].json`
- **Zero-Hyphens CamelCase Standard:** Multi-word filenames MUST NEVER contain hyphens (`-`). They must strictly use **camelCase** for filenames (e.g., `apiResponse.util.ts`, `jwtAuth.middleware.ts`, `createUser.action.ts`, `endpoints.json`).
- **Dedicated Group-Based Folders (No Root Modules):** Technical group directory layouts must strictly prohibit root-level `modules/` folders containing mixed technical code. All projects (both standalone and shared) must structure assets inside dedicated functional folders at the root level of `src/` (e.g., `controllers/`, `services/`, `repositories/`, `validators/`).
- **Feature Subfolder Encapsulation:** To prevent file clutter and maintain top-tier scaling, every feature must reside in a dedicated, isolated subfolder named after the feature inside its functional parent group (e.g., `controllers/user/`, `services/user/`, `validators/user/`).
</critical_guardrails>

<rule_group name="monorepo_folder_layout">
#### Standard Monorepo Workspace Folder Layout
```text
.
├── apps/                         # Executable Applications (Target builds)
│   ├── web/                      # React / Next.js Frontend Application
│   │   ├── src/
│   │   │   ├── app/              # Next.js App Router (pages/layouts/route handlers)
│   │   │   ├── config/
│   │   │   │   └── env.config.ts # Client/Server Zod Env Parser (exposes BASE_URL)
│   │   │   ├── components/       # Global Shared Components
│   │   │   │   ├── modals/
│   │   │   │   ├── common/
│   │   │   │   └── (dedicated-component-folder)/
│   │   │   ├── features/         # Modular Features Directory
│   │   │   │   └── [feature-name]/
│   │   │   │       ├── components/ (Group-based Organization)
│   │   │   │       │   ├── [feature-name].css (Feature-level styles)
│   │   │   │       │   └── (dedicated-group-folder)/
│   │   │   │       │       ├── [GroupName].css (Animations/transitions)
│   │   │   │       │       ├── (dedicated-component-folder)/
│   │   │   │       │       │   └── [Name].tsx (Lean, constraint-compliant views)
│   │   │   │       │       └── modals/
│   │   │   │       ├── hooks/
│   │   │   │       │   └── [GroupFolder]/
│   │   │   │       │       └── [name].hook.ts
│   │   │   │       ├── utils/
│   │   │   │       │   └── [GroupFolder]/
│   │   │   │       │       └── [name].util.ts
│   │   │   │       ├── types/
│   │   │   │       │   └── [GroupFolder]/
│   │   │   │       │       └── [name].type.ts
│   │   │   │       ├── store/
│   │   │   │       │   └── [name].store.ts
│   │   │   │       ├── data/
│   │   │   │       │   └── [name].data.ts
│   │   │   │       └── lib/
│   │   │   │           └── [name].lib.ts
│   │   │   ├── hooks/            # Global Hooks
│   │   │   ├── utils/            # Global Utilities
│   │   │   ├── services/         # Global Services
│   │   │   ├── types/            # Global Types
│   │   │   ├── store/            # Global Zustand/State Stores
│   │   │   ├── data/             # Global Data
│   │   │   └── lib/              # Global Configurations/Libraries
│   │   ├── package.json
│   │   └── next.config.js
│   │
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
│       ├── nextjs.json
│       └── node.json
│
├── package.json                  # Root Monorepo configuration, pnpm/yarn workspaces mapping
├── pnpm-workspace.yaml            # pnpm Workspaces definition file
├── turbo.json                    # Turborepo build caching configuration
└── .env                          # Root system level environment (UPPER_SNAKE_CASE)
```
</rule_group>

<strict_prohibitions>
- PROHIBIT root-level `modules/` folders containing mixed technical code.
- PROHIBIT direct relative imports (e.g. `../../packages/...`) outside of mapped workspaces symlinks (`workspace:*`).
- PROHIBIT multi-word filenames containing hyphens (`-`).
- PROHIBIT file names that do not drop the trailing "s" from their parent technical folder.
</strict_prohibitions>
