---
"@kobalte/core": patch
---

`NavigationMenu` closes as soon as an item with `closeOnSelect` is selected, instead of waiting for the pointer to leave it. Selecting an item with the keyboard now closes it too.
