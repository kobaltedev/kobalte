---
"@kobalte/core": patch
---

Fix typeahead in `Select`, `Listbox`, `Menu` and other selectable collections (#862):
- Multi-letter searches now start at the currently focused (or selected) item instead of skipping past it on every keystroke, while repeated single-letter searches still cycle through matches.
- A Space typed mid-search is intercepted in the capture phase on collections (and respected on a closed `Select.Trigger`) so it extends the search instead of selecting the focused item or opening the listbox.
- A Space pressed with no active search no longer starts a search that interferes with the next typed letter.
- Closed `Select.Trigger` typeahead now replaces selection instead of toggling, searches from the selected option, respects `disallowTypeAhead`, and is disabled in `multiple` mode.
