---
"@kobalte/core": patch
---

In RTL locales, the first `Rating.Item` now has the value 1, as in LTR, instead of the highest one. Hovering, clicking, tapping and the arrow keys now agree on the item they select. Without `dir="rtl"` on the page, this makes the leftmost item 1 instead of the highest value.

Half values and ArrowLeft/ArrowRight now follow the `dir` attribute when there is one, instead of only the locale. ArrowUp always lowers the value and ArrowDown always raises it, as documented.
