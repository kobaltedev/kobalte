---
"@kobalte/core": patch
---

Slider, ColorSlider, ColorWheel and Select accessibility fixes:

- `Slider.Input`, `ColorSlider.Input` and `ColorWheel.Input` are now hidden from everyone (`hidden`, `aria-hidden="true"`, `tabindex="-1"`) and no longer repeat the thumb's ARIA attributes. The native range input nested in the `role="slider"` thumb used to be only visually hidden, so assistive technology saw two sliders with the same name and axe reported `nested-interactive`. Form submission and native `change` syncing are unchanged. The thumbs now carry `aria-disabled` and `aria-invalid` (and `aria-readonly` on `ColorWheel.Thumb`), which previously were only on the hidden input. Clicking `Slider.Label`, `ColorSlider.Label` or `ColorWheel.Label` (whose `for` targets the input) now moves focus to the thumb. Before, it focused the invisible input inside the thumb. (#811)
- `Select.Trigger` ignores key presses that come from focusable content nested inside it, such as a chip's remove button in a multi-select value. Enter/Space on such a button now activate it, where before the trigger cancelled the key and opened the listbox.
