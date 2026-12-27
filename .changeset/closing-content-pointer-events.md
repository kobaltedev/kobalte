---
"@kobalte/core": patch
---

Prevent closed content and its popper positioner from intercepting clicks during exit animations or while force-mounted. A `Drawer` no longer blocks the page while it slides out, and layers left open inside a closing `Dialog` no longer take clicks.
