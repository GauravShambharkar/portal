---
name: turborepo-config
description: Enforces zero-boilerplate DAG pipelines build optimization and compilation caching targets.
---

<skill_trigger>
The agent MUST read this file when:
- Editing root-level `turbo.json` task runner pipeline definitions.
- Defining task execution workflows, dependencies (DAG), or compiler target directory caches.
- Integrating caching optimizations or configuring Docker/caching layer deployment files.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 2: Build & Caching Orchestration
- **Next Phase:** Phase 3: Environments & Config Isolation
- **Next Skill Route:** `../environment-variables/skill.md`
- **Chaining Condition:** Once Turborepo caching limits and DAG dependencies match root build optimizations, chain immediately to environmental variables setups.
</skill_funnel>

<critical_guardrails>
- **Zero-Boilerplate DAG Orchestration:** Define complete Directed Acyclic Graph (DAG) dependencies for builds, lints, tests, and developments (e.g. `dependsOn: ["^build"]`).
- **Strict Cache Hit Optimization:** Configure Turborepo inputs and outputs. Cache all compiled distribution targets (`.next/`, `dist/`, `build/`) and source files (`src/**/*.ts`, `src/**/*.tsx`) to ensure instantaneous re-runs on unmodified workspaces.
</critical_guardrails>

<rule_group name="turbo_pipelines">
- Configure cache exclusions for developmental pipelines (`"cache": false, "persistent": true`).
- Ensure containerized pipelines leverage multi-stage layers by copying package locks prior to build phases.
</rule_group>

<strict_prohibitions>
- PROHIBIT developmental servers from compiling without clean cache controls.
- PROHIBIT compiling parent applications without first compiling dependent packages.
</strict_prohibitions>

<reference_templates>
#### Central Turborepo Configuration (`turbo.json`)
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
