---
name: monorepo-frontend-architecture-pipeline
description: Frontend architecture pipeline root. Defines the linear execution sequence of the modular split skill files inside subdirectories.
---

<skill_trigger>
The agent MUST read this file and scan all subdirectory skill files when handling any frontend task in the monorepo workspace.
</skill_trigger>

<critical_guardrails>
- **LINEAR SEQUENCE EXECUTION:** You must process and adhere to the guidelines of the subdirectory skill files sequentially in the following phase order:
  1. **Phase 1: fileSystemConvention** $\rightarrow$ `file-system-convention/skill.md`
  2. **Phase 2: turborepoConfig** $\rightarrow$ `turborepo-config/skill.md`
  3. **Phase 3: environmentVariables** $\rightarrow$ `environment-variables/skill.md`
  4. **Phase 4: databaseORM** $\rightarrow$ `database-orm/skill.md`
  5. **Phase 5: responseWrapping** $\rightarrow$ `response-wrapping/skill.md`
  6. **Phase 6: serverActions** $\rightarrow$ `server-actions/skill.md`
  7. **Phase 7: componentDesign** $\rightarrow$ `component-design/skill.md`
  8. **Phase 8: stateManagement** $\rightarrow$ `state-management/skill.md`
  9. **Phase 9: designPattern** $\rightarrow$ `design-pattern/skill.md`
  10. **Phase 10: workflowGuidelines** $\rightarrow$ `workflow-guidelines/skill.md`
  11. **Phase 11: responseApproach** $\rightarrow$ `response-approach/skill.md`

- **SCAN ALL SUBFOLDERS:** For any frontend implementation, refactoring, or design task, you must read all split subdirectory files to ensure full compliance with naming conventions, secrets management, response schemas, and components guardrails.
</critical_guardrails>

