---
"@kobalte/core": patch
---

Call `onChangeEnd` on blur after `Home` or `End` changes a `Slider` thumb value.

Ending a drag now also clears a pending keyboard change, so changing a thumb with the arrow keys, then dragging, then blurring no longer calls `onChangeEnd` twice.
