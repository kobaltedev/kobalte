---
"@kobalte/core": patch
"@kobalte/utils": patch
---

Reduce per-entrypoint bundle size and clean up unused dependencies:

- Replace `export *` in `primitives/index.ts` and internal barrel/namespace imports across `primitives`, `i18n`, and component modules with direct leaf imports so components no longer transitively pull in unrelated primitives, `@internationalized/number`, or `@solid-primitives/i18n`.
- Drop `@solid-primitives/keyboard` (replaced with a direct `Escape` `keydown` listener in `DismissableLayer`), `@solid-primitives/refs`, and `@solid-primitives/upload` (exporting the `UploadFile` interface directly from `file-field`) from `@kobalte/core`, and remove 7 unused `@solid-primitives/*` dependencies from `@kobalte/utils`.
- Fix `AlertDialog` mutating the shared `DialogRoot` function via `Object.assign`, preventing `AlertDialog` and `Dialog` from clobbering each other's subcomponents when both are imported.
- Clean up `tsdown.config.ts` and `package.json` (drop the unreachable bare `@kobalte/core` root entry — `src/index.tsx`, `dist/index.js`, and `main`/`module`/`types` fields — dead `process.env.NODE_ENV` define, and duplicate `clean`), guard `Resizable.Panel` warnings with `isDev`, deduplicate the safe-area polygon helper, and hoist static allocations.
