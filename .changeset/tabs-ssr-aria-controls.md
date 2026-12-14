---
"@kobalte/core": patch
---

Tabs, Accordion, Collapsible: set the ARIA links between triggers and their content in server-rendered HTML. `Tabs.Trigger` and `Collapsible.Trigger` (and so `Accordion.Trigger`) now render `aria-controls` on the selected or open trigger, and `Accordion.Content` renders `aria-labelledby`, before the client hydrates. They fall back to the default generated ids until the parts register their real ids, as `Tabs.Content` already did for `aria-labelledby`. The fallback also applies on the client: a selected or open trigger whose content part is never rendered (for example navigation-style Tabs that render a router outlet instead of `Tabs.Content`) now points `aria-controls` at the default content id, where it previously left the attribute off.
