---
name: response-wrapping
description: Enforces global success and error constructor api response envelopes.
---

<skill_trigger>
The agent MUST read this file when:
- Consuming, validating, or processing server API responses and error shapes in the frontend components or dynamic hooks.
- Auditing global success and operational error envelopes on client networks.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 5: Reusable Standard Envelopes & Exceptions
- **Next Phase:** Phase 6: Server Mutations & Request Idempotency
- **Next Skill Route:** `../server-actions/skill.md`
- **Chaining Condition:** Once ApiResponse and ApiError templates are loaded and standard return envelopes resolve consistently, chain immediately to server action idempotency security.
</skill_funnel>

<critical_guardrails>
- **Response Wrapper Integration:** All responses must strictly structure visual or dynamic error dispatches according to constructor envelopes (`ApiResponse` and `ApiError`).
</critical_guardrails>

<rule_group name="response_wrappers">
- **`ApiResponse`**: Formats all successful controller dispatches in the standard shape (`success`, `statusCode`, `message`, `data`).
- **`ApiError`**: Captures stack traces and processes standardized bad response shapes (`success`, `statusCode`, `message`, `errors`, `data: null`).
</rule_group>

<strict_prohibitions>
- PROHIBIT reading raw response structures that bypass standard wrappers.
</strict_prohibitions>

<reference_templates>
#### 1. Reusable Shared Response Helper Class (`packages/shared/src/utils/user/apiResponse.util.ts`)
```typescript
/**
 * Simplified Standard Reusable API Response Helper Class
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
 * Simplified Standard Reusable API Operational Error Class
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
