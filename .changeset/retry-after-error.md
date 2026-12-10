---
'@fe-platform/http-client': patch
---

`RequestStore`: a load that starts after an error no longer carries the data from before the failure. Retrying from an error state now begins with `data: undefined`, so the UI shows its loading state instead of briefly showing stale data. Reloading after a success still keeps the previous data while loading.
