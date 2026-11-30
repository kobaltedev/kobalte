---
"@kobalte/core": minor
---

Add `Form`: a native `<form>` that distributes server errors (`validationErrors`) to every Kobalte form control by `name`, runs native or aria constraint validation, clears a field's server error when its value changes, and focuses the first invalid control when a submission fails. `Field.ErrorMessage` gains a `match` prop for native constraint messages (and custom constraints), and the new `Field.Validity` part renders the field's native validity. Form control contexts now expose `errors()`.
