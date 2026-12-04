---
name: monorepo-backend-architecture-pipeline
description: Backend architecture pipeline root. Defines the linear execution sequence of the modular split skill files inside subdirectories.
---

<skill_trigger>
The agent MUST read this file and scan all subdirectory skill files when handling any backend task in the monorepo workspace.
</skill_trigger>

<critical_guardrails>
- **LINEAR SEQUENCE EXECUTION:** You must process and adhere to the guidelines of the subdirectory skill files sequentially in the following phase order:
  1. **Phase 1: fileSystemConvention** $\rightarrow$ `file-system-convention/skill.md`
  2. **Phase 2: monorepoArchitecture** $\rightarrow$ `monorepo-architecture/skill.md`
  3. **Phase 3: apiSecurity** $\rightarrow$ `api-security/skill.md`
  4. **Phase 4: databaseORM** $\rightarrow$ `database-orm/skill.md`
  5. **Phase 5: responseWrapping** $\rightarrow$ `response-wrapping/skill.md`
  6. **Phase 6: workflowGuidelines** $\rightarrow$ `workflow-guidelines/skill.md`
  7. **Phase 7: responseApproach** $\rightarrow$ `response-approach/skill.md`

- **SCAN ALL SUBFOLDERS:** For any backend implementation, refactoring, or design task, you must read all split subdirectory files to ensure full compliance with monorepo boundaries, environment secrets, and response conventions.
</critical_guardrails>

