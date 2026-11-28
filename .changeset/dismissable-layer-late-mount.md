---
"@kobalte/core": patch
---

Fix `Drawer` ignoring Escape and outside clicks after being opened with its trigger. `DismissableLayer` registered itself once on settle, which was skipped when the content mounted late, so the layer never joined the layer stack. It now registers whenever its element becomes available.
