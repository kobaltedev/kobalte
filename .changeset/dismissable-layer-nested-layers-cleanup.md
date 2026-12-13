---
"@kobalte/core": patch
---

DismissableLayer: hand nested child layers to the owning content directly instead of through an effect, and clear them when the layer unmounts, so a closed Dialog, Popover, Select or Combobox no longer holds detached child elements.
