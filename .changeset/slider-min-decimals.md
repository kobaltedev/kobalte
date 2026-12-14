---
"@kobalte/utils": patch
---

`snapValueToStep` keeps the decimals of `min`, so a slider with `minValue={0.125}` and `step={0.5}` steps to 0.625 instead of 0.63.
