# Oracle analysis: typeahead and numeric stepping

Findings from exploring Kobalte with [`@tanstack/oracles`](https://tanstack.com/blog/introducing-tanstack-oracles). Each finding comes from a probe: a small script that calls the real code with chosen inputs. Every finding below was reproduced through a public component (`Listbox`, `NumberField`, `Slider`) under the repository's own Vitest + jsdom setup, except where noted.

No production code changes yet. The plan is oracle first: for each finding confirmed as a bug, write a property-based oracle that fails on it, then make the fix and show the oracle pass.

## Summary

| #   | Area              | Finding                                                                                 | Likely source                                                                                        | Prior art                                                                                 |
| --- | ----------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1   | Typeahead         | A multi-letter search moves focus off an item that still matches                        | `packages/core/src/list/list-keyboard-delegate.ts:144-145`                                           | React Aria fixed it upstream (#10006). Radix, Zag, Headless UI and Chromium never had it. |
| 2   | Typeahead         | A Space press with no active search swallows the next letter for 500 ms                 | `packages/core/src/selection/create-type-select.ts:56-61`                                            | React Aria fixed it upstream (#8497). Headless UI and Chromium ignore Space here.         |
| 3   | NumberField       | ArrowUp / increment _lowers_ the value when `maxValue` is not a whole number of steps   | `packages/core/src/number-field/number-field-root.tsx:375-409` with `number-field-input.tsx:173-175` | The HTML spec forbids it. React Aria and Zag avoid it.                                    |
| 4   | NumberField       | `maxValue={0}` (and `minValue={0}`) is ignored when formatting on blur                  | `packages/core/src/number-field/number-field-root.tsx:350-353`                                       | React Aria and Zag treat 0 as a limit.                                                    |
| 5   | `snapValueToStep` | Snapped values can land one step _above_ `max` when max sits just under a step boundary | `packages/utils/src/number.ts:65` and `:68`                                                          | React Stately has the same code (still unfixed). Zag fixed it (#3562).                    |

Also noted, not yet shown through a component:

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

## Open questions for review

For each of 1–5: is it a bug, or intended? Once decided, the next step is to propose the oracle laws (one oracle for typeahead, one for step snapping and NumberField stepping), build them so they fail on the unchanged code, then fix.

## Method notes

- Prior-art rows come from reading each library's source at its latest commit on the default branch (React Spectrum `944367b8`, Radix `25b1c1f2`, Zag `d722f29f`, Headless UI `eea57cf4`), from Chromium `main`, and from the WHATWG HTML spec. Other libraries' code was read, not run.
- Base UI / MUI were not checked.
