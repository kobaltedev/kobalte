---
"@kobalte/core": patch
"@kobalte/utils": patch
---

Performance and resource-cleanup improvements:
- Cache `Intl` formatters (`DateTimeFormat`, `NumberFormat`, `Collator`) and locale metadata.
- Gate global event listeners to active interactions (`Drawer`, `Tooltip`, `HoverCard`, `NavigationMenu`, `OTPField`) and mark scroll/resize/move listeners passive where safe.
- Eliminate per-frame drag layout thrashing (`Slider`, `ColorArea`, `ColorSlider`) and redundant gradient rebuilds.
- Optimize `@kobalte/utils` hot paths (`snapValueToStep`, `resizable-lib`).

Observable behavior & bug fixes included:
- `Toast.Root`: skip firing `onResume` on initial mount, decouple open/duration effect from `isPaused`, clear close timers on unmount, and throttle `Toast.ProgressFill` update intervals.
- `Checkbox`: move the form-reset listener from `Checkbox.Input` to `Checkbox.Root`.
- `FileField`: revoke object URLs created for file previews on replacement and cleanup.
- `ColorArea`: fix thumb position calculation from `(v - min) / max - min` to `(v - min) / (max - min)`.
- `Calendar`: reuse `Calendar.Root`'s `visibleRangeDescription` in `Calendar.Heading` and `Calendar.Grid` when the displayed range matches.
