# @fe-platform/http-client

## 0.1.1

### Patch Changes

- 0055e1a: If the `onError` callback throws, the request still rejects with the original `HttpError` instead of the callback's exception. The callback failure is passed to `reportError` when the environment provides it.
- 63c8b04: `extend()` now overrides headers case-insensitively instead of sending both values joined by a comma. A missing path parameter rejects with a `TypeError` (caller error, not retried nor reported to `onError`). React hooks abort any in-flight request on unmount, including a manual `refetch()` on a disabled query.
- c09f42a: Errors thrown by request or response interceptors, or by serializing the request body, are no longer reported as `network` failures. They reject as-is, are not retried and do not reach `onError`. Only failures of `fetch` itself and of reading the response body become `network`, `timeout` or `aborted` errors.
- ccb46cd: `RequestStore`: a load that starts after an error no longer carries the data from before the failure. Retrying from an error state now begins with `data: undefined`, so the UI shows its loading state instead of briefly showing stale data. Reloading after a success still keeps the previous data while loading.
