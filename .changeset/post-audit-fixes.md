---
'@fe-platform/http-client': patch
'@fe-platform/http-client-react': patch
---

`extend()` now overrides headers case-insensitively instead of sending both values joined by a comma. A missing path parameter rejects with a `TypeError` (caller error, not retried nor reported to `onError`). React hooks abort any in-flight request on unmount, including a manual `refetch()` on a disabled query.
