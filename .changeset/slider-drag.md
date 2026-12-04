---
"@kobalte/core": patch
---

Fix dragging in `Slider`, `ColorSlider` and `ColorArea`. A drag reported each move to `onChange` twice, the second time with the value from before the move, which reverted a controlled slider or area. `ColorSlider` also rebuilt its slider on every change, so a drag stopped after the first move. `onChangeEnd` now fires when a drag ends, and pressing a thumb no longer calls `onChange` with an unchanged value.
