---
"@kobalte/core": minor
---

Progress: add circular progress parts. `Progress.Circle` renders an `svg` (with `size` and `thickness` props) that hosts `Progress.CircleTrack`, the full ring, and `Progress.CircleRange`, the stroke-dashed arc that shows the current value starting at 12 o'clock and a fixed partial arc when indeterminate. The parts expose `--kb-progress-circle-*` CSS variables and the same `data-progress`/`data-indeterminate` attributes as the other Progress parts.
