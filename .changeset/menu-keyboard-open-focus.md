---
"@kobalte/core": patch
---

Menu: keep focus on the highlighted item after a keyboard open. The focus trap's initial focus ran after the list had focused the first (or last) item and moved focus to the menu content, so Enter, Space and ArrowRight on the highlighted item did nothing.
