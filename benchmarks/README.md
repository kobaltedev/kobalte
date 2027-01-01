# kobalte-benchmarks

Fair, reproducible **bundle size**, **runtime performance**, **memory**, and **SSR/hydration** benchmarks comparing **Kobalte (Solid 2.0)** against major modern React 19 headless UI libraries:

- `@kobalte/core` (Solid 2.0, compiled from its `"solid"` export condition)
- `radix-ui` (React 19)
- `@base-ui/react` (React 19)
- `react-aria-components` (React 19)
- `@headlessui/react` (React 19)

## Scenarios

1. **`switch-1000`** — Mount, toggle, and unmount 1,000 switches (per-instance cost, heap, DOM nodes, event listeners).
2. **`dialog-1000-siblings`** — Open and close a modal dialog over 1,000 background sibling nodes (portal, focus trap, background hiding/inertness, leak check).
3. **`select-500`** — Open a positioned 500-option select, step with `ArrowDown`, select with `Enter`, and close.
4. **`composite-app`** — Realistic 9-component page (`Tabs`, `Collapsible`/`Disclosure`, `Switch`, `Checkbox`, `RadioGroup`, `Select`, `Popover`, `DropdownMenu`, `Dialog`) inside a form, measuring bundle size, closed mount, Node SSR throughput + HTML size, and browser `hydrate()` latency.

## Methodology

- **Identical bundler & CSS:** Every target is built with production Vite 8 / Rolldown and shares `shared/styles.css`.
- **Automated parity gate:** `pnpm parity` runs Playwright ARIA, keyboard, focus, scroll and hydration assertions against every target, and must reject a library-free HTML stub. `pnpm bench` runs it before the runtime, memory and SSR stages; the individual `bench:*` commands do not.
- **Two timings per interaction:** `:dom` (event to DOM updated) and `:paint` (event to the frame showing it, which includes waiting for that frame), at **1×** and **4× CPU throttling**, with target order rotated every iteration.
- **Post-GC memory & leak detection:** Uses CDP `HeapProfiler.collectGarbage`, `Runtime.getHeapUsage` (JS + Blink heap), and `Memory.getDOMCounters` (`nodes`, `jsEventListeners`), plus leak checks as growth per cycle after warm-up, next to a no-op control and a planted leak.

## Usage

```bash
pnpm install
pnpm build:kobalte    # rebuild ../packages/core if you edited Kobalte
pnpm bench:quick      # fast end-to-end run (build + parity + runtime + memory + ssr + report)
pnpm bench            # full statistically rigorous run (20 runtime iterations, 500 SSR, 384 leak cycles)
```

Filter by target or scenario:

```bash
pnpm bench:quick -- --targets kobalte,radix-ui,base-ui --scenarios select-500,composite-app
```

Reports are written to `results/report.md` and `results/results.json`.
