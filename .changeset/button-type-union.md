---
"@kobalte/core": patch
---

Type the `type` prop of `Button`, and of the triggers built on it, as the native button types instead of `string` when it renders a `<button>`.

Passing a plain `string` as `type` is now a type error; use one of the native button types.
