# @fe-platform/http-client-react

## 0.1.1

### Patch Changes

- 63c8b04: `extend()` now overrides headers case-insensitively instead of sending both values joined by a comma. A missing path parameter rejects with a `TypeError` (caller error, not retried nor reported to `onError`). React hooks abort any in-flight request on unmount, including a manual `refetch()` on a disabled query.
- Updated dependencies [0055e1a]
- Updated dependencies [63c8b04]
- Updated dependencies [c09f42a]
- Updated dependencies [ccb46cd]
  - @fe-platform/http-client@0.1.1
