---
"@kobalte/core": patch
---

Menu: take the trigger of a modal menu out of the tab order while the menu is open. The trigger sits inside the subtree the menu marks `aria-hidden`, so axe reported `aria-hidden-focus`.
