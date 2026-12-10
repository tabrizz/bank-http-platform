---
'@fe-platform/http-client': patch
---

Errors thrown by request or response interceptors, or by serializing the request body, are no longer reported as `network` failures. They reject as-is, are not retried and do not reach `onError`. Only failures of `fetch` itself and of reading the response body become `network`, `timeout` or `aborted` errors.
