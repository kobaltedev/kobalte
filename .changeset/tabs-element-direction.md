---
"@kobalte/core": patch
---

Tabs: horizontal arrow keys and `Tabs.Indicator` now follow the `dir` attribute on the tab list or its nearest ancestor, so `ArrowRight` moves focus to the visually next tab in a `dir="rtl"` layout even when the locale is left-to-right. Without a `dir` attribute (or with `dir="auto"`), Tabs still uses the locale's direction from `I18nProvider`.
