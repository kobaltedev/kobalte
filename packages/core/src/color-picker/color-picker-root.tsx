import type { ValidationState } from "@kobalte/utils";
import {
	createControllableBooleanSignal,
	createControllableSignal,
} from "@solid-primitives/controlled-signal";
import { createFormResetListener } from "@solid-primitives/form";
import { combineStyle } from "@solid-primitives/props";
import {
	COLOR_INTL_TRANSLATIONS,
	type Color,
	parseColor,
} from "@solid-primitives/utils/colors";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	omit,
	onSettled,
	type Ref,
	untrack,
} from "solid-js";
import {
	createFormControl,
	FormControlContext,
	type FormControlDataSet,
	InheritedFormStateContext,
	type InheritedFormStateValue,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { Popover, type PopoverRootOptions } from "../popover/index.tsx";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	COLOR_PICKER_INTL_TRANSLATIONS,
	type ColorPickerIntlTranslations,
} from "./color-picker.intl.ts";
import {
	ColorPickerContext,
	type ColorPickerContextValue,
} from "./color-picker-context.tsx";
import {
	type ColorPickerFormat,
	getFormatColorSpace,
	getFormatString,
	isSameColor,
} from "./utils.ts";

let defaultColor: Color | undefined;
function getDefaultColor(): Color {
	return (defaultColor ??= parseColor("hsb(0, 100%, 100%)"));
}

interface EyeDropperResult {
	sRGBHex: string;
}

interface EyeDropperConstructor {
	new (): { open: () => Promise<EyeDropperResult> };
}

export interface ColorPickerRootOptions
	extends Omit<
		PopoverRootOptions,
		| "anchorRef"
		| "contentRef"
		| "onCurrentPlacementChange"
		| "translations"
		| "id"
	> {
	/** The controlled color. */
	value?: Color;

	/**
	 * The color when initially rendered. Prefer an `hsb` or `hsl` color: an
	 * `rgb` color loses its hue when its saturation reaches 0.
	 * @default hsb(0, 100%, 100%)
	 */
	defaultValue?: Color;

	/** Event handler called when the color changes. */
	onChange?: (value: Color) => void;

	/** Event handler called when an interaction that changes the color ends. */
	onChangeEnd?: (value: Color) => void;

	/** The controlled display format. */
	format?: ColorPickerFormat;

	/**
	 * The display format when initially rendered.
	 * @default "hex"
	 */
	defaultFormat?: ColorPickerFormat;

	/** Event handler called when the display format changes. */
	onFormatChange?: (format: ColorPickerFormat) => void;

	/**
	 * Whether selecting a color in a `ColorSwatchPicker` closes the popover.
	 * @default false
	 */
	closeOnSelect?: boolean;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/** The name submitted by `ColorPicker.HiddenInput`. */
	name?: string;

	/** Whether the color picker should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must pick a color before the owning form can be submitted. */
	required?: boolean;

	/** Whether the color picker and every control inside it is disabled. */
	disabled?: boolean;

	/** Whether the color picker and every control inside it is read only. */
	readOnly?: boolean;

	/** The localized strings of the component. */
	translations?: ColorPickerIntlTranslations;
}

export interface ColorPickerRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	style?: JSX.CSSProperties | string;
	"aria-label"?: string;
	"aria-labelledby"?: string;
	"aria-describedby"?: string;
	children?: JSX.Element;
}

export interface ColorPickerRootRenderProps
	extends ColorPickerRootCommonProps,
		FormControlDataSet {
	role: "group";
	"aria-disabled": "true" | undefined;
}

export type ColorPickerRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorPickerRootOptions & Partial<ColorPickerRootCommonProps<ElementOf<T>>>;

/** Popper and Popover configuration forwarded to the headless `<Popover>`. */
const POPOVER_PROP_NAMES = [
	"modal",
	"preventScroll",
	"forceMount",
	"getAnchorRect",
	"placement",
	"gutter",
	"shift",
	"flip",
	"slide",
	"overlap",
	"sameWidth",
	"fitViewport",
	"hideWhenDetached",
	"detachedPadding",
	"arrowPadding",
	"overflowPadding",
	"boundary",
] as const;

export function ColorPickerRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorPickerRootProps<T>>,
) {
	const defaultId = `colorpicker-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{
			id: defaultId,
			modal: false,
			gutter: 8,
			placement: "bottom-start",
		} as const,
		props as ColorPickerRootProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"style",
		"aria-labelledby",
		"aria-describedby",
		"value",
		"defaultValue",
		"onChange",
		"onChangeEnd",
		"format",
		"defaultFormat",
		"onFormatChange",
		"closeOnSelect",
		"translations",
		"open",
		"defaultOpen",
		"onOpenChange",
		"id",
		"name",
		"validationState",
		"required",
		"disabled",
		"readOnly",
		"children",
		...POPOVER_PROP_NAMES,
	);

	// A plain object, so `merge()` bookkeeping can't leak into `<Popover>`
	// (see `DatePickerRoot`).
	const popoverProps = createMemo(() => {
		const result: Record<string, unknown> = {};
		for (const name of POPOVER_PROP_NAMES) {
			if (name in mergedProps) {
				result[name] = mergedProps[name as keyof typeof mergedProps];
			}
		}
		return result;
	});

	const id = () => mergedProps.id ?? defaultId;

	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const { formControlContext } = createFormControl(
		merge(mergedProps, {
			get id() {
				return id();
			},
		}),
	);

	const isDisabled = () => formControlContext.isDisabled() ?? false;
	const isReadOnly = () => formControlContext.isReadOnly() ?? false;
	const canChange = () => !isDisabled() && !isReadOnly();

	const translations = () =>
		mergedProps.translations ?? COLOR_PICKER_INTL_TRANSLATIONS;

	const defaultValue = () => mergedProps.defaultValue ?? getDefaultColor();

	const [value, setSignal] = createControllableSignal<Color>({
		value: () => mergedProps.value,
		defaultValue,
		onChange: (value) => mergedProps.onChange?.(value),
	});

	const color = () => value() ?? getDefaultColor();

	// Writes are invisible until the next flush, and two bound children may
	// write in the same tick (an area drag and a slider). Keep the latest
	// write so the second one builds on it, and so `commitValue()` reports it.
	let pending: Color | undefined;
	// Whether the color changed since the last `onChangeEnd`.
	let dirty = false;
	// Set while a form reset dispatches, so the reset listeners of bound
	// children can't write over the picker's own reset.
	let resetting = false;

	const setValue = (next: Color) => {
		if (resetting || !untrack(canChange)) {
			return;
		}

		const current = pending ?? untrack(color);

		if (isSameColor(current, next)) {
			return;
		}

		if (pending === undefined) {
			queueMicrotask(() => {
				pending = undefined;
			});
		}

		pending = next;
		dirty = true;
		setSignal(next);
	};

	const commitValue = (next?: Color) => {
		if (!dirty || !untrack(canChange)) {
			return;
		}

		dirty = false;
		mergedProps.onChangeEnd?.(next ?? pending ?? untrack(color));
	};

	const setAndCommit = (next: Color) => {
		setValue(next);
		commitValue(next);
	};

	createFormResetListener(ref, () => {
		pending = undefined;
		dirty = false;
		setSignal(defaultValue());
		setFormat(mergedProps.defaultFormat ?? "hex");

		resetting = true;
		queueMicrotask(() => {
			resetting = false;
		});
	});

	const [format, setFormat] = createControllableSignal<ColorPickerFormat>({
		value: () => mergedProps.format,
		defaultValue: () => mergedProps.defaultFormat ?? "hex",
		onChange: (format) => mergedProps.onFormatChange?.(format),
	});

	const currentFormat = () => format() ?? "hex";

	const formatString = () =>
		getFormatString(currentFormat(), color().getChannelValue("alpha"));

	const colorName = () =>
		color().getChannelValue("alpha") === 0
			? translations().transparent
			: color().getColorName(COLOR_INTL_TRANSLATIONS);

	const [isOpen, setOpen] = createControllableBooleanSignal({
		value: () => mergedProps.open,
		defaultValue: () => mergedProps.defaultOpen,
		onChange: (isOpen) => mergedProps.onOpenChange?.(isOpen),
	});

	// Detected after hydration, so the client's first render matches the
	// server's, where the API never exists.
	const [isEyeDropperSupported, setEyeDropperSupported] = createSignal(false);

	onSettled(() => {
		setEyeDropperSupported(
			typeof window !== "undefined" && "EyeDropper" in window,
		);
	});

	const openEyeDropper = async () => {
		const EyeDropper = (
			window as unknown as { EyeDropper?: EyeDropperConstructor }
		).EyeDropper;

		if (!EyeDropper || !untrack(canChange)) {
			return;
		}

		let result: EyeDropperResult;

		try {
			result = await new EyeDropper().open();
		} catch (error) {
			if ((error as Error | undefined)?.name === "AbortError") {
				return;
			}
			throw error;
		}

		// The eye dropper returns an opaque sRGB color. Keep the current color
		// space and alpha.
		const current = untrack(color);
		const picked = parseColor(result.sRGBHex)
			.toFormat(current.getColorSpace())
			.withChannelValue("alpha", current.getChannelValue("alpha"));

		setAndCommit(picked);
	};

	const context: ColorPickerContextValue = {
		value: color,
		setValue,
		commitValue,
		setAndCommit,
		format: currentFormat,
		setFormat: (format) => setFormat(format),
		colorSpace: () => getFormatColorSpace(currentFormat()),
		formatString,
		valueAsString: () => color().toString(formatString()),
		colorName,
		isDisabled,
		isReadOnly,
		isRequired: () => formControlContext.isRequired() ?? false,
		name: () => mergedProps.name,
		closeOnSelect: () => mergedProps.closeOnSelect ?? false,
		close: () => {
			if (untrack(isOpen)) {
				setOpen(false);
			}
		},
		isEyeDropperSupported,
		openEyeDropper,
		translations,
		generateId: (part) => `${untrack(id)}-${part}`,
	};

	const inheritedFormState: InheritedFormStateValue = {
		isDisabled,
		isReadOnly,
	};

	return (
		<FormControlContext value={formControlContext}>
			<InheritedFormStateContext value={inheritedFormState}>
				<ColorPickerContext value={context}>
					<Popover
						id={id()}
						open={isOpen()}
						onOpenChange={setOpen}
						{...popoverProps()}
					>
						<Polymorphic<ColorPickerRootRenderProps>
							as="div"
							ref={[setRef, untrack(() => mergedProps.ref)]}
							role="group"
							id={id()}
							aria-labelledby={formControlContext.getAriaLabelledBy(
								id(),
								mergedProps["aria-label"],
								mergedProps["aria-labelledby"],
							)}
							aria-describedby={formControlContext.getAriaDescribedBy(
								mergedProps["aria-describedby"],
							)}
							aria-disabled={isDisabled() ? "true" : undefined}
							style={combineStyle(
								{ "--kb-color-picker-value": color().toString("css") },
								mergedProps.style,
							)}
							{...formControlContext.dataset()}
							{...others}
						>
							{mergedProps.children}
						</Polymorphic>
					</Popover>
				</ColorPickerContext>
			</InheritedFormStateContext>
		</FormControlContext>
	);
}
