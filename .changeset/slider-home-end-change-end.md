---
"@kobalte/core": patch
---

Call `onChangeEnd` on blur after `Home` or `End` changes a `Slider` thumb value.

`onChangeEnd` now also receives the new value when a thumb blurs right after an arrow key, `PageUp` or `PageDown` press, before the update commits, and still fires if the slider unmounts before that update commits.

Ending a drag now also clears a pending keyboard change, so changing a thumb with the arrow keys, then dragging, then blurring no longer calls `onChangeEnd` twice.
