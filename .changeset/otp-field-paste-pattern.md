---
"@kobalte/core": patch
---

Pasting a code with separators like `AB1-2CD` into `OTPField.Input` now also works with a `pattern` such as `^[a-zA-Z0-9]*$`. Before, the separators were only removed for digits, and the whole paste was refused.
