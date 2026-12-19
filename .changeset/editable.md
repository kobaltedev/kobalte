---
"@kobalte/core": minor
---

Add the `Editable` component: click-to-edit inline text that shows a preview and switches to an input in place. Entering edit mode is configurable through `activationMode` (`focus`, `click`, `dblclick` or `none`), and submitting through `submitMode` (`enter`, `blur`, `both` or `none`); Escape or `Editable.CancelTrigger` reverts the edit. It supports controlled and uncontrolled `value` and `edit` state, `Editable.EditTrigger`/`SubmitTrigger`/`CancelTrigger` buttons, a placeholder, and the form control parts (label, description, error message, validation, disabled, read only and native form submission).
