---
name: response-wrapping
description: Enforces global standardized success and error constructor envelopes for backend APIs.
---

<skill_trigger>
The agent MUST read this file when:
- Creating, modifying, or auditing backend controllers, middleware, or endpoints responses.
- Handling API-level exceptions, error classes, stack traces, or validation errors on the server.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 5: Reusable Standard Envelopes & Exceptions
- **Next Phase:** Phase 6: Operational Workflow & Deployments Checklist
- **Next Skill Route:** `../workflow-guidelines/skill.md`
- **Chaining Condition:** Once backend controllers and handlers implement unified ApiResponse and ApiError shapes, chain immediately to the operational setup guidelines checklist.
</skill_funnel>

<critical_guardrails>
- **Global Response/Error Consistency:** All API dispatches, controllers, and error handlers MUST utilize the standardized constructor-based `ApiResponse` and `ApiError` envelopes.
- **Functional Group Layout:** All source code directories must structure backend endpoints under root `src/controllers/[feature]/`, `src/services/[feature]/`, and `src/repositories/[feature]/` to ensure strict feature isolation.
</critical_guardrails>

<strict_prohibitions>
- PROHIBIT custom raw JSON response formats that bypass the unified API response wrapper.
- PROHIBIT exposing direct server error trace objects to users without using `ApiError`.
- PROHIBIT root-level unstructured technical folders or generic `modules/` containers.
</strict_prohibitions>

<reference_templates>
#### 1. Reusable Shared Response Helper Class (`packages/shared/src/utils/user/apiResponse.util.ts`)
```typescript
/**
 * Standard Reusable API Response Helper Class
 * Shared across the Monorepo, camelCase format
 */
export class ApiResponse {
  public success: boolean;

  constructor(
    public statusCode: number,
    public data: any,
    public message: string = "Success",
  ) {
    this.success = statusCode < 400;
  }
}
```

#### 2. Reusable Shared Custom Error Class (`packages/shared/src/utils/user/apiError.util.ts`)
```typescript
/**
 * Standard Reusable API Operational Error Class
 * Shared across the Monorepo, camelCase format
 */
export class ApiError extends Error {
  public statusCode: number;
  public data: any = null;
  public success: boolean = false;
  public errors: any[];

  constructor(
    statusCode: number,
    message = "Something went wrong",
    errors: any[] = [],
    stack = "",
  ) {
    super(message);
    this.statusCode = statusCode;
    this.message = message;
    this.errors = errors;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}
```
</reference_templates>
