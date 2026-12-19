---
"@kobalte/core": minor
---

New `Command` component, a cmdk-style command menu (`Root`, `Input`, `List`, `Empty`, `Loading`, `Group`, `Item`, `Separator`, `Dialog`): items filtered and sorted by score as the user types (locale-aware default filter built on `createFilter`, custom `filter`, or `shouldFilter={false}` for server-side lists), item `value`/`keywords`/`onSelect`, groups hidden when nothing matches, controlled `value` and `search`, `loop`, arrow/Home/End/Enter and ctrl+n/j/p/k vim bindings, combobox/listbox ARIA with focus kept in the input, a `translations` prop (`COMMAND_INTL_TRANSLATIONS`) for the default labels, and `data-highlighted` on the highlighted item (cmdk calls it `data-selected`).
