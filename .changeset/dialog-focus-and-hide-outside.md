---
"@kobalte/core": patch
---

fix(dialog): restore focus correctly when no Dialog.Trigger exists (#768)

`DialogContent.onCloseAutoFocus` unconditionally called `e.preventDefault()` in modal mode even when `triggerRef()` was `undefined`, leaving focus on `<body>` after close. Same issue in `PopoverContent`, `SelectContent`, and `ComboboxContent`. The fix only calls `preventDefault()` + `.focus()` when a trigger element exists; otherwise `createFocusTrap` falls back to `originalFocusedElement`.

Also fixes a regression: modal `Popover` with a right-click outside now correctly suppresses autofocus (matching the previous behaviour on `main`).

fix(dismissable-layer): portalled child overlays inside a modal dialog/popover are no longer aria-hidden (#766)

`createHideOutside` only included the component's own content element as a target. Portalled `Select`/`Popover` content rendered outside the dialog's DOM subtree was incorrectly hidden by `ariaHideOutside`. `DismissableLayer` now exposes a reactive nested-layers accessor via `_onNestedLayersRef`. Each content component creates a stable signal/memo pair and includes `layerNestedLayers()` in its `createHideOutside` targets so portalled child layers remain visible to screen readers.
