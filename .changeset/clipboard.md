---
"@kobalte/core": minor
---

Add `Clipboard`, a component that copies a value to the user's clipboard. It has four parts: `Root`, `Trigger`, `Indicator` and `ValueText`. After a copy, `data-copied` is set on every part and resets after `timeout` (3000ms by default). It falls back to `document.execCommand("copy")` when the async Clipboard API is unavailable, and announces the copy to screen readers.
