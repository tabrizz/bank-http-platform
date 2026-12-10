---
'@fe-platform/http-client': patch
---

If the `onError` callback throws, the request still rejects with the original `HttpError` instead of the callback's exception. The callback failure is passed to `reportError` when the environment provides it.
