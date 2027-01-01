import { createControllableSignal } from "@solid-primitives/controlled-signal";
import { createFormResetListener } from "@solid-primitives/form";
import { parseColor } from "@solid-primitives/utils/colors";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createMemo,
	createSignal,
	createUniqueId,
	omit,
	type Ref,
	untrack,
	useContext,
} from "solid-js";
import { ColorPickerContext } from "../color-picker/color-picker-context.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	TextFieldRoot,
	type TextFieldRootOptions,
	type TextFieldRootRenderProps,
} from "../text-field/text-field-root.tsx";
import {
	ColorFieldContext,
	type ColorFieldContextValue,
} from "./color-field-context.tsx";

export interface ColorFieldRootOptions extends TextFieldRootOptions {}

export interface ColorFieldRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
}

export interface ColorFieldRootRenderProps
	extends ColorFieldRootCommonProps,
		TextFieldRootRenderProps {}

export type ColorFieldRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorFieldRootOptions & Partial<ColorFieldRootCommonProps<ElementOf<T>>>;

export function ColorFieldRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorFieldRootProps<T>>,
) {
	const defaultId = `colorfield-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{ id: defaultId },
		props as ColorFieldRootProps,
	);

	const others = omit(mergedProps, "ref", "value", "defaultValue", "onChange");

	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	// Inside a ColorPicker, a color field with no value of its own edits a
	// draft of the picker's color as hex. Typing edits the draft only; blur and
	// Enter commit it to the picker.
	const picker = useContext(ColorPickerContext);
	const bound = () => picker != null && mergedProps.value === undefined;
	const [draft, setDraft] = createSignal(() =>
		picker ? picker.value().toString("hex") : "",
	);

	const defaultValue = createMemo(() => {
		let defaultValue = mergedProps.defaultValue;
		try {
			defaultValue = parseColor(
				defaultValue?.startsWith("#") ? defaultValue : `#${defaultValue}`,
			).toString("hex");
		} catch {
			defaultValue = "";
		}
		return defaultValue;
	});

	const [value, setValue] = createControllableSignal<string>({
		value: () => (bound() ? draft() : mergedProps.value),
		defaultValue,
		onChange: (value) => {
			if (bound()) {
				setDraft(value);
			}
			mergedProps.onChange?.(value);
		},
	});

	// The TextField resets itself to its own default on form reset, which
	// would leave the draft empty. Re-derive it once the picker has reset.
	createFormResetListener(ref, () => {
		if (bound()) {
			queueMicrotask(() => setDraft(picker!.value().toString("hex")));
		}
	});

	const commitDraft = () => {
		const text = untrack(value) ?? "";
		const current = untrack(() => picker!.value());
		const currentHex = current.toString("hex");

		let parsed: ReturnType<typeof parseColor>;
		try {
			parsed = parseColor(text.startsWith("#") ? text : `#${text}`);
		} catch {
			// Invalid (or empty): revert to the picker's color.
			setValue(currentHex);
			return;
		}

		const nextHex = parsed.toString("hex");

		if (nextHex !== text) {
			setValue(nextHex);
		}

		// An unchanged hex keeps the picker's color (and its hue at saturation 0).
		if (nextHex === currentHex) {
			return;
		}

		picker!.setAndCommit(
			parsed
				.toFormat(current.getColorSpace())
				.withChannelValue("alpha", current.getChannelValue("alpha")),
		);
	};

	const onKeyDown = (e: KeyboardEvent) => {
		if (e.key === "Enter" && bound()) {
			commitDraft();
		}
	};

	const [prevValue, setPrevValue] = createSignal(untrack(value));

	const onChange = (value: string) => {
		if (isAllowedInput(value)) {
			setValue(value);
		}
	};

	const onBlur: JSX.EventHandlerUnion<HTMLInputElement, FocusEvent> = (_e) => {
		if (bound()) {
			commitDraft();
			return;
		}
		if (!value()!.length) {
			setPrevValue("");
			return;
		}
		let newValue: string;
		try {
			newValue = parseColor(
				value()!.startsWith("#") ? value()! : `#${value()}`,
			).toString("hex");
		} catch {
			if (prevValue()) {
				setValue(prevValue()!);
			} else {
				setValue("");
			}
			return;
		}
		setValue(newValue);
		setPrevValue(newValue);
	};

	const context: ColorFieldContextValue = {
		onBlur,
		onKeyDown,
	};

	return (
		<ColorFieldContext value={context}>
			<TextFieldRoot<
				Component<
					Omit<ColorFieldRootRenderProps, keyof TextFieldRootRenderProps>
				>
			>
				ref={[setRef, untrack(() => mergedProps.ref)]}
				value={value()}
				defaultValue={defaultValue()}
				onChange={onChange}
				{...others}
			/>
		</ColorFieldContext>
	);
}

function isAllowedInput(value: string): boolean {
	return value === "" || !!value.match(/^#?[0-9a-f]{0,6}$/i)?.[0];
}
