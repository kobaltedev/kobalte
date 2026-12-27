---
"@kobalte/core": patch
---

Menubar arrow-key navigation skips disabled triggers so their menus do not open. The open menu keeps focus when there is no other menu to move to, and changing the `value` of a `Menubar.Menu` no longer leaves the old value in the navigation order.
