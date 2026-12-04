---
name: monorepo-architecture
description: Enforces monorepo segregation, shared dependency versions consistency, and Turborepo pipelines DAG setups.
---

<skill_trigger>
The agent MUST read this file when:
- Establishing, modifying, or managing monorepo workspace segments, Turborepo builds, or pnpm/yarn environments for the backend scope.
- Linking shared config packages (tsconfig, database, shared validation libraries) to backend internal applications.
- Editing root configuration, `turbo.json`, `pnpm-workspace.yaml`, or root `package.json`.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 2: Monorepo Separation Bounds & Caching Pipelines
- **Next Phase:** Phase 3: Environments & API Security Checks
- **Next Skill Route:** `../api-security/skill.md`
- **Chaining Condition:** Once Turborepo caching configs and packages linkings resolve consistently, chain immediately to server secrets and dynamic mappings configurations.
</skill_funnel>

<critical_guardrails>
- **Logical Segregation Boundaries:** Monorepos MUST separate executables inside `apps/` and shared configurations/packages inside `packages/`. Symlinks MUST utilize local package protocols (e.g. `"@repo/database": "workspace:*"`).
- **Single-Version Policy:** Maintain consistent shared dependency versions across the monorepo workspace to prevent bundle fragmentation and conflicts.
- **Turborepo Build Pipeline:** Maintain DAG execution logic in `turbo.json` with strict compilation caches directed to target build directories (`dist/`, `build/`, `.next/`).
</critical_guardrails>

<strict_prohibitions>
- PROHIBIT direct relative directory traversal/imports (e.g. `../../packages/...`) across workspaces outside of symlinked protocols.
- PROHIBIT committing sensitive `.env` credentials to version control.
</strict_prohibitions>

<reference_templates>
#### Central Turborepo Config (`turbo.json`)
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
</reference_templates>
