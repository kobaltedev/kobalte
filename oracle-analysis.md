# Oracle analysis: typeahead and numeric stepping

Findings from exploring Kobalte with [`@tanstack/oracles`](https://tanstack.com/blog/introducing-tanstack-oracles). Each finding comes from a probe: a small script that calls the real code with chosen inputs. Every finding below was reproduced through a public component (`Listbox`, `NumberField`, `Slider`) under the repository's own Vitest + jsdom setup, except where noted.

All findings below were confirmed as bugs and are fixed on this branch, oracle first: each fix went in only after a property-based oracle failed on the unchanged code, and the same oracle passes on the fix. See [Oracles, laws and fixes](#oracles-laws-and-fixes) for the laws, the fixes, two further bugs the oracles found, the gap-check results and the open questions.

## Summary

| #   | Area              | Finding                                                                                 | Likely source                                                                                        | Prior art                                                                                 |
| --- | ----------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1   | Typeahead         | A multi-letter search moves focus off an item that still matches                        | `packages/core/src/list/list-keyboard-delegate.ts:144-145`                                           | React Aria fixed it upstream (#10006). Radix, Zag, Headless UI and Chromium never had it. |
| 2   | Typeahead         | A Space press with no active search swallows the next letter for 500 ms                 | `packages/core/src/selection/create-type-select.ts:56-61`                                            | React Aria fixed it upstream (#8497). Headless UI and Chromium ignore Space here.         |
| 3   | NumberField       | ArrowUp / increment _lowers_ the value when `maxValue` is not a whole number of steps   | `packages/core/src/number-field/number-field-root.tsx:375-409` with `number-field-input.tsx:173-175` | The HTML spec forbids it. React Aria and Zag avoid it.                                    |
| 4   | NumberField       | `maxValue={0}` (and `minValue={0}`) is ignored when formatting on blur                  | `packages/core/src/number-field/number-field-root.tsx:350-353`                                       | React Aria and Zag treat 0 as a limit.                                                    |
| 5   | `snapValueToStep` | Snapped values can land one step _above_ `max` when max sits just under a step boundary | `packages/utils/src/number.ts:65` and `:68`                                                          | React Stately has the same code (still unfixed). Zag fixed it (#3562).                    |

Also noted in the first pass (finding 6 has since been shown through NumberField too, as `aria-valuenow="-10.809999999999999"` after ArrowUp from -17.81 with step 7):

- **6. `snapValueToStep` floating-point noise:** when `min` has more decimals than `step`, the result can carry float noise (`6.720000000000001`), and snapping it again gives a slightly different number. 10,772 of 183,084 random helper cases. The Slider and NumberField paths tried so far came out clean.
- **Design question, midpoint ties:** a value exactly halfway between two steps rounds down 152 times and up 222 times out of 374, depending on float noise. The JSDoc ("the closest valid step") doesn't settle which way it should go.

---

## 1. Typeahead: a multi-letter search moves focus off an item that still matches

**The class:** while typing quickly, each new character searches only items _after_ the focused one. If the focused item still matches the longer string, focus leaves it for a later match, or wraps around. Typing an item's exact name can leave focus on a different item.

```txt
Listbox [Bar, Barn, Bart], focus on Bar, type "bar"           → Barn → Bart → Bar   (bounces)
Listbox [Apple, Banana, Bandana], type "ban"                  → Banana → Bandana → Banana
[Bar, Barn, Bart], nothing focused (fresh Select), type "bar" → Bar → Barn → Bart   (expected: stay on Bar)
```

**Cause:** `getKeyForSearch` always starts at `this.getKeyBelow(fromKey)`, commented "Prevent from getting the same key twice". Only the repeated-letter cycling ("bbb" → next B item) needs the exclusive start.

**Authority:**

- `select.mdx:48`: "Typeahead to allow selecting options by typing text". The same promise appears for DropdownMenu, ContextMenu and NavigationMenu.
- The docs cite the [WAI-ARIA Listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/): "Type multiple characters in rapid succession: focus moves to the next item with a name that starts with the string of characters typed."

**Impact:** Listbox, Select (open and the closed-trigger typeahead), Combobox, and every Menu.

**Why tests miss it:** `listbox.test.tsx` "supports type to select" types only single letters.

**How often:**

- 465 of 4,646 multi-letter keystrokes over generated lists moved focus off a still-matching item.
- In 96 of 3,335 lists, typing an item's full name didn't land on it, even though it was the first item with that name.

**Prior art:**

| Library           | Behavior                                                                                                                                                                                                                                                             |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React Aria        | Changed in [#10006](https://github.com/adobe/react-spectrum/pull/10006) (Oct 2026): searches run from `startKey`, the item focused when the search _started_, and repeated characters cycle. Follow-up [#11057](https://github.com/adobe/react-spectrum/pull/11057). |
| Radix             | `findNextItem` excludes the current item only when the normalized search is one character. Its comment says "we don't want focus to move if the current item still matches" (`packages/react/select/src/select.tsx`).                                                |
| Zag / Ark         | `getByText` filters out the current item only when `text.length === 1` (`packages/utilities/dom-query/src/searchable.ts`).                                                                                                                                           |
| Headless UI       | Once searching, `offset = 0`, so the search includes the active option (`listbox-machine.ts`, `ActionTypes.Search`).                                                                                                                                                 |
| Native `<select>` | Chromium `TypeAhead::HandleEvent` sets `search_start_offset = 0` once the buffer is longer than one character (`third_party/blink/renderer/core/html/forms/type_ahead.cc`).                                                                                          |

## 2. Typeahead: a Space press swallows the next letter

**The class:** with no search active, Space toggles the focused item's selection. It's also appended to the search buffer, so a letter typed within 500 ms searches for `" c"` and matches nothing.

```txt
Listbox [Apple, Banana, Cherry], focus Apple: Space, then "c" quickly → Apple → Apple   (expected Cherry)
same, waiting 600 ms between Space and "c"                           → Apple → Cherry
```

**Authority:** the code's own comment (`create-type-select.ts:52-55`) says that with an empty search, Space "should cycle through the selection/deselection of the focused item". In other words, it isn't meant to be part of the search, but line 61 appends it anyway.

**How often:** in 915 of 2,000 generated lists, the letter after a Space never reached an item starting with it. That's essentially every case where focus needed to move.

**Prior art:**

| Library           | Behavior                                                                                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React Aria        | Fixed in [#8497](https://github.com/adobe/react-spectrum/pull/8497) ("Select typeahead spaces"): `onKeyDown` returns early when `search.length === 0 && character === ' '`. |
| Headless UI       | Space with an empty search falls through to select, and only joins the search while one is active (`listbox.tsx`, `handleKeyDown`).                                         |
| Native `<select>` | Space is typeahead only during an active session; otherwise it opens the popup (`select_type.cc`, `HasActiveSession`).                                                      |
| Radix Select      | The content `onKeyDown` passes any one-character key, Space included, to `handleTypeaheadSearch`, so it appears to share this behavior (read from source, not run).         |

## 3. NumberField: ArrowUp lowers the value at an off-grid max

**The class:** when the value sits at `maxValue` and `maxValue` isn't on the step grid, ArrowUp (and the increment trigger, which uses the same `varyValue`) snaps _down_ to the last grid point.

```tsx
<NumberField minValue={0} maxValue={10} step={3} />  // End → 10, then ArrowUp → 9
<NumberField minValue={0} maxValue={1} step={0.3} /> // End → 1,  then ArrowUp → 0.9
```

**Authority:** `number-field.mdx:40`: "Follows the WAI ARIA Spinbutton design pattern". In that pattern, Up Arrow "increases the value".

**How often:** 90 of 210 min/max/step combinations went down after End then ArrowUp. That's essentially every field whose max is off the grid.

**Prior art:**

| Library                | Behavior                                                                                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HTML spec (`stepUp()`) | "If … the method invoked was the stepUp() method and value is less than valueBeforeStepping, then return." The spec's example is `<input type=number value=1 max=0>`. |
| React Aria             | Same `safeNextStep` logic, but `incrementToMax` snaps max onto the grid (End → 9), commit snaps typed values, and `canIncrement` turns false at the top.              |
| Zag / Ark              | `increment` computes `clampValue(value + step, min, max)`, so ArrowUp at 10 stays 10.                                                                                 |

## 4. NumberField: a limit of `0` is ignored on blur

**The class:** `format()` clamps with `if (context.maxValue())` and `if (context.minValue())`, so `0` reads as "no limit".

```tsx
<NumberField maxValue={0} />                 // type 5, blur → "5" (expected "0")
<NumberField minValue={-10} maxValue={0} />  // type 5, blur → "5"
<NumberField maxValue={1} />                 // type 5, blur → "1" (control)
```

**Authority:** `number-field.mdx:342`: `maxValue` is "The largest value allowed in the number field".

**Note:** with `minValue >= 0` the input already filters out `-`, so typing can't reach the `minValue={0}` half of this. It may still be reachable by pasting or through a controlled value.

**Prior art:** React Aria commits through `snapValueToStep`, which checks `isNaN(max)`. Zag's range check uses `vmax == null`. Both treat 0 as a real limit.

## 5. `snapValueToStep` can land above `max`

**The class:** when `max - min` falls just short of a whole number of steps (closer than the step's decimal precision), the step count is rounded _up_ before the floor, so the snap lands one step past max.

```ts
snapValueToStep(100, 0, 12.49, 2.5)    // 12.5
snapValueToStep(1e6, 0, 0.1999, 0.1)   // 0.2
<NumberField maxValue={12.49} step={2.5} defaultValue={10} /> // ArrowUp → 12.5
<Slider maxValue={12.49} step={2.5} defaultValue={[10]} />    // ArrowRight → aria-valuenow=12.5, native input 12.49
```

**Cause:** `min + Math.floor(roundToStepPrecision((max - min) / step, step)) * step`. The quotient 4.996 is rounded to 5.00 before `Math.floor`.

**Authority:**

- `number-field.mdx:342`: "The largest value allowed".
- `slider.mdx:661`: "The maximum slider value".
- The helper's own JSDoc: "forces it to the closest min/max if it's outside".

**Impact:**

- Screen readers announce a value above max.
- Forms and `onChange` receive an out-of-range value.
- Slider's ARIA value and its native input disagree.

**How often:**

- NumberField: 28 of 197 fields whose max sat 0.01 under a step went over max.
- The helper alone: 1,628 of 5,614 targeted cases. It never happened in 183,084 cases with random two-decimal limits, so the class is narrow but deterministic.

**Prior art:**

| Library                      | Behavior                                                                                                                                                                                  |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React Stately (current main) | `packages/react-stately/src/utils/number.ts` `snapValueToStep` is identical to ours (diffed), so it has the same overshoot. Worth reporting upstream.                                     |
| Zag / Ark                    | Fixed in [#3562](https://github.com/chakra-ui/zag/pull/3562) (Nov 2026): `stepsInRange = floor((round(max*scale) - round(min*scale)) / round(step*scale))` using scaled integers.         |
| Radix Slider                 | Snaps, then hard-clamps to `[min, max]`.                                                                                                                                                  |
| HTML spec                    | A value past max becomes "the largest value that, when subtracted from the step base, is an integral multiple of the allowed value step, and that is less than or equal to that maximum". |

## What held

- Repeated-letter typeahead cycles through matches, wraps, and skips disabled items and section headers.
- Matching ignores case and accents (`"E"` finds `"éclair"`).
- Spaces inside names work during an active search.
- `snapValueToStep` results always stayed in `[min, max]` (apart from #5), always landed on the `min + k·step` grid, and were the nearest step whenever the value wasn't an exact midpoint.
- Non-zero NumberField limits clamp correctly on blur.

## Oracles, laws and fixes

All laws below were approved by David Di Biase (GitHub davedbase) on 2026-12-05 and 2026-12-06; the approvals are recorded in each law's `authority`.

### Oracle files

| File                                                              | Owns                                                                     | Drives                                                                                                                  |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `packages/core/src/selection/typeahead.oracle.tsx`                | `ListKeyboardDelegate.getKeyForSearch`, `createTypeSelect`               | A real `Listbox`: keys with fake timers, single and multiple selection, sections, disabled options, `disallowTypeAhead` |
| `packages/utils/src/number.oracle.ts`                             | `snapValueToStep`                                                        | The helper directly                                                                                                     |
| `packages/core/src/number-field/number-field-stepping.oracle.tsx` | `varyValue`, `format`, `handleDecimalOperation`, the input's `onKeyDown` | A real `NumberField`: arrow, page, Home and End keys, the increment/decrement buttons, typing, blur                     |

They are named `*.oracle.{ts,tsx}`, so the packages' own `vitest run` does not pick them up; each package has a `vitest.oracle.config.ts`. `pnpm test:oracle` runs them all (about 6 s), and CI runs it as its own step in `test.yml`, without retries: besides the fixed seeds, each run tries a fresh random seed, and a failure prints the counterexample and the command that replays it. To gap-check one, run from the repository root:

```sh
VITE_CONFIG_NATIVE_IGNORE_WARNING=true pnpm exec oracle-gaps --package packages/core \
  --source src/list/list-keyboard-delegate.ts,src/selection/create-type-select.ts \
  --config vitest.oracle.config.ts --seed 20261205
```

`@tanstack/oracles` and `fast-check` are added as root dev dependencies.

### Laws

**Typeahead (oracle A)**

- **A1 first letter:** a letter typed with no search active moves focus to the next enabled option after the focused one that starts with it, wrapping; no match, no move.
- **A2 longer search keeps a match:** a search of two or more keys (not all the same letter) keeps focus on the focused option while it still matches; otherwise it moves to the next match after it, wrapping. _(Finding 1)_
- **A3 repeated letter cycles:** each press of a repeated letter moves to the next option starting with it, wrapping.
- **A4 Space outside a search:** a Space with no search active leaves the search empty, so the next letter is a first letter. _(Finding 2)_
- **A5 focus is an option:** focus is always on an enabled option, and no key throws.
- **A6 Space inside a search keeps the selection:** in single and multiple selection. _(Finding 7)_
- **A7 typeahead off:** with `disallowTypeAhead`, no key moves focus.
- **A8 non-text keys:** Ctrl/Meta chords and named keys (Shift, F2, …) neither move focus nor change the search.

**Step snapping and NumberField (oracle B)**

- **B1 in range:** `snapValueToStep` returns a value in `[min, max]`; a NumberField's value after every key press, button press or blur is in `[minValue, maxValue]`, including limits of 0. Only clearing the field, or committing text it refuses, may leave it empty. _(Findings 4, 5)_
- **B2 nearest step:** away from exact midpoints, `snapValueToStep` returns the nearest grid point `min + k·step` in range, as the exact decimal. _(Findings 5, 6, 8)_
- **B3 direction:** from a value in range, up actions never lower the value and down actions never raise it; at the limit it stays. _(Finding 3)_ Narrowed on 2026-12-06 to values in range: when a typed value is outside the range, B1 wins and a step brings it back inside, as in React Aria and Zag.
- **B4 step size and ends:** from a value on the grid with a whole step to spare, arrows and buttons move exactly `step`; from the `largeStep` grid, page keys move exactly `largeStep`; Home and End set `minValue` and `maxValue`.
- **B5 no throw.**

### Further bugs the oracles found

- **7. Typeahead: a Space typed during a search selects the focused option**, in single and multiple selection. The key reaches the option's own Enter/Space handler before the list's typeahead. Shrunk counterexample: options `[a]`, type `á`, Space → `a` is selected. React Aria handles typeahead in the capture phase; Radix's item checks for an active search; Headless UI sends the Space to the search.
- **8. `snapValueToStep`: a `min` with more decimals than `step` is rounded away.** The final `roundToStepPrecision` rounds to the step's decimals, so `snapValueToStep(-19.46, 8.8437, 38.08, 2.5)` returns `8.84`, below min and off the grid. In 300,000 random helper cases with up to four decimals in min, this class accounted for about 68,000 failures; it never occurs when min has no more decimals than step. The same oracle also showed the mirror of finding 5, one step _short_ of an on-grid max (`(25.54, -16.9, -9.9, 7)` → `-16.9`), and float noise above max (`0.3000000000000007` for max `0.3`).

### Fixes

| Finding | Fix                                                                                                                                                                                                                                                                  |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | `create-type-select.ts`: a longer search starts at the focused option, so it stays while it matches; a first letter starts after it.                                                                                                                                 |
| 2       | `create-type-select.ts`: a Space with an empty search returns before touching the search.                                                                                                                                                                            |
| 7       | `create-selectable-collection.ts`: typeahead listens for `keydown` in the capture phase on the collection element, before the focused item. `isTypeAheadActive` (returned but never read) is removed.                                                                |
| 5, 6, 8 | `utils/src/number.ts`: `snapValueToStep` counts in whole units of the finest decimal among step, min and max and returns `(min + k·step) / scale` exactly, the approach Zag took in #3562. Midpoints still round away from min (or from 0 without a min), as before. |
| 4       | `number-field-root.tsx` `format()`: clamps with `!= null` checks, so a limit of 0 is a limit.                                                                                                                                                                        |
| 3       | `number-field-root.tsx` `varyValue()`: from a value in range, a step that would move the wrong way leaves the value as it is, like HTML `stepUp()`/`stepDown()`.                                                                                                     |

`list-keyboard-delegate.ts`: a redundant `if (item)` guard is removed; the gap check showed it could never be false.

### Verification

- Each oracle failed on the unchanged code under the law of its finding (A2, A4, A6, B1, B2, B3, B4) and passes on the fixes: 129 tests in `packages/core`, 40 in `packages/utils`.
- Existing suites: Listbox, Select, Combobox, Menu, selection, list and TagsInput pass (174), as do NumberField, Slider and the color components (132). Typecheck and Biome are clean.
- The full `packages/core` suite passes (988). An earlier local run showed 5 Slider/ColorSlider drag tests failing depending on test-file order. The cause was a stale `packages/tests/dist` from before #832, whose `installPointerEvent()` set `PointerEvent` to `undefined` after its file, not this change. CI was unaffected because the root `pnpm test` rebuilds `@kobalte/tests` first. `packages/core/vite.config.ts` now resolves `@kobalte/tests` to its source, as it already did for `@kobalte/utils`, so a stale build can't affect local runs. Checked by deliberately breaking `dist`: the suite still passes 988/988.

### Gap checks

| Oracle            | Mutants         | Gaps        | What the remaining gaps are                                                                                                                                                                                                                                                                        |
| ----------------- | --------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typeahead         | 157             | 6 (from 24) | Delegates without a collator or `getKeyForSearch` (outside the oracle, by decision); `getKeyBelow` returning section headers (arrow-key navigation, a future oracle); `onTypeSelect` (Select's closed trigger, a separate spot); one equivalent mutant; Space's `preventDefault` (open question 2) |
| `snapValueToStep` | 56              | 5 (from 17) | Equivalent mutants: comparisons whose operands can never be equal, and the integer-tolerance edge                                                                                                                                                                                                  |
| NumberField       | 374 (121 owned) | 51          | Off-grid starts (open question 1); keys' `preventDefault` (open question 2); hidden form input (open question 3); modifier keys, `format={false}` and fields without limits (stated limits); equivalent mutants in `handleDecimalOperation`, now redundant behind the exact snap                   |

### Open questions

1. **Off-grid start:** from a value between grid points (3.5 with step 1), should ArrowUp go to the nearest grid point above (4, as HTML `stepUp()` snaps to the step base, and as the code does today)? As a law it would close 5 NumberField gaps.
2. **`preventDefault`:** should a law judge that a Space during a search, and NumberField's arrow, page, Home and End keys, don't scroll the page? The driver can observe it.
3. **Hidden form input:** should B1 also judge the value NumberField submits with a form?
4. **Still undecided from the first pass:** the midpoint tie direction; whether `bb` should match an option named `Bbq` or cycle to the next `B` option; whether End at an off-grid max goes to max (today) or to the last grid point under it (React Aria).

## Method notes

- Prior-art rows come from reading each library's source at its latest commit on the default branch (React Spectrum `944367b8`, Radix `25b1c1f2`, Zag `d722f29f`, Headless UI `eea57cf4`), from Chromium `main`, and from the WHATWG HTML spec. Other libraries' code was read, not run.
- Base UI / MUI were not checked.
