# Logging Standards

## Current State Assessment (2024-06-10)

### 1. Current State of Logging in the Project

- **Direct `console.log`, `console.error`, `console.warn`, etc. are used extensively** throughout the codebase, including:
  - Utility scripts (`src/utils/`, `src/scripts/`)
  - App pages and components (including `/lessons/page.tsx`, `/make-entry/page.tsx`, etc.)
  - API routes (e.g., error handling in `/api/entries/[id]/favorite/route.ts`)
  - Test files (for mocking or verifying logs)
- **No single, unified logger utility is currently enforced.**
- **Production code (including Vercel deployments) will output all these logs** unless they are explicitly gated or replaced.

### 2. Requirements for Vercel (Production) Logging

- **Production logs should:**
  - Be structured and informative (timestamp, userId, pathUrl, etc.)
  - Only include important info, warnings, and errors (no debug noise)
  - Use a consistent, parseable format (ideally JSON or clearly delimited)
  - Be routed through a single logger utility (not direct `console.log`)
- **Development logs can be more verbose, but should also use the logger utility for consistency.**

### 3. Proposed Changes for Logging

#### A. Refactor/Restore the Structured Logger Utility
- Use the original, more verbose logger utility (with timestamp, userId, pathUrl, etc.).
- Ensure it is the only way to log in production code (no direct `console.log`).

#### B. Logger Behavior by Environment
- **Development:**  
  - Allow all log levels (debug, info, warn, error).
  - Pretty-print logs for easy reading.
- **Production (Vercel):**  
  - Only log info, warn, and error.
  - Always use structured format (JSON or delimited string).
  - Include all relevant context (timestamp, userId, pathUrl, etc.).

#### C. Migration
- Replace all direct `console.log`/`console.error`/`console.warn` in production code with the logger utility.
- Test files and scripts can use direct logging if needed, but app and API code must use the logger.

#### D. Documentation
- Update rules to require all production logs to use the logger utility and structured format.

### 4. Summary Table

| Environment   | Log Level      | Format         | Contextual Info | Example Use                |
|---------------|---------------|----------------|-----------------|----------------------------|
| Development   | debug/info     | Pretty/verbose | Optional        | Debugging, state changes   |
| Production    | info/warn/error| Structured     | Required        | Errors, user actions, etc. |

## Next Steps

1. Refactor/restore the structured logger utility.
2. Replace all direct logging in production code with the logger.
3. Update documentation/rules to enforce this standard.

## Open Questions

- Should logger output be JSON or a custom delimited string?
- What specific contextual information should be required in production logs?
- Should we implement log rotation or retention policies?
- How should we handle sensitive information in logs?

## Implementation Timeline

TBD based on team priorities and resources.

## References

- [Vercel Logging Documentation](https://vercel.com/docs/observability/logs)
- [Next.js Logging Best Practices](https://nextjs.org/docs/advanced-features/debugging) 