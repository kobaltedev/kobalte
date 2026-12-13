---
"@kobalte/core": patch
---

Work with Solid 2.0.5:

- Solid 2.0.5 throws `REACTIVE_WRITE_IN_OWNED_SCOPE` in development for a signal write inside `onCleanup`. Menu's menubar unregistration, DismissableLayer's nested-layer cleanup and form-control registration with a `FormValidationContext` now run their teardown in an `onSettled` cleanup instead.
- FileField: `onFileChange` after a delete no longer includes the deleted file. Solid 2.0.5 store writes aren't visible until the next flush.
- NumberField: with `@internationalized/number` 3.6.10, typing `.` in a locale whose decimal separator is `,` (fr-FR, ru, pl and others) no longer counts as a decimal point. `"1.5"` now parses as `NaN` there instead of 1.5.
