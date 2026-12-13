---
"@kobalte/core": patch
---

OTPField: link `OTPField.Input` to `OTPField.Label`, `OTPField.Description` and `OTPField.ErrorMessage`. The input now has an `id` and `aria-labelledby` / `aria-describedby`, so it gets an accessible name and its description and error message are announced.
