---
name: design-pattern
description: Enforces Zod-validated persistent storage response caches with SWR and TTL limits.
---

<skill_trigger>
The agent MUST read this file when:
- Designing or auditing API response caching mechanisms on the client.
- Creating React hooks for local storage access or fetching states.
- Handling cache invalidation, cache expiration (TTL), or background SWR (Stale-While-Revalidate) workflows.
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 9: Dynamic Client Response Caching
- **Next Phase:** Phase 10: Deployments Checklists & Operational Checkpoints
- **Next Skill Route:** `../workflow-guidelines/skill.md`
- **Chaining Condition:** Once type-safe persistent response caching hooks are integrated with SWR dynamic pattern structures, chain immediately to the final monorepo checklist workflows.
</skill_funnel>

<critical_guardrails>
- **Cache Hydration & Verification:** Persistent caching layers inside `localStorage`/`sessionStorage` MUST utilize strict Zod schema validation on data retrieval to guarantee type safety.
- **TTL Envelope Wrapping:** Caching functions MUST wrap cached payloads in an envelope format containing: `data`, `timestamp`, and `ttl` (milliseconds).
- **Background Revalidation:** Ensure that hooks automatically execute background fetches to revalidate stale data while returning cached data immediately to optimize page loads.
- **Storage Protection & Quota Safety:** Enforce try-catch blocks around storage set/get commands. Programmatically handle `QuotaExceededError` or private browsing access restrictions.
</critical_guardrails>

<strict_prohibitions>
- PROHIBIT storing raw data values in local storage without validation schemas.
- PROHIBIT persistent cache records that lack explicit TTL limits or eviction policies.
- PROHIBIT caching sensitive parameters, private user tokens, or secrets with client-side prefixes.
- PROHIBIT uncaught storage errors from crashing client rendering or data state machines.
</strict_prohibitions>

<reference_templates>
#### 1. usePersistentCache Hook Template
```typescript
import { useState, useEffect } from 'react';
import { z } from 'zod';

interface CacheEnvelope<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

interface UsePersistentCacheOptions<T> {
  ttl?: number;
  schema?: z.ZodType<T>;
  onBackgroundSuccess?: (data: T) => void;
}

export function usePersistentCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: UsePersistentCacheOptions<T> = {}
) {
  const { ttl = 300000, schema, onBackgroundSuccess } = options;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadCacheAndFetch = async () => {
      let cachedData: T | null = null;
      let isExpired = true;

      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const envelope = JSON.parse(raw) as CacheEnvelope<any>;
          const age = Date.now() - envelope.timestamp;
          
          if (envelope.ttl && age < envelope.ttl) {
            if (schema) {
              const result = schema.safeParse(envelope.data);
              if (result.success) {
                cachedData = result.data;
                isExpired = false;
              } else {
                console.warn(`[Cache] Zod schema validation failed for key: ${key}`, result.error);
                localStorage.removeItem(key);
              }
            } else {
              cachedData = envelope.data;
              isExpired = false;
            }
          }
        }
      } catch (err) {
        console.error(`[Cache] Failed to read from localStorage for key: ${key}`, err);
      }

      if (cachedData && isMounted) {
        setData(cachedData);
        setLoading(false);
      }

      if (isExpired || cachedData) {
        try {
          const freshData = await fetcher();
          
          if (isMounted) {
            setData(freshData);
            setError(null);
            setLoading(false);
            onBackgroundSuccess?.(freshData);
          }

          try {
            const envelope: CacheEnvelope<T> = {
              data: freshData,
              timestamp: Date.now(),
              ttl
            };
            localStorage.setItem(key, JSON.stringify(envelope));
          } catch (storageErr) {
            console.error(`[Cache] Failed to write to localStorage for key: ${key}`, storageErr);
          }
        } catch (fetchErr) {
          if (isMounted) {
            setError(fetchErr instanceof Error ? fetchErr : new Error(String(fetchErr)));
            setLoading(false);
          }
        }
      }
    };

    loadCacheAndFetch();

    return () => {
      isMounted = false;
    };
  }, [key, ttl, schema]);

  return { data, loading, error };
}
```

#### 2. Decoupled Route Endpoints Mapper (`packages/shared/src/json/endpoints.json`)
```json
{
  "auth": {
    "login": "/api/v1/auth/login",
    "register": "/api/v1/auth/register"
  },
  "user": {
    "profile": "/api/v1/users/profile",
    "settings": "/api/v1/users/settings"
  }
}
```
</reference_templates>
