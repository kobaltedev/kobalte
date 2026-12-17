---
"@kobalte/core": patch
---

Avoid `NaN` percentages in `Progress` and `Meter` when `minValue` equals `maxValue`. Equal bounds are now treated as complete (`100%`), so value labels, `aria-valuetext`, and fill CSS variables stay finite.
