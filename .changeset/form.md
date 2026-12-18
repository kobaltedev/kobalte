---
"@kobalte/core": minor
---

Add `Field`, `Fieldset`, and `Form`:

- **`Field`** (`@kobalte/core/field`): connects a label, description, error message, and native/custom validity to any native or third-party form control (`Field.Control`). `Field.ErrorMessage` supports a `match` prop for native constraint messages and custom constraint functions, and `Field.Validity` exposes reactive native validity state.
- **`Fieldset`** (`@kobalte/core/fieldset`): groups related form controls under a common `Fieldset.Legend`, propagates `disabled` state to nested fieldsets and every descendant Kobalte form control, and links `Fieldset.Description` and `Fieldset.ErrorMessage` via `aria-describedby`.
- **`Form`** (`@kobalte/core/form`): a native `<form>` that distributes server errors (`validationErrors`) to every Kobalte form control by `name`, runs `"native"` or `"aria"` constraint validation, clears a field's server error when its value changes or on reset/resubmit, and focuses the first invalid control on failed submission.
