---
"@kobalte/core": patch
---

`TimeField.HiddenInput` is now empty until every segment is filled in, so a `required` field blocks its form. Before, an empty field submitted `0:00`, or `12:00 AM` with a 12-hour cycle.
