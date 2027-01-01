# Kobalte Benchmarks

Bundle size, runtime, memory and SSR/hydration for **Kobalte (`@kobalte/core` on Solid 2.0)** against four React 19 headless UI libraries. The harness is in [`benchmarks/`](./benchmarks); Solid 1.x libraries and Corvu are out of scope.

**In short:** an app built with Kobalte ships the least JavaScript in total, and its select handles arrow keys fastest. Kobalte is behind on dialog focus timing, bulk mounting, hydration, and the code it adds to an app that is otherwise empty.

## 1. What was measured

| Target | Package | Version |
| --- | --- | --- |
| Kobalte | `@kobalte/core` on `solid-js@2.0.6` | 2.2.0, built from `8c403a89` |
| Radix UI | `radix-ui` on `react@19.3.1` | 1.10.1 |
| Base UI | `@base-ui/react` on `react@19.3.1` | 1.10.0 |
| React Aria | `react-aria-components` on `react@19.3.1` | 1.23.0 |
| Headless UI | `@headlessui/react` on `react@19.3.1` | 2.2.10 |

Full run (`pnpm bench`) on 2027-01-01: Apple M1 Max, 64 GB, Node 26.5.0, Vite 8.4.2, Chromium 159.0.8154.6. Raw data, including CIs, p95 and layout counts, is in [`benchmarks/results/baseline.json`](./benchmarks/results/baseline.json).

| Scenario | What it does |
| --- | --- |
| `switch-1000` | Mounts 1,000 named switches in a form, toggles one, unmounts all |
| `dialog-1000-siblings` | Opens and closes a modal dialog on a page with 1,000 other elements |
| `select-500` | Opens a 500-option select, presses `ArrowDown` 20 times, commits with `Enter` |
| `composite-app` | Settings form with nine components; times the closed mount, SSR and hydration |

## 2. What the results say

Where Kobalte leads:

- **Total JavaScript.** Smallest in all four scenarios, 1.38× to 3.10× under the others. Most of that lead is Solid being smaller than React.
- **Arrow keys in a long select.** The DOM updates in 0.6 ms at 1× and 2.0 ms at 4×, ahead of all four. Painted frames tie with Base UI and Headless UI.
- **Toggling one switch among 1,000.** Tied for the fastest DOM update, with Radix and Base UI.

Where Kobalte trails, in rough order of user impact:

1. **Dialog focus.** At 1× the dialog takes 35 ms to open with focus inside, against about 7 ms for Radix, React Aria and Headless UI. Closing takes 31 ms to return focus, against 2.6 to 12 ms for the others. Kobalte waits three frames in both cases. At 4×, time to paint on open is a five-way tie, but closing is still the slowest.
2. **Code added to an empty app.** Kobalte adds the most in all four scenarios (12.2 KiB for a switch, against 4.8 to 11.8 KiB), because it pulls in Solid features an empty app doesn't use. An app that already uses them pays less.
3. **Mounting many instances.** 229 ms for 1,000 switches, against 152 ms for Base UI, and about 30 KiB of JS heap each, against 14 KiB. React Aria and Headless UI use more heap than Kobalte.
4. **Hydration.** The slowest median at both speeds (118 ms at 4×, against 72 to 101 ms), though the 4× interval overlaps React Aria's. SSR takes about twice as long as Radix and Base UI, and is faster than React Aria and Headless UI.
5. **Select open and close.** Opening reaches the DOM in 72 ms at 1×, the slowest median; Headless UI takes 23 ms. At 4×, closing takes 67 ms against 35 ms for Headless UI.
6. **Memory kept after closing a select.** About 6.5 MiB and 1,518 nodes stay referenced after the first close. It doesn't grow with reuse. Radix keeps 8.3 MiB, Base UI 6.2 MiB (by design, it hides its list rather than removing it), React Aria 2.7 MiB and Headless UI 2.0 MiB. In Kobalte the references are `listboxRef`/`contentRef` in `SelectBase` and the last positioner element in `PopperRoot`. A trial patch clearing both cut it to about 1.5 MB.

No library leaks: none gains nodes or listeners between cycles 128 and 384, and heap growth stays under 2 kB per cycle where a planted 10 kB leak reads 10.1 kB.

## 3. Results

Ratios are relative to Kobalte: above 1.00× means larger or slower than Kobalte.

### 3.1 Bundle size

#### Total App JS

Framework + library + scenario: what a page built only from this ships.

| Scenario | Kobalte (Solid 2.0) | Radix UI (React 19) | Base UI (React 19) | React Aria (React 19) | Headless UI (React 19) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Switch ×1,000 | 22.27 KiB br / 24.44 KiB gz | 63.08 KiB br / 73.07 KiB gz (2.83×) | 62.11 KiB br / 71.91 KiB gz (2.79×) | 69.11 KiB br / 79.86 KiB gz (3.10×) | 65.46 KiB br / 75.78 KiB gz (2.94×) |
| Dialog (1,000 siblings) | 34.13 KiB br / 37.52 KiB gz | 73.63 KiB br / 84.96 KiB gz (2.16×) | 75.67 KiB br / 87.13 KiB gz (2.22×) | 79.57 KiB br / 92.21 KiB gz (2.33×) | 70.25 KiB br / 81.19 KiB gz (2.06×) |
| Select (500 options) | 59.31 KiB br / 66.35 KiB gz | 88.03 KiB br / 101.36 KiB gz (1.48×) | 93.63 KiB br / 108.08 KiB gz (1.58×) | 102.40 KiB br / 120.69 KiB gz (1.73×) | 84.08 KiB br / 97.17 KiB gz (1.42×) |
| Composite App (9 components) | 70.81 KiB br / 80.88 KiB gz | 99.99 KiB br / 116.83 KiB gz (1.41×) | 114.27 KiB br / 133.28 KiB gz (1.61×) | 111.30 KiB br / 132.36 KiB gz (1.57×) | 97.55 KiB br / 113.81 KiB gz (1.38×) |

#### Added to an Empty App

Total minus an empty app on the same framework: what adopting the library costs a small app.

| Scenario | Kobalte (Solid 2.0) | Radix UI (React 19) | Base UI (React 19) | React Aria (React 19) | Headless UI (React 19) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Switch ×1,000 | 12.22 KiB br / 13.45 KiB gz | 5.76 KiB br / 6.57 KiB gz (0.47×) | 4.80 KiB br / 5.42 KiB gz (0.39×) | 11.79 KiB br / 13.36 KiB gz (0.97×) | 8.14 KiB br / 9.29 KiB gz (0.67×) |
| Dialog (1,000 siblings) | 24.08 KiB br / 26.53 KiB gz | 16.31 KiB br / 18.47 KiB gz (0.68×) | 18.35 KiB br / 20.64 KiB gz (0.76×) | 22.25 KiB br / 25.71 KiB gz (0.92×) | 12.93 KiB br / 14.70 KiB gz (0.54×) |
| Select (500 options) | 49.26 KiB br / 55.36 KiB gz | 30.71 KiB br / 34.87 KiB gz (0.62×) | 36.31 KiB br / 41.59 KiB gz (0.74×) | 45.08 KiB br / 54.20 KiB gz (0.92×) | 26.76 KiB br / 30.67 KiB gz (0.54×) |
| Composite App (9 components) | 60.75 KiB br / 69.89 KiB gz | 42.67 KiB br / 50.34 KiB gz (0.70×) | 56.95 KiB br / 66.79 KiB gz (0.94×) | 53.98 KiB br / 65.87 KiB gz (0.89×) | 40.23 KiB br / 47.31 KiB gz (0.66×) |

#### Library-Only JS

Framework packages external, fully minified. Assumes the app already ships every framework export the library uses, which favours Solid because its runtime tree-shakes and React's does not.

| Scenario | Kobalte (Solid 2.0) | Radix UI (React 19) | Base UI (React 19) | React Aria (React 19) | Headless UI (React 19) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Switch ×1,000 | 3.42 KiB br / 3.81 KiB gz | 6.16 KiB br / 6.82 KiB gz (1.80×) | 5.08 KiB br / 5.62 KiB gz (1.49×) | 12.38 KiB br / 13.67 KiB gz (3.63×) | 8.62 KiB br / 9.61 KiB gz (2.52×) |
| Dialog (1,000 siblings) | 9.48 KiB br / 10.43 KiB gz | 16.94 KiB br / 18.79 KiB gz (1.79×) | 19.39 KiB br / 21.31 KiB gz (2.04×) | 23.35 KiB br / 26.36 KiB gz (2.46×) | 13.68 KiB br / 15.26 KiB gz (1.44×) |
| Select (500 options) | 27.29 KiB br / 30.99 KiB gz | 31.50 KiB br / 35.16 KiB gz (1.15×) | 37.37 KiB br / 42.19 KiB gz (1.37×) | 46.45 KiB br / 54.88 KiB gz (1.70×) | 27.82 KiB br / 31.28 KiB gz (1.02×) |
| Composite App (9 components) | 38.97 KiB br / 45.62 KiB gz | 43.67 KiB br / 50.85 KiB gz (1.12×) | 58.35 KiB br / 67.62 KiB gz (1.50×) | 55.33 KiB br / 66.36 KiB gz (1.42×) | 41.50 KiB br / 47.97 KiB gz (1.06×) |

#### Hydratable Client JS

The composite app built for hydration: what an SSR page ships.

| Scenario | Kobalte (Solid 2.0) | Radix UI (React 19) | Base UI (React 19) | React Aria (React 19) | Headless UI (React 19) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Composite App (9 components) | 76.23 KiB br / 86.89 KiB gz | 99.65 KiB br / 116.56 KiB gz (1.31×) | 114.12 KiB br / 133.05 KiB gz (1.50×) | 111.01 KiB br / 132.10 KiB gz (1.46×) | 97.37 KiB br / 113.54 KiB gz (1.28×) |

### 3.2 Runtime

`:dom` is event to DOM in the expected state. `:paint` is event to the frame showing it: it adds follow-up work, style and layout, but also idle time until the next frame (`fr` = frames waited), so small `:paint` gaps are not library cost. **Bold** marks the lowest median and everything whose 95% CI overlaps it: several bold cells are a tie.

#### CPU Throttle: 1x

| Metric | Kobalte (Solid 2.0) | Radix UI (React 19) | Base UI (React 19) | React Aria (React 19) | Headless UI (React 19) |
| --- | ---: | ---: | ---: | ---: | ---: |
| `switch-1000:mount` | 228.6 ms [225.6–233.7] | 162.3 ms [159.3–168.6] (0.71×) | **152.0 ms** [149.7–154.5] (0.67×) | 208.1 ms [205.4–222.3] (0.91×) | 304.1 ms [300.1–317.6] (1.33×) |
| `switch-1000:toggle:dom` | **1.1 ms** [1.1–1.1] | **1.2 ms** [1.1–1.2] (1.09×) | **1.1 ms** [1.1–1.1] (1.00×) | 1.6 ms [1.4–1.8] (1.45×) | 1.6 ms [1.5–1.7] (1.45×) |
| `switch-1000:toggle:paint` | 12.1 ms [11.5–12.5, 1 fr] | 16.7 ms [16.4–17.4, 1 fr] (1.38×) | **10.0 ms** [9.4–10.4, 1 fr] (0.83×) | 30.2 ms [28.8–31.6, 1 fr] (2.50×) | **10.3 ms** [10.0–10.5, 1 fr] (0.85×) |
| `switch-1000:unmount` | 33.0 ms [32.2–34.6] | **19.0 ms** [18.8–19.6] (0.57×) | 33.1 ms [32.4–36.3] (1.00×) | 21.9 ms [21.4–23.0] (0.66×) | **18.5 ms** [18.2–18.9] (0.56×) |
| `dialog:open:dom` | 35.3 ms [34.0–36.5] | **7.2 ms** [7.1–7.6] (0.20×) | 32.8 ms [32.1–35.0] (0.93×) | **6.8 ms** [6.7–7.3] (0.19×) | **7.2 ms** [7.1–7.3] (0.20×) |
| `dialog:open:paint` | 47.2 ms [46.9–47.4, 3 fr] | **34.1 ms** [32.6–35.5, 1 fr] (0.72×) | **34.8 ms** [34.1–37.1, 2 fr] (0.74×) | **33.9 ms** [32.1–36.0, 1 fr] (0.72×) | **34.5 ms** [33.4–36.6, 1 fr] (0.73×) |
| `dialog:close:dom` | 31.1 ms [30.9–31.3] | 12.3 ms [10.4–13.4] (0.39×) | 11.3 ms [9.3–13.0] (0.36×) | 10.6 ms [7.3–11.5] (0.34×) | **2.6 ms** [2.5–2.6] (0.08×) |
| `dialog:close:paint` | 47.7 ms [47.5–47.9, 3 fr] | 27.8 ms [26.4–29.2, 2 fr] (0.58×) | 27.9 ms [25.8–29.3, 2 fr] (0.58×) | 26.4 ms [23.8–27.4, 2 fr] (0.55×) | **5.0 ms** [5.0–9.7, 1 fr] (0.11×) |
| `select-500:open:dom` | 71.7 ms [68.2–72.2] | 59.7 ms [58.3–62.5] (0.83×) | 65.6 ms [64.7–67.3] (0.91×) | 67.5 ms [65.3–69.6] (0.94×) | **22.5 ms** [21.2–22.6] (0.31×) |
| `select-500:open:paint` | 81.2 ms [81.0–81.4, 3 fr] | 83.1 ms [80.9–86.5, 1 fr] (1.02×) | 67.8 ms [66.8–69.8, 3 fr] (0.83×) | 91.8 ms [89.8–99.6, 1 fr] (1.13×) | **54.0 ms** [52.5–55.9, 1 fr] (0.66×) |
| `select-500:arrow-per-step:dom` | **0.6 ms** [0.6–0.6] | 14.8 ms [14.5–15.0] (24.67×) | 0.9 ms [0.8–0.9] (1.50×) | 18.8 ms [18.3–19.4] (31.33×) | 1.8 ms [1.8–1.9] (3.00×) |
| `select-500:arrow-per-step:paint` | **14.7 ms** [14.7–14.8, 1 fr] | 30.9 ms [30.7–31.2, 2 fr] (2.11×) | **14.8 ms** [14.7–14.8, 1 fr] (1.00×) | 19.9 ms [19.1–20.2, 1 fr] (1.35×) | **14.6 ms** [14.4–14.7, 1 fr] (0.99×) |
| `select-500:select-close:dom` | 17.4 ms [16.6–18.6] | 40.0 ms [38.7–42.5] (2.29×) | 19.6 ms [19.4–19.8] (1.13×) | 24.8 ms [23.8–26.1] (1.42×) | **8.1 ms** [7.8–8.4] (0.46×) |
| `select-500:select-close:paint` | 18.1 ms [17.0–19.2, 1 fr] | 46.9 ms [44.0–47.6, 3 fr] (2.60×) | 30.9 ms [30.7–31.1, 2 fr] (1.71×) | 26.6 ms [25.2–28.1, 2 fr] (1.47×) | **13.9 ms** [13.7–14.1, 1 fr] (0.77×) |
| `composite:mount` | 33.3 ms [33.0–33.6] | 26.8 ms [25.8–27.4] (0.80×) | **23.9 ms** [23.1–24.1] (0.72×) | 31.3 ms [30.9–31.7] (0.94×) | 25.6 ms [25.1–26.1] (0.77×) |

#### CPU Throttle: 4x

| Metric | Kobalte (Solid 2.0) | Radix UI (React 19) | Base UI (React 19) | React Aria (React 19) | Headless UI (React 19) |
| --- | ---: | ---: | ---: | ---: | ---: |
| `switch-1000:mount` | 975.1 ms [939.3–1023.2] | **687.6 ms** [665.4–719.3] (0.71×) | **625.2 ms** [617.9–672.3] (0.64×) | 892.5 ms [831.1–919.8] (0.92×) | 1232.2 ms [1210.1–1293.0] (1.26×) |
| `switch-1000:toggle:dom` | **4.9 ms** [4.6–5.4] | **5.1 ms** [4.8–5.4] (1.04×) | **4.7 ms** [4.3–5.2] (0.96×) | 7.8 ms [6.2–8.6] (1.59×) | 7.2 ms [6.7–8.1] (1.46×) |
| `switch-1000:toggle:paint` | **19.9 ms** [18.9–22.1, 1 fr] | 44.0 ms [42.5–45.2, 1 fr] (2.21×) | **17.1 ms** [16.8–19.0, 1 fr] (0.86×) | 59.9 ms [56.4–62.8, 1 fr] (3.01×) | 20.7 ms [19.5–22.9, 1 fr] (1.04×) |
| `switch-1000:unmount` | 64.8 ms [60.7–66.5] | 87.0 ms [85.0–88.4] (1.34×) | **53.5 ms** [50.9–54.6] (0.83×) | 94.8 ms [89.3–98.2] (1.46×) | 93.6 ms [74.2–103.4] (1.44×) |
| `dialog:open:dom` | 60.8 ms [58.9–64.8] | **32.3 ms** [30.8–33.6] (0.53×) | 57.5 ms [56.1–61.0] (0.95×) | **32.3 ms** [29.9–33.9] (0.53×) | **30.9 ms** [29.3–34.5] (0.51×) |
| `dialog:open:paint` | **73.8 ms** [61.7–74.3, 3 fr] | **69.6 ms** [68.0–71.3, 1 fr] (0.94×) | **67.2 ms** [65.4–71.6, 2 fr] (0.91×) | **68.6 ms** [66.0–73.5, 1 fr] (0.93×) | **67.3 ms** [63.1–70.8, 1 fr] (0.91×) |
| `dialog:close:dom` | 29.2 ms [28.6–29.9] | 24.1 ms [23.6–24.9] (0.83×) | 16.6 ms [15.6–18.0] (0.57×) | 12.7 ms [11.9–14.1] (0.43×) | **10.8 ms** [10.3–11.2] (0.37×) |
| `dialog:close:paint` | 45.3 ms [45.0–45.6, 3 fr] | 37.0 ms [35.4–42.0, 3 fr] (0.82×) | 26.0 ms [22.9–28.4, 2 fr] (0.57×) | 28.1 ms [26.2–29.1, 2 fr] (0.62×) | **21.9 ms** [20.9–22.6, 1 fr] (0.48×) |
| `select-500:open:dom` | 230.7 ms [227.1–244.6] | 270.1 ms [256.4–282.1] (1.17×) | 175.2 ms [163.5–189.8] (0.76×) | 279.6 ms [267.1–295.3] (1.21×) | **90.8 ms** [88.0–98.0] (0.39×) |
| `select-500:open:paint` | 244.3 ms [242.6–257.3, 3 fr] | 305.7 ms [293.7–320.9, 1 fr] (1.25×) | **184.3 ms** [171.3–198.8, 3 fr] (0.75×) | 324.5 ms [310.6–339.3, 1 fr] (1.33×) | **162.8 ms** [158.0–175.7, 1 fr] (0.67×) |
| `select-500:arrow-per-step:dom` | **2.0 ms** [1.9–2.3] | 15.1 ms [14.9–15.3] (7.44×) | 3.3 ms [3.1–4.0] (1.63×) | 80.7 ms [77.5–84.8] (39.74×) | 7.1 ms [6.7–7.4] (3.51×) |
| `select-500:arrow-per-step:paint` | **13.8 ms** [13.6–13.9, 1 fr] | 30.0 ms [29.9–30.2, 2 fr] (2.18×) | **13.8 ms** [13.7–13.9, 1 fr] (1.00×) | 83.3 ms [80.0–88.2, 1 fr] (6.05×) | **13.9 ms** [13.6–13.9, 1 fr] (1.01×) |
| `select-500:select-close:dom` | 66.8 ms [64.2–75.4] | 170.2 ms [164.1–178.9] (2.55×) | **40.4 ms** [36.7–44.5] (0.60×) | 105.9 ms [103.3–114.9] (1.59×) | **34.7 ms** [32.4–38.6] (0.52×) |
| `select-500:select-close:paint` | 69.5 ms [67.1–78.3, 1 fr] | 178.6 ms [177.7–184.0, 3 fr] (2.57×) | **43.5 ms** [39.1–47.3, 2 fr] (0.63×) | 113.2 ms [110.8–122.2, 2 fr] (1.63×) | **41.4 ms** [38.6–45.3, 1 fr] (0.60×) |
| `composite:mount` | 139.0 ms [132.4–150.6] | 116.8 ms [110.1–125.2] (0.84×) | **100.9 ms** [98.2–108.7] (0.73×) | 135.0 ms [125.2–143.4] (0.97×) | **115.7 ms** [107.2–122.2] (0.83×) |

### 3.3 Memory

JS heap + Blink (DOM) heap / nodes / listeners, each minus the empty page. Nodes include detached ones.

| Target | Switch ×1,000 | Select, never opened | Select, open | Select, closed after one open |
| --- | ---: | ---: | ---: | ---: |
| Kobalte (Solid 2.0) | 30263.98 KiB + 11747.41 KiB / 6005 / 4006 | 450.91 KiB + 21.52 KiB / 9 / 11 | 10167.75 KiB + 1555.76 KiB / 1518 / 568 | 6619.46 KiB + 492.16 KiB / 1518 / 534 |
| Radix UI (React 19) | 16574.48 KiB + 10787.24 KiB / 6001 / 6144 | 7297.74 KiB + 412.38 KiB / 1509 / 933 | 8140.72 KiB + 1591.49 KiB / 1514 / 984 | 8501.55 KiB + 523.98 KiB / 1509 / 947 |
| Base UI (React 19) | 13744.25 KiB + 10821.00 KiB / 6001 / 3144 | 621.91 KiB + 34.83 KiB / 5 / 146 | 6145.44 KiB + 1688.18 KiB / 1517 / 981 | 6365.05 KiB + 689.12 KiB / 1511 / 949 |
| React Aria (React 19) | 45738.17 KiB + 12478.27 KiB / 7001 / 7145 | 1259.77 KiB + 42.41 KiB / 11 / 150 | 20618.83 KiB + 1658.68 KiB / 1023 / 830 | 2765.40 KiB + 185.97 KiB / 11 / 310 |
| Headless UI (React 19) | 39949.85 KiB + 27229.62 KiB / 8001 / 148145 | 650.50 KiB + 28.68 KiB / 3 / 146 | 7581.60 KiB + 1402.60 KiB / 1006 / 817 | 2058.57 KiB + 132.89 KiB / 3 / 163 |

#### Leak Check

JS heap growth per cycle between cycle 128 and 384 / nodes gained / listeners gained. Controls: no-op clicks 99.8 B/cycle; a planted 10,000 B/cycle leak reads 10124.6 B/cycle.

| Target | Dialog open/close | Select open/close | Composite mount/unmount |
| --- | ---: | ---: | ---: |
| Kobalte (Solid 2.0) | 775.1 B / 0 / 0 | 841.8 B / 0 / 0 | 1430.5 B / 0 / 0 |
| Radix UI (React 19) | 738 B / 0 / 0 | 576.9 B / 0 / 0 | 904.5 B / 0 / 0 |
| Base UI (React 19) | 843 B / 0 / 0 | 1105.8 B / 0 / 0 | 1516.2 B / 0 / 0 |
| React Aria (React 19) | 521.1 B / 0 / 0 | 394.2 B / 0 / 0 | 949.7 B / 0 / 0 |
| Headless UI (React 19) | 1307.3 B / 0 / 0 | 581.1 B / 0 / 0 | 1758.5 B / 0 / 0 |

### 3.4 SSR and hydration

| Target | SSR Median | SSR Throughput | SSR HTML Size | Hydrate (1× CPU) | Hydrate (4× CPU) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kobalte (Solid 2.0) | 0.600 ms (p95 1.060) | 1407 ops/s | 8.12 KiB | 29.9 ms [28.4–31.9] | 118.3 ms [112.8–139.2] |
| Radix UI (React 19) | 0.320 ms (p95 0.410) | 2981 ops/s | 5.71 KiB | 23.1 ms [19.6–24.0] | 82.0 ms [77.4–91.8] |
| Base UI (React 19) | 0.300 ms (p95 0.520) | 2812 ops/s | 4.83 KiB | 19.1 ms [17.0–22.1] | 71.5 ms [69.8–77.9] |
| React Aria (React 19) | 0.780 ms (p95 1.210) | 1197 ops/s | 7.31 KiB | 24.4 ms [23.8–25.0] | 100.9 ms [99.7–123.9] |
| Headless UI (React 19) | 0.650 ms (p95 1.010) | 1413 ops/s | 6.82 KiB | 24.1 ms [21.0–24.4] | 83.0 ms [79.1–96.0] |

## 4. Method

- **Builds.** Production Vite 8 with the same settings and the same static CSS for every target. Library-only bundles get an extra minify pass, because Vite leaves whitespace and comments in ES library output.
- **Interactions.** An in-page listener starts the clock on the real input event, so Playwright's own overhead isn't counted. `:dom` stops when the DOM reaches the expected state, `:paint` after the frame that shows it. Opening means visible with focus inside; closing means gone with focus back on the trigger.
- **Mounts.** Timed from the call to the next painted frame, in a fresh browser context each time, so these are cold mounts.
- **Order.** Every iteration runs all targets, rotating which goes first. All 1× runs come before the 4× ones. SSR and memory run one target after another.
- **Statistics.** 20 iterations after 5 warm-ups. Medians with bootstrap 95% CIs. Arrow-key steps are reduced to one median per page load first.
- **Memory.** Three forced GCs before each snapshot, median of three runs. Listener counts include about 144 that React attaches to its root.
- **Parity gate.** `pnpm parity` drives every target through the same checks (form data, labels, focus trap, scroll lock, hidden background, popup size and position, highlighted option in view, all nine composite components, hydration reusing the server DOM). It must also reject a plain HTML stub with no library behind it. `pnpm bench` stops before runtime, memory and SSR if it fails. Running a single `bench:*` command skips it.

## 5. Decisions

An adversarial review of the first version of this suite led to these changes. Results from that version aren't comparable with the ones above.

| Problem found | Decision |
| --- | --- |
| Arrow steps took about 14 ms at both 1× and 4× CPU. The timer was mostly measuring the wait for the next frame. | Report `:dom` and `:paint` separately, with the number of frames waited. |
| The clock started on `pointerdown` even where components act on click, charging each library for the gap. | Dialog and toggle start on `pointerup`. Select stays on `pointerdown`, where the popups start to open. |
| "Opened" and "closed" stopped before some libraries, including Kobalte, had moved focus. | Both now wait for focus. |
| The toggle check read the native checkbox, which flips before the framework renders. | Check the styled control. |
| React's hydration timer was armed later than Solid's, costing it about 20 to 28 ms at 4×. | Arm both right after the hydrate call and require effects to have run. |
| "#1" was claimed from six samples whose confidence intervals overlapped, and only for 4×. | 20 iterations, CIs in every runtime cell, ties shown as ties, 1× and 4× discussed together. |
| 60 arrow steps from six page loads were treated as 60 independent samples. | One value per page load. |
| Targets always ran in the same order. We measured no bias from it. | Rotate anyway. |
| Library-only size left out Solid runtime code that Kobalte pulls in. | Add "Added to an Empty App" and state what library-only assumes. |
| Shared CSS put the scroll area on Kobalte's `Select.Content`, so its highlight left the view after eight steps without scrolling. | Scroll the listbox, as Kobalte's docs do. The gate checks every step. |
| React Aria and Headless UI ignored the 280px popup height and showed about twice as many rows. | Set it through each library's own option and check it. |
| Body padding made Radix's scroll lock reflow the whole page. | Padding moved to `#root`. |
| Headless UI's dialog state lived beside the 1,000 siblings and re-rendered them. | State moved into its own component. |
| The composite had no form, so Radix and Headless UI skipped their native inputs. | Wrap it in a form and name every control. |
| The parity gate passed a plain HTML page. | Stronger checks, and that page must now fail. |
| A single leftover-heap number was presented as a leak check, though a planted leak looked the same. | Growth per cycle after warm-up, next to a no-op and a planted-leak control. |
| A select was measured closed only before its first use. | Also measure after closing it. |
| Playwright's locators added about 0.5 MB to open-select heap. | Use raw mouse input in the memory stage. |
| Only the V8 heap was counted. | Report Blink's DOM heap too. |
| Reports stamped the commit at report time and didn't record the browser. | Each stage records its commit, dirty state, browser, mode and versions. |

Checked and left alone:

- **Headless UI's 148,145 listeners** are real. Its `Field` renders form inputs through a portal, and React attaches a full set of listeners to every portal container. `Field` is the documented way to label a switch, so it stays. A plain label would avoid about 144,000 listeners and 17 MB.
- **Radix's 1,509 nodes in a closed select** are real. It renders closed options into a detached fragment. An earlier version of this document wrongly blamed a hidden native `<select>`.
- **SSR order and `NODE_ENV`** didn't change the picture: Radix and Base UI stayed fastest and Kobalte mid-pack with the order reversed, in separate processes, and with Kobalte in production mode.
- **Barrel imports and production builds** are fair: no dev code, and barrels tree-shake like individual packages.

## 6. Limits

- **One machine.** Ratios change with CPU speed: several flip between 1× and 4×. Don't carry them over to other hardware.
- **It wasn't idle.** Antivirus and other apps were running (load average around 10 on 10 cores). Rotation spreads that noise but doesn't remove it.
- **Browser version.** Playwright 1.66.1's pinned Chromium wasn't installed, so the run used 159.0.8154.6. The harness now warns about this.
- **Default behaviour differs.** When a select opens, Kobalte doesn't lock scrolling or hide the rest of the page; some others do one or both. Base UI hides a closed list where others remove it. React Aria and Headless UI render one element per option, the rest two.
- **`:dom` isn't all the work.** Layout and effects that run later only show in `:paint`. Timers resolve to about 0.1 ms, so ratios between sub-millisecond values are rough.
- **Mounting is measured closed.** `composite-app` never times or leak-checks its overlays while open.
- **React Aria ships every locale by default.** Keeping only en-US would take about 7% off its select's library-only size.
- **The results predate the move into this repository.** They were measured while the harness was a sibling folder. Rebuilding here gives the same raw bundle bytes, with compressed sizes within 0.2 KiB, and the parity gate passes.

## 7. Running it

`benchmarks/` is its own pnpm workspace, so it doesn't affect Kobalte's installs.

```bash
cd benchmarks
pnpm install
pnpm exec playwright install chromium
pnpm build:kobalte   # build @kobalte/utils and @kobalte/core
pnpm bench           # full run, about 16 minutes on the machine above
pnpm bench:quick     # smoke test; don't publish these numbers
```

Single stages take filters, for example `pnpm bench:runtime --quick --targets kobalte,base-ui --scenarios switch-1000`. A filtered run overwrites that stage's saved results. Reports go to `benchmarks/results/`.
