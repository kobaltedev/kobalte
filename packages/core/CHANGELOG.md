# @kobalte/core

## 2.2.0

### Minor Changes

- ## v2.2.0 (December 28, 2026)

  **New features**

  - Progress: add circular progress parts ([#912](https://github.com/kobaltedev/kobalte/pull/912))

  **Bug fixes**

  - Selection, Select: fix multi-letter searches and Space in typeahead ([#930](https://github.com/kobaltedev/kobalte/pull/930))
  - Reduce bundle size, avoid importing unrelated modules and drop unused dependencies ([#931](https://github.com/kobaltedev/kobalte/pull/931))
  - RadioGroup: keep the selected radio checked on click when readOnly ([#937](https://github.com/kobaltedev/kobalte/pull/937))
  - Toast: resume timers when the hovered or focused toast is dismissed ([#951](https://github.com/kobaltedev/kobalte/pull/951))
  - FileField: don't report old rejections again on delete ([#959](https://github.com/kobaltedev/kobalte/pull/959))
  - Switch, Checkbox, RadioGroup: keep the inputs checked when a form is reset ([#961](https://github.com/kobaltedev/kobalte/pull/961))
  - Popover: allow onCurrentPlacementChange in the root types ([#963](https://github.com/kobaltedev/kobalte/pull/963))
  - TimeField: set the right hour in a 12-hour field ([#965](https://github.com/kobaltedev/kobalte/pull/965))
  - Accordion: leave the Escape key to the parent layer ([#966](https://github.com/kobaltedev/kobalte/pull/966))
  - Allow pinch and Ctrl+wheel zoom while overlays lock scroll ([#969](https://github.com/kobaltedev/kobalte/pull/969))
  - Slider: call onChangeEnd when a drag is interrupted ([#970](https://github.com/kobaltedev/kobalte/pull/970))
  - Popper: call onCurrentPlacementChange only when the placement changes ([#971](https://github.com/kobaltedev/kobalte/pull/971))
  - NumberField: keep partial numbers while typing ([#973](https://github.com/kobaltedev/kobalte/pull/973))
  - Menubar: open another menu on the first click ([#975](https://github.com/kobaltedev/kobalte/pull/975))
  - ColorArea, ColorWheel: respect readOnly ([#976](https://github.com/kobaltedev/kobalte/pull/976))
  - Let clicks pass through closed layers and popper positioners ([#979](https://github.com/kobaltedev/kobalte/pull/979))
  - TextField: reference the error message with aria-errormessage ([#981](https://github.com/kobaltedev/kobalte/pull/981))
  - Menubar: skip disabled triggers during keyboard navigation ([#982](https://github.com/kobaltedev/kobalte/pull/982))
  - Button: infer the native button types for the type prop ([#983](https://github.com/kobaltedev/kobalte/pull/983))
  - Popper: stop updating the position when the content unmounts ([#985](https://github.com/kobaltedev/kobalte/pull/985))
  - NumberField: respect readOnly on triggers and wheel ([#986](https://github.com/kobaltedev/kobalte/pull/986))
  - TimeField: do not mark empty or cleared fields invalid when min is set ([#987](https://github.com/kobaltedev/kobalte/pull/987))
  - Rating: give items the same value in RTL as in LTR ([#988](https://github.com/kobaltedev/kobalte/pull/988))

### Patch Changes

- Updated dependencies
  - @kobalte/utils@2.0.2

## 2.1.2

### Patch Changes

- ## v2.1.2 (December 23, 2026)

  **Bug fixes**

  - Slider: keep a fractional minValue's decimals when snapping to a step ([#882](https://github.com/kobaltedev/kobalte/pull/882))
  - Tabs, Collapsible, Accordion: render ARIA links in SSR output ([#883](https://github.com/kobaltedev/kobalte/pull/883))
  - Menu: keep portalled child overlays out of the modal menu's inert sweep ([#884](https://github.com/kobaltedev/kobalte/pull/884))
  - Menu, Listbox: memoize item highlight so focus moves update only two items ([#885](https://github.com/kobaltedev/kobalte/pull/885))
  - Read reactive inputs in effect compute, not apply (NumberField, Resizable, ColorMode) ([#887](https://github.com/kobaltedev/kobalte/pull/887))
  - Slider, ColorWheel, Select: hide nested form inputs from assistive technology ([#888](https://github.com/kobaltedev/kobalte/pull/888))
  - FileField: make Dropzone a plain drop region and respect allowDragAndDrop ([#889](https://github.com/kobaltedev/kobalte/pull/889))
  - Tabs: derive the focused and auto-selected tab instead of relaying them ([#890](https://github.com/kobaltedev/kobalte/pull/890))
  - Menu, Menubar, NavigationMenu, Select: derive relayed state instead of copying it in effects ([#891](https://github.com/kobaltedev/kobalte/pull/891))
  - DateField, TimeField, Calendar: derive relayed state instead of copying it in effects ([#892](https://github.com/kobaltedev/kobalte/pull/892))
  - Calendar: clamp the day once when a duration has years and months ([#895](https://github.com/kobaltedev/kobalte/pull/895))
  - Select: keep non-modal close from stealing focus on unmount ([#898](https://github.com/kobaltedev/kobalte/pull/898))
  - Toast: render Toast.List and Toast.Root as div by default ([#899](https://github.com/kobaltedev/kobalte/pull/899))
  - Tabs: follow the dir attribute for arrow keys and the indicator ([#900](https://github.com/kobaltedev/kobalte/pull/900))
  - FileField: count files already in the field toward maxFiles ([#901](https://github.com/kobaltedev/kobalte/pull/901))
  - Tooltip: cancel the open delay when the trigger is clicked ([#904](https://github.com/kobaltedev/kobalte/pull/904))
  - Select: do not call onChange when the options change but the selection stays ([#905](https://github.com/kobaltedev/kobalte/pull/905))
  - NumberField: announce an empty field as empty ([#906](https://github.com/kobaltedev/kobalte/pull/906))
  - Slider: call onChangeEnd on blur after Home or End ([#908](https://github.com/kobaltedev/kobalte/pull/908))
  - Slider: sync Slider.Input value after form reset ([#910](https://github.com/kobaltedev/kobalte/pull/910))
  - NumberField: keep displayed and submitted values in sync on form reset ([#916](https://github.com/kobaltedev/kobalte/pull/916))
  - TextField: warn when value is passed to the native input ([#919](https://github.com/kobaltedev/kobalte/pull/919))
  - Progress: avoid NaN percent when minValue equals maxValue ([#920](https://github.com/kobaltedev/kobalte/pull/920))
  - FileField: remove deleted files from hidden input ([#921](https://github.com/kobaltedev/kobalte/pull/921))
  - Cache formatters and fix hot-path listeners and layout thrashing ([#932](https://github.com/kobaltedev/kobalte/pull/932))
  - Solid 2.0 hydration and SSR safety rules ([#934](https://github.com/kobaltedev/kobalte/pull/934))
  - FileField: reject empty files below minFileSize ([#936](https://github.com/kobaltedev/kobalte/pull/936))
  - FileField: move ItemSize to the next unit when rounding reaches 1024 ([#938](https://github.com/kobaltedev/kobalte/pull/938))
  - Dialog: respect preventDefault in modal onCloseAutoFocus ([#940](https://github.com/kobaltedev/kobalte/pull/940))
  - Dialog: disable overlay pointer events while closing ([#942](https://github.com/kobaltedev/kobalte/pull/942))
  - Selection: escape item keys in data-key selectors ([#946](https://github.com/kobaltedev/kobalte/pull/946))
  - Combobox: don't select all options on ctrl+a in the input ([#947](https://github.com/kobaltedev/kobalte/pull/947))
  - Popper: make fitViewport limit the content width ([#948](https://github.com/kobaltedev/kobalte/pull/948))
  - Listbox: rerun only the options whose highlight changes on a focus move ([#950](https://github.com/kobaltedev/kobalte/pull/950))
  - Rating: let Tab reach a rating without a value ([#954](https://github.com/kobaltedev/kobalte/pull/954))
  - Rating: keep the value valid when the form is reset ([#956](https://github.com/kobaltedev/kobalte/pull/956))

- Updated dependencies
  - @kobalte/utils@2.0.1

## 2.1.1

### Patch Changes

- 9ca3eea: ## v2.1.1 (December 14, 2026)

  **New features**

  - Popper: add a boundary prop and PopperBoundaryProvider ([#861](https://github.com/kobaltedev/kobalte/pull/861))

  **Bug fixes**

  - Dialog: fix focus restore without trigger and aria-hide nested portalled layers ([#798](https://github.com/kobaltedev/kobalte/pull/798))
  - TextField, NumberField: inputs without text selection ([#833](https://github.com/kobaltedev/kobalte/pull/833))
  - Calendar: avoid page banner landmark in header ([#837](https://github.com/kobaltedev/kobalte/pull/837))
  - Menu: modal menu trigger tab order while open ([#838](https://github.com/kobaltedev/kobalte/pull/838))
  - Presence: wait for exit animations before unmounting ([#840](https://github.com/kobaltedev/kobalte/pull/840))
  - Menu: register items without tracking their refs ([#841](https://github.com/kobaltedev/kobalte/pull/841))
  - List: derive the focused key reset from the collection ([#842](https://github.com/kobaltedev/kobalte/pull/842))
  - Slider: derive state that effects relayed and seed label tag names ([#843](https://github.com/kobaltedev/kobalte/pull/843))
  - Combobox: derive the displayed options ([#844](https://github.com/kobaltedev/kobalte/pull/844))
  - Form control: register the error message id while mounted ([#845](https://github.com/kobaltedev/kobalte/pull/845))
  - HoverCard: pointermove listener without effect ([#847](https://github.com/kobaltedev/kobalte/pull/847))
  - OTPField: link the input to its label, description and error message ([#848](https://github.com/kobaltedev/kobalte/pull/848))
  - Menu: select items on a virtual click (#849) ([#850](https://github.com/kobaltedev/kobalte/pull/850))
  - Toast: attach the region hotkey once the list is mounted ([#852](https://github.com/kobaltedev/kobalte/pull/852))
  - Popover: move focus in and back when not modal ([#853](https://github.com/kobaltedev/kobalte/pull/853))
  - Menu: keep focus on the highlighted item after a keyboard open ([#854](https://github.com/kobaltedev/kobalte/pull/854))
  - Select: stop the hidden input blocking native validation of a required Select ([#855](https://github.com/kobaltedev/kobalte/pull/855))
  - FileField: give the hidden input its own id and keep root options off the DOM ([#856](https://github.com/kobaltedev/kobalte/pull/856))
  - Tabs: walk Tabs.Content once per burst of mutations and skip unrendered panels ([#857](https://github.com/kobaltedev/kobalte/pull/857))
  - Aria-hide outside replaced with createInertOthers ([#860](https://github.com/kobaltedev/kobalte/pull/860))
  - Selection: keep Space from scrolling the page when it selects an item ([#864](https://github.com/kobaltedev/kobalte/pull/864))
  - DismissableLayer, Menubar: ignore outside interactions inside top-layer elements ([#867](https://github.com/kobaltedev/kobalte/pull/867))
  - Slider: honor readOnly and expose aria-readonly on thumb ([#868](https://github.com/kobaltedev/kobalte/pull/868))
  - TextField, Select: read the caller's ref untracked ([#869](https://github.com/kobaltedev/kobalte/pull/869))
  - Tooltip, Menu, HoverCard: read the initial placement untracked ([#870](https://github.com/kobaltedev/kobalte/pull/870))
  - Read the caller's ref untracked in every part ([#872](https://github.com/kobaltedev/kobalte/pull/872))
  - Stop STRICT_READ_UNTRACKED for function-spread props across parts ([#873](https://github.com/kobaltedev/kobalte/pull/873))
  - Tabs: re-check tabindex on selection without relaying through an effect ([#874](https://github.com/kobaltedev/kobalte/pull/874))
  - FileField: fall back to the default id when id is explicitly undefined ([#875](https://github.com/kobaltedev/kobalte/pull/875))
  - Select, Combobox: tie required to a selected option in the collection ([#876](https://github.com/kobaltedev/kobalte/pull/876))
  - DismissableLayer: hand nested layers to the content directly and test #798 on Popover ([#877](https://github.com/kobaltedev/kobalte/pull/877))
  - ToggleGroup: keep focus on an item focused from outside ([#879](https://github.com/kobaltedev/kobalte/pull/879))
  - Menu: activate an item rendered as a link on Space ([#880](https://github.com/kobaltedev/kobalte/pull/880))

## 2.1.0

### Minor Changes

- ## v2.1.0 (December 5, 2026)

  **New features**

  - [New `CheckboxGroup` component](/docs/core/components/checkbox-group) ([#832](https://github.com/kobaltedev/kobalte/pull/832))
  - [New `PasswordInput` component](/docs/core/components/password-input) ([#832](https://github.com/kobaltedev/kobalte/pull/832))
  - [New `ColorPicker` component](/docs/core/components/color-picker) ([#832](https://github.com/kobaltedev/kobalte/pull/832))
  - [New `ColorSwatchPicker` component](/docs/core/components/color-swatch-picker) ([#832](https://github.com/kobaltedev/kobalte/pull/832))

  **Bug fixes**

  - Select: respect read only on the trigger ([#800](https://github.com/kobaltedev/kobalte/pull/800))
  - Menu: keep hover from moving focus into closing content ([#801](https://github.com/kobaltedev/kobalte/pull/801))
  - Select: keep hover from moving focus into closing content ([#803](https://github.com/kobaltedev/kobalte/pull/803))
  - Selection: keep focus on item focused from outside its list ([#827](https://github.com/kobaltedev/kobalte/pull/827))
  - Combobox: announcement for all option counts ([#830](https://github.com/kobaltedev/kobalte/pull/830))
  - FileField: disabled state from the form control context ([#832](https://github.com/kobaltedev/kobalte/pull/832))
  - DateField: nolonger clears the other segments when one segment is cleared ([#832](https://github.com/kobaltedev/kobalte/pull/832))
  - TimeField: shows midnight and noon correctly with a 12-hour cycle, and pads minutes and seconds ([#832](https://github.com/kobaltedev/kobalte/pull/832))
  - Dragging works again in `Slider`, `ColorSlider` and `ColorArea` when they are controlled, and `onChangeEnd` fires when a drag ends ([#832](https://github.com/kobaltedev/kobalte/pull/832))

## 2.0.0

### Major Changes

- 7388d92: Kobalte 2.0: rebuilt for Solid 2.0 (`solid-js` and `@solidjs/web` `^2.0.0` peers). See the migration guide in the docs.

### Patch Changes

- cea6e54: Accordion: fall back to the default `id` and `shouldFocusWrap` when they are passed as `undefined`. Solid 2's `merge` keeps an explicit `undefined`, so `id={undefined}` on an item or trigger left the trigger without an id and broke `aria-labelledby`, and `shouldFocusWrap={undefined}` turned focus wrapping off.
- ba72109: Breadcrumbs: fall back to the default `separator` and `translations` when they are passed as `undefined`. Solid 2's `merge` keeps an explicit `undefined`, so `translations={undefined}` threw and `separator={undefined}` rendered an empty separator.
- d40f260: Remove `STRICT_READ_UNTRACKED` dev warnings in `Combobox` and `Select` when `options` are reactive, and when a non-modal `Select` restores focus to its trigger on close.
- 7388d92: Solid 2 effect fixes.
  New Calendar, DatePicker, DateField, Card, Statistic and Divider components.
- 8eddd29: Fix `STRICT_READ_UNTRACKED` warnings on Solid 2.
- fb335ce: Call `Resizable.Panel` `onCollapse` / `onExpand` from an effect instead of from inside a memo, so the callbacks can update signals without Solid 2 rejecting the write (`REACTIVE_WRITE_IN_OWNED_SCOPE`).
- 7388d92: fix: solid 2 read untracked calls
  New Steps component
- ba6b1df: Solid peer dependencies are `solid-js@^2.0.0` and `@solidjs/web@^2.0.0`.
- 3716445: Update Solid 2 primitive dependencies to preserve hydration owner IDs for client-only effects and settled callbacks. This fixes hydration mismatches in components including Tabs with Indicator, expanded Accordion, and open Popover.
- af0153b: Prepare for the stable Solid 2.0 release: use lowercase DOM attributes (`inputmode`, `autocomplete`, `spellcheck`, `contenteditable`, `readonly`, `tabindex`) in render props and read the OTP field input ref in the compute phase of its render effect.

  Fix `TimeField` crashing on render in Solid 2: effect callbacks no longer return setter values as cleanups, and `TimeField.Segment` no longer creates a focus signal inside an effect callback.

- 317383e: Tabs: link panels to their trigger with `aria-labelledby` on the first render and in server-rendered HTML, and pick up custom trigger/content ids once they are registered.
- 6eb5a0c: Scroll the focused item into view only within the collection's own scroll container again, as on 0.13, instead of calling the native `scrollIntoView`, which also scrolled the window, e.g. to every `Tabs` when it mounted.
- 1ece99c: Fix untracked reactive reads, undefined `id` fallbacks, and initial `undefined` controlled values in `FormControl` and `TextField`.
- Updated dependencies [7388d92]
- Updated dependencies [ba6b1df]
- Updated dependencies [3716445]
- Updated dependencies [6eb5a0c]
  - @kobalte/utils@2.0.0

## 2.0.0-alpha.5

### Patch Changes

- cea6e54: Accordion: fall back to the default `id` and `shouldFocusWrap` when they are passed as `undefined`. Solid 2's `merge` keeps an explicit `undefined`, so `id={undefined}` on an item or trigger left the trigger without an id and broke `aria-labelledby`, and `shouldFocusWrap={undefined}` turned focus wrapping off.
- ba72109: Breadcrumbs: fall back to the default `separator` and `translations` when they are passed as `undefined`. Solid 2's `merge` keeps an explicit `undefined`, so `translations={undefined}` threw and `separator={undefined}` rendered an empty separator.
- fb335ce: Call `Resizable.Panel` `onCollapse` / `onExpand` from an effect instead of from inside a memo, so the callbacks can update signals without Solid 2 rejecting the write (`REACTIVE_WRITE_IN_OWNED_SCOPE`).
- ba6b1df: Allow Solid 2 release candidates from rc.16 onward in the Solid peer dependencies instead of requiring exactly rc.16.
- 317383e: Tabs: link panels to their trigger with `aria-labelledby` on the first render and in server-rendered HTML, and pick up custom trigger/content ids once they are registered.
- Updated dependencies [ba6b1df]
  - @kobalte/utils@2.0.0-alpha.2

## 2.0.0-alpha.4

### Patch Changes

- 3716445: Update Solid 2 primitive dependencies to preserve hydration owner IDs for client-only effects and settled callbacks. This fixes hydration mismatches in components including Tabs with Indicator, expanded Accordion, and open Popover.
- Updated dependencies [3716445]
  - @kobalte/utils@2.0.0-alpha.1

## 2.0.0-alpha.3

### Patch Changes

- 8eddd29: Update Solid RC
  STRICT_READ_UNTRACKED Fixes

## 2.0.0-alpha.3

### Patch Changes

- Update Solid RC
  STRICT_READ_UNTRACKED Fixes
- Updated dependencies
  - @kobalte/utils@2.0.0-alpha.1

## 2.0.0-alpha.2

### Patch Changes

- fix: solid 2 read untracked calls
  New Steps component

## 2.0.0-alpha.1

### Patch Changes

- Solid 2 effect fixes
  New alpha Calendar, DatePicker, DateField, Card, Statistic and Divider component

## 2.0.0-alpha.0

### Major Changes

- e2c056e: Initial v2 alpha release

### Patch Changes

- Updated dependencies [e2c056e]
  - @kobalte/utils@2.0.0-alpha.0

## 0.13.12

### Patch Changes

- b3486f1f: ## v0.13.12 (July 1, 2026)

  **New features**

  - [New `Rating` component](/docs/core/components/rating) ([#516](https://github.com/kobaltedev/kobalte/pull/516))
  - [New `TimeField` component](/docs/core/components/time-field) ([#529](https://github.com/kobaltedev/kobalte/pull/529))
  - Tooltip: expose onCurrentPlacementChange ([#637](https://github.com/kobaltedev/kobalte/pull/637))

  **Bug fixes**

  - NavigationMenu: operation on mobile ([#634](https://github.com/kobaltedev/kobalte/pull/634))
  - Use preventScroll when focusing hidden inputs ([#647](https://github.com/kobaltedev/kobalte/pull/647))
  - DismissableLayer: guard isTopMostLayer against empty layers array ([#650](https://github.com/kobaltedev/kobalte/pull/650))
  - ContextMenu: always call user-provided onContextMenu on trigger ([#674](https://github.com/kobaltedev/kobalte/pull/674))

- Updated dependencies [b3486f1f]
  - @kobalte/utils@0.9.2

## 0.13.11

### Patch Changes

- 91a41e91: ## v0.13.11 (July 27, 2025)

  **Bug fixes**

  - Update createInteractOutside to work with other Element types ([#612](https://github.com/kobaltedev/kobalte/pull/612))
  - Meter, Progress: remove rounding from fill width ([#602](https://github.com/kobaltedev/kobalte/pull/602))
  - Image: handle crossOrigin and referrerPolicy ([#598](https://github.com/kobaltedev/kobalte/pull/598))
  - ToggleGroup: reactive disabled state ([#595](https://github.com/kobaltedev/kobalte/pull/595))
  - ColorArea: double onChange trigger ([#593](https://github.com/kobaltedev/kobalte/pull/593))
  - ColorChannelField: fix handling of alpha values ([#590](https://github.com/kobaltedev/kobalte/pull/590))
  - Colors: color parsing and rgb(a)/hsl(a) format ([#587](https://github.com/kobaltedev/kobalte/pull/587))

## 0.13.10

### Patch Changes

- 6d1737b1: ## v0.13.10 (May 30, 2025)

  **New features**

  - [New `SegmentedControl` component](/docs/core/components/segmented-control) ([#531](https://github.com/kobaltedev/kobalte/pull/531))

## 0.13.9

### Patch Changes

- 155d1ec2: ## v0.13.9 (February 21, 2025)

  **New features**

  - [New `ColorWheel` component](/docs/core/components/color-wheel) ([#510](https://github.com/kobaltedev/kobalte/pull/510))
  - [New `ColorField` component](/docs/core/components/color-field) ([#510](https://github.com/kobaltedev/kobalte/pull/510))
  - [New `ColorChannelField` component](/docs/core/components/color-channel-field) ([#508](https://github.com/kobaltedev/kobalte/pull/508))
  - [New `ColorArea` component](/docs/core/components/color-area) ([#508](https://github.com/kobaltedev/kobalte/pull/508))
  - [New `ColorSlider` component](/docs/core/components/color-slider) ([#508](https://github.com/kobaltedev/kobalte/pull/508))
  - [New `ColorSwatch` component](/docs/core/components/color-swatch) ([#508](https://github.com/kobaltedev/kobalte/pull/508))
  - [New `Search` component](/docs/core/components/search) ([#506](https://github.com/kobaltedev/kobalte/pull/506))

## 0.13.8

### Patch Changes

- 05fb3224: v0.13.8 (February 7, 2025)

  **New features**

  - [New `FileField` component](/docs/core/components/file-field) ([#512](https://github.com/kobaltedev/kobalte/pull/512))
  - [New `Badge` component](/docs/core/components/badge) ([#503](https://github.com/kobaltedev/kobalte/pull/503))
  - [New `Meter` component](/docs/core/components/meter) ([#500](https://github.com/kobaltedev/kobalte/pull/500))

## 0.13.7

### Patch Changes

- 0be957cc: ## v0.13.7 (October 7, 2024)

  **Bug fixes**

  - ToggleGroup: root value type definition ([#479](https://github.com/kobaltedev/kobalte/pull/479))
  - Collapsible: close animation on default open ([#483](https://github.com/kobaltedev/kobalte/pull/483))
  - Toast: filter dismissed toasts in region ([#489](https://github.com/kobaltedev/kobalte/pull/489))

## 0.13.6

### Patch Changes

- 512b844d: ## v0.13.6 (August 27, 2024)

  **Bug fixes**

  - Update missing export from `@kobalte/utils` ([#477](https://github.com/kobaltedev/kobalte/pull/477))

- Updated dependencies [512b844d]
  - @kobalte/utils@0.9.1

## 0.13.5

### Patch Changes

- aa6f894e: ## v0.13.5 (August 27, 2024)

  **New features**

  - Tooltip: add skipDelayDuration prop ([#467](https://github.com/kobaltedev/kobalte/pull/467))

  **Bug fixes**

  - NumberField: only format when enabled ([#456](https://github.com/kobaltedev/kobalte/pull/456))
  - NumberField: don't trigger `onRawValueChange` on mount when NaN ([#456](https://github.com/kobaltedev/kobalte/pull/456))
  - Select: correct type definition & empty value for multiselect ([#456](https://github.com/kobaltedev/kobalte/pull/456))
  - TextField: clear input when controlled value set to undefined ([#456](https://github.com/kobaltedev/kobalte/pull/456))
  - Combobox: correct type definition & empty value for multiselect ([#456](https://github.com/kobaltedev/kobalte/pull/456))
  - Skeleton: correct data-animate & data-visible attribute value ([#456](https://github.com/kobaltedev/kobalte/pull/456))
  - Combobox: close list on outside click ([#456](https://github.com/kobaltedev/kobalte/pull/456))
  - NavigationMenu: incorrect animation after closed ([#456](https://github.com/kobaltedev/kobalte/pull/456))
  - Tabs: recalculate indicator styles on resize ([#458](https://github.com/kobaltedev/kobalte/pull/458))
  - Pagination: correctly render fixedItems with low page count ([#464](https://github.com/kobaltedev/kobalte/pull/464))
  - Combobox: prevent opening on input with triggerMode="manual" ([#465](https://github.com/kobaltedev/kobalte/pull/465))
  - NumberField: precision handling with floating point offsets and value snapping ([#468](https://github.com/kobaltedev/kobalte/pull/468))

## 0.13.4

### Patch Changes

- 1b888fa5: ## v0.13.4 (June 22, 2024)

  **New features**

  - Add source exports ([#408](https://github.com/kobaltedev/kobalte/pull/408))
  - Support string style prop ([#432](https://github.com/kobaltedev/kobalte/pull/432))

  **Bug fixes**

  - Combobox: convert textValue with optionTextValue ([#436](https://github.com/kobaltedev/kobalte/pull/436))
  - Polymorphic: override the `component` prop of `<Dynamic />` ([#437](https://github.com/kobaltedev/kobalte/pull/437))
  - Slider: inverted slider thumb in the wrong position ([#441](https://github.com/kobaltedev/kobalte/pull/441))
  - Wait for presence to finish before enabling scroll ([#447](https://github.com/kobaltedev/kobalte/pull/447))

## 0.13.3

### Patch Changes

- bd6999e: ## v0.13.3 (June 3, 2024)

  **New features**

  - [New `NavigationMenu` component](/docs/core/components/navigation-menu) ([#354](https://github.com/kobaltedev/kobalte/pull/409))

## 0.13.2

### Patch Changes

- a430a78: ## v0.13.2 (May 29, 2024)

  **Bug fixes**

  - Refactored polymorphic element type in CommonProps ([#420](https://github.com/kobaltedev/kobalte/pull/420))

## 0.13.1

### Patch Changes

- 16789fb: ## v0.13.1 (May 3, 2024)

  **New features**

  - NumberField: improve input handling ([#379](https://github.com/kobaltedev/kobalte/pull/379)) ([#395](https://github.com/kobaltedev/kobalte/pull/395))

  **Bug fixes**

  - Slider: call `onChangeEnd` on blur after changing value ([#402](https://github.com/kobaltedev/kobalte/pull/402))
  - Select: `options` non reactive inside suspense ([#401](https://github.com/kobaltedev/kobalte/pull/401))
  - Combobox: close on select with `focus` trigger mode ([#400](https://github.com/kobaltedev/kobalte/pull/400))
  - Menu: open link menu items ([#397](https://github.com/kobaltedev/kobalte/pull/397))

## 0.13.0

### Minor Changes

- dbf06fa: ## v0.13.0 (May 1, 2024)

  **Breaking changes**

  - [#381](https://github.com/kobaltedev/kobalte/pull/381)
  - Removed `asChild` and `<As/>`: [Polymorphism documentation](/docs/core/overview/polymorphism)
  - Refactored `as` prop: [Polymorphism documentation](/docs/core/overview/polymorphism)
  - [New component types](/docs/core/overview/polymorphism#types)

  **New features**

  - Allow importing individual components ([#391](https://github.com/kobaltedev/kobalte/pull/391))
  - [New `ToggleGroup` component](/docs/core/components/toggle-group) ([#378](https://github.com/kobaltedev/kobalte/pull/378))

## 0.12.6

### Patch Changes

- 570a6e9: ## v0.12.6 (March 16, 2024)

  **New features**

  - NumberField: `allowedInput` defaults to locale and format characters. ([#372](https://github.com/kobaltedev/kobalte/pull/372))

## 0.12.5

### Patch Changes

- eae01e1: ## v0.12.5 (March 14, 2024)

  **Bug fixes**

  - NumberField: value stuck on NaN ([#364](https://github.com/kobaltedev/kobalte/pull/370))
  - NumberField: locale decimal value ([#369](https://github.com/kobaltedev/kobalte/pull/369))

## 0.12.4

### Patch Changes

- 459d05b: ## v0.12.4 (March 9, 2024)

  **New features**

  - NumberField: add `rawValue` prop ([#364](https://github.com/kobaltedev/kobalte/pull/364))

  **Bug fixes**

  - NumberField: fix SSR ([#364](https://github.com/kobaltedev/kobalte/pull/364))

## 0.12.3

### Patch Changes

- c182d05: ## v0.12.3 (March 5, 2024)

  **New features**

  - Update to Solid Start `0.6.1` ([#354](https://github.com/kobaltedev/kobalte/pull/354))
  - [New `NumberField` component](/docs/core/components/number-field) ([#354](https://github.com/kobaltedev/kobalte/pull/354))

## 0.12.2

### Patch Changes

- 21ad251: ## v0.12.2 (February 29, 2024)

  **New features**

  - Update to Solid `1.8.15` and Solid
    Start `0.5.10` ([#300](https://github.com/kobaltedev/kobalte/pull/300)) ([#337](https://github.com/kobaltedev/kobalte/pull/337))
  - Use `solid-prevent-scroll` for scroll lock ([#345](https://github.com/kobaltedev/kobalte/pull/345))
  - Allow configurable combobox and select components close after
    selection ([#339](https://github.com/kobaltedev/kobalte/pull/339))

  **Bug fixes**

  - Slider: fix onChangeEnd getting called twice ([#324](https://github.com/kobaltedev/kobalte/pull/324))
  - Slider: focus the correct thumb `onSlideEnd` ([#331](https://github.com/kobaltedev/kobalte/pull/331))
  - Slider: fix `getClosestValueIndex` ambiguity ([#331](https://github.com/kobaltedev/kobalte/pull/331))
  - Slider: fix `Home/End/PageDown/PageUp` keys ([#331](https://github.com/kobaltedev/kobalte/pull/331))
  - Skeleton: update exports from index.tsx ([#331](https://github.com/kobaltedev/kobalte/pull/331))
  - ContextMenu: add context.setAnchorRect call on pointer down ([#338](https://github.com/kobaltedev/kobalte/pull/338))
  - DropdownMenu: scroll into view when triggered by keyboard ([#337](https://github.com/kobaltedev/kobalte/pull/337))
  - Menubar: expand hightlighted trigger ([#337](https://github.com/kobaltedev/kobalte/pull/337))
  - Menubar: dont auto open when closed from trigger ([#337](https://github.com/kobaltedev/kobalte/pull/337))
  - Modal: correctly unlock scroll when disposed in different
    order ([#337](https://github.com/kobaltedev/kobalte/pull/337))
  - Combobox: pass virtualized to listbox ([#341](https://github.com/kobaltedev/kobalte/pull/341))

  ## @kobalte/tests

  Use vitest

## 0.12.1

### Patch Changes

- 86827c8: ## v0.12.1 (January 18, 2024)

  **Bug fixes**

  - Rerelease [`Menubar`](https://kobalte.dev/docs/core/components/menubar), removed by mistake in `0.12.0`.

## 0.12.0

### Minor Changes

- 7252051: ## v0.12.0 (January 14, 2024)

  **Breaking changes**

  - [#299](https://github.com/kobaltedev/kobalte/pull/299)
  - `"@internationalized/message"` is no longer required in `ssr.noExternal` for [SSR with vite/SolidStart](https://kobalte.dev/docs/core/overview/ssr).
  - `Breadcrumbs.Root` exposes a new [`translations` prop for localization](https://kobalte.dev/docs/core/components/breadcrumbs#breadcrumbsroot).
  - `Combobox.Root` exposes a new [`translations` prop for localization](https://kobalte.dev/docs/core/components/combobox#comboboxroot).
  - `Dialog.Root` exposes a new [`translations` prop for localization](https://kobalte.dev/docs/core/components/dialog#dialogroot).
  - `Popover.Root` exposes a new [`translations` prop for localization](https://kobalte.dev/docs/core/components/popover#popoverroot).
  - `Toast.Region` exposes a new [`translations` prop for localization](https://kobalte.dev/docs/core/components/toast#toastregion).
  - `Toast.Root` exposes a new [`translations` prop for localization](https://kobalte.dev/docs/core/components/toast#toastroot).

  **New features**

  - [#301](https://github.com/kobaltedev/kobalte/pull/301)

  **Bug fixes**

  - [#292](https://github.com/kobaltedev/kobalte/pull/292)
  - [#295](https://github.com/kobaltedev/kobalte/pull/295)

## 0.11.2

### Patch Changes

- 677f256: added `Slider` component

## 0.11.1

### Patch Changes

- 321e54c: changeset v0.11.1

  **New features**

  - Added `Skeleton` component.

  **Bug fixes**

  - [#264](https://github.com/kobaltedev/kobalte/pull/264)
  - [#272](https://github.com/kobaltedev/kobalte/pull/272)

## 0.11.0

### Minor Changes

- fb427bf: fix #249, #250, #252

### Patch Changes

- Updated dependencies [fb427bf]
  - @kobalte/utils@0.9.0

## 0.10.0

### Minor Changes

- d0e2414: Add Pagination component + bug fixes

### Patch Changes

- Updated dependencies [d0e2414]
  - @kobalte/utils@0.8.0

## 0.9.8

### Patch Changes

- d6b6a64: fix #230

## 0.9.7

### Patch Changes

- 9096706: fix: #226

## 0.9.6

### Patch Changes

- 2ad7923: fix #213, #214
- Updated dependencies [2ad7923]
  - @kobalte/utils@0.7.2

## 0.9.5

### Patch Changes

- db7cc8d: fix:

  - #205
  - #206
  - #207
  - remove Kobalte UI colors

## 0.9.4

### Patch Changes

- ae0ca30: fix: #195

## 0.9.3

### Patch Changes

- 218c6bd: ## Bug fixes

  - [#187](https://github.com/kobaltedev/kobalte/pull/187)
  - [#188](https://github.com/kobaltedev/kobalte/pull/188)
  - [#191](https://github.com/kobaltedev/kobalte/pull/191)

## 0.9.2

### Patch Changes

- 1b87fc6: fix exports in `@kobalte/utils`
- Updated dependencies [1b87fc6]
  - @kobalte/utils@0.7.1

## 0.9.1

### Patch Changes

- 24aeebb: v0.9.1

## 0.9.0

### Minor Changes

- 9b52a46: ## Breaking changes

  - Update minimum required `solid-js` version to `1.7.0`.
  - For all components having the following props:
    - `isDisabled` prop is now `disabled`.
    - `isRequired` prop is now `required`.
    - `isReadOnly` prop is now `readOnly`.
    - `isOpen` prop is now `open`.
    - `isPressed` prop is now `pressed`.
    - `isChecked` prop is now `checked`.
    - `isIndeterminate` prop is now `indeterminate`.
    - `isModal` prop is now `modal`.
    - `isPersistent` prop is now `persistent`.
    - `defaultIsOpen` prop is now `defaultOpen`.
    - `defaultIsChecked` prop is now `defaultChecked`.
    - `defaultIsPressed` prop is now `defaultPressed`.
    - `onValueChange` prop is now `onChange`.
    - `onCheckedChange` prop is now `onChange`.
    - `onPressedChange` prop is now `onChange`.
  - `MultiSelect` has been removed, use `<Select.Root multiple>` instead.
  - `Select`:
    - `value`, `defaultValue` and `onChange` prop uses same type as `Select` options instead of `string`.
    - `valueComponent` prop has been removed, use `Select.Value` render prop instead.

  ## New features

  - Added `Combobox` component.
  - Added `Tooltip` component.
  - Added support for multiple `Toast.Region`.

  ## Bug fixes

  - [#164](https://github.com/kobaltedev/kobalte/pull/164)
  - [#166](https://github.com/kobaltedev/kobalte/pull/166)
  - [#167](https://github.com/kobaltedev/kobalte/pull/167)
  - [#174](https://github.com/kobaltedev/kobalte/pull/174)

### Patch Changes

- Updated dependencies [9b52a46]
  - @kobalte/utils@0.7.0

## 0.8.2

### Patch Changes

- 8a1b75a: fix: #160

## 0.8.1

### Patch Changes

- 4d669ee: fix: `Select.Root` missing type definition

## 0.8.0

### Minor Changes

- 721c0ad: ## Breaking changes

  - `Select` and `MultiSelect`:
    - `.Root` component renders a `div` by default.
    - renderItem prop is now itemComponent.
    - renderSection prop is now sectionComponent.
    - renderValue prop is now valueComponent.

  ## New features

  - Added `AlertDialog` component.
  - Added `Toast` component.
  - Ability to clear and remove an item from selection in `Select.Value` and `MultiSelect.Value` using the `.Root`’s valueComponent prop.
  - `Select` and `MultiSelect` better integration with form libraries.

  ## Bug fixes

  - #146
  - #147
  - #148
  - #150
  - #152
  - #153

## 0.7.4

### Patch Changes

- 2b46afb: Unnecessary re-renders when using polymorphic `<As>` component.

## 0.7.3

### Patch Changes

- 20cd441: fix #118

## 0.7.2

### Patch Changes

- 81d2e40: fix: nexgen ts module resolutions
- Updated dependencies [81d2e40]
  - @kobalte/utils@0.6.1

## 0.7.1

### Patch Changes

- b8fd112: New scroll-lock implementation + export all components props type

## 0.7.0

### Minor Changes

- 0a1b042: New Select and Polymorphism API

### Patch Changes

- Updated dependencies [0a1b042]
  - @kobalte/utils@0.6.0

## 0.6.2

### Patch Changes

- 1734b1e: fix: #119

## 0.6.1

### Patch Changes

- 056ed63: Add `data-closed` attribute.
- Updated dependencies [056ed63]
  - @kobalte/utils@0.5.1

## 0.6.0

### Minor Changes

- 975d526: v0.6.0

### Patch Changes

- Updated dependencies [975d526]
  - @kobalte/utils@0.5.0

## 0.5.0

### Minor Changes

- 3b9d8de: - Added `Accordion` component.
  - Added `Breadcrumbs` component.
  - Added `Collapsible` component.
  - Added `Image` component.
  - Added `Progress` component.
  - Fix #78

### Patch Changes

- Updated dependencies [3b9d8de]
  - @kobalte/utils@0.4.0

## 0.4.0

### Minor Changes

- a71c1fb: fix #57, #58, #62, #64

## 0.3.1

### Patch Changes

- 6457a2b: fix #39 and #50

## 0.3.0

### Minor Changes

- 828eba6: Improve tree shaking

### Patch Changes

- Updated dependencies [828eba6]
  - @kobalte/utils@0.3.0

## 0.2.0

### Minor Changes

- b2ecae7: - Added `TextField` component.
  - Performance improvement.

### Patch Changes

- Updated dependencies [b2ecae7]
  - @kobalte/utils@0.2.0

## 0.1.0

### Minor Changes

- bb44c6a: Initial release

### Patch Changes

- Updated dependencies [bb44c6a]
  - @kobalte/utils@0.1.0
