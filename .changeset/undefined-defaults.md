---
"@kobalte/core": patch
---

Keep the default of a prop passed as `undefined`, e.g. by a wrapper which forwards an optional prop. Before, `Popover`, `Tooltip`, `Resizable`, `ColorArea`, `ColorSlider` and `ColorWheel` could throw, `Slider` and `Meter` could compute `NaN`, and `id={undefined}` gave the parts of many components the same `undefined-…` ids.
