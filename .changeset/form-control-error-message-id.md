---
"@kobalte/core": patch
---

Register the error message id while the part is mounted and expose it only while the control is invalid, so `aria-describedby` follows `validationState` in the same flush instead of through an effect relay (`EFFECT_RELAY_TEAR` dev diagnostic).
