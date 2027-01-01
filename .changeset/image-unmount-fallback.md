---
"@kobalte/core": patch
---

`Image.Fallback` now shows again when a loaded `Image.Img` is removed, for example with `<Show when={src()}>`. Before, neither of them was rendered.
