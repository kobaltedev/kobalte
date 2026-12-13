---
"@kobalte/core": patch
---

Work with Solid 2.0.5, which throws `REACTIVE_WRITE_IN_OWNED_SCOPE` in development for a signal write inside `onCleanup`. Menu's menubar unregistration and DismissableLayer's nested-layer cleanup now run in an `onSettled` cleanup instead.
