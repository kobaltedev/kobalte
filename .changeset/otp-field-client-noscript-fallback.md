---
"@kobalte/core": patch
---

`OTPField.Input` no longer injects an active `<style>` element inside `<noscript>` during client-side rendering, so the no-JS fallback stylesheet no longer covers the OTP slots, focus ring, or digits in JavaScript-enabled browsers while SSR output preserves the `<noscript>` fallback and hydration parity.
