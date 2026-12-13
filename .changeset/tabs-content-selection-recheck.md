---
"@kobalte/core": patch
---

Tabs.Content: re-check a `forceMount` panel's `tabindex` on selection from a separate effect, so switching tabs no longer relays the selection through the observer effect (`EFFECT_RELAY_TEAR`).
