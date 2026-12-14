---
"@kobalte/core": patch
---

FileField: `FileField.Dropzone` is now a plain drop region. It no longer renders `role="button"`, `tabindex="0"` or the hard-coded English `aria-label="dropzone"`, so the documented anatomy (a `FileField.Trigger` inside the dropzone) no longer nests one button inside another or adds a second tab stop for the same action. Clicking the dropzone still opens the file dialog. A dropzone with no trigger inside can opt back in by passing `role`, `tabindex` and a translated `aria-label`; it then opens the file dialog on Enter and Space when focused (Space no longer scrolls the page), and gets `aria-disabled` when the field is disabled. Without a `role`, the dropzone no longer sets `aria-disabled`.

The dropzone's Enter/Space handler now ignores keys that bubble from nested elements, so activating the nested trigger with the keyboard no longer asks for the file dialog twice. `allowDragAndDrop={false}` is now respected: dragover is no longer cancelled and dropped files are no longer added.
