---
"@kobalte/core": patch
---

HoverCard: add the document `pointermove` listener directly in the open effect instead of calling `createEventListener` there, which threw `[PRIMITIVE_IN_EFFECT_CALLBACK]` and halted reactivity when a hover card opened.
