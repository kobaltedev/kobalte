import type { Orientation } from "@kobalte/utils";
import { isDev, type JSX, type ValidComponent } from "@solidjs/web";
import {
	type Component,
	createEffect,
	createSignal,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import * as CheckboxGroup from "../checkbox-group/index.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import {
	createControllableArraySignal,
	createControllableSignal,
} from "../primitives/index.ts";
import * as RadioGroup from "../radio-group/index.tsx";
import {
	ChipGroupContext,
	type ChipGroupContextValue,
} from "./chip-group-context.tsx";

interface ChipGroupBaseOptions {
	/** Whether the whole group is disabled. */
	disabled?: boolean;

	/** Whether the whole group is read only. */
	readOnly?: boolean;

	/** The axis the chips are laid out along. Defaults to `"horizontal"`. */
	orientation?: Orientation;

	/**
	 * The name of the group, used when submitting an HTML form. Each checked
	 * chip submits its `value` under this name.
	 */
	name?: string;

	/** A unique identifier for the group. */
	id?: string;
}

export interface ChipGroupSingleOptions extends ChipGroupBaseOptions {
	/** Whether more than one chip can be checked. */
	multiple?: false;

	/** The controlled value of the checked chip. `null` when none is checked. */
	value?: string | null;

	/** The value of the checked chip when initially rendered. */
	defaultValue?: string;

	/** Event handler called when the checked chip changes. */
	onChange?: (value: string | null) => void;
}

export interface ChipGroupMultipleOptions extends ChipGroupBaseOptions {
	/** Whether more than one chip can be checked. */
	multiple: true;

	/** The controlled values of the checked chips. */
	value?: string[];

	/** The values of the checked chips when initially rendered. */
	defaultValue?: string[];

	/** Event handler called when the checked chips change. */
	onChange?: (value: string[]) => void;
}

export type ChipGroupOptions =
	ChipGroupSingleOptions | ChipGroupMultipleOptions;

export interface ChipGroupCommonProps<T extends HTMLElement = HTMLElement> {
	ref: Ref<T>;
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
}

export interface ChipGroupRenderProps extends ChipGroupCommonProps {
	"data-orientation": Orientation;
	children: JSX.Element;
}

export type ChipGroupProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ChipGroupOptions &
	Partial<ChipGroupCommonProps<ElementOf<T>>> & { children?: JSX.Element };

/**
 * A set of checkable chips. A single selection group is a `RadioGroup` of
 * radio chips; a `multiple` group is a `CheckboxGroup` of checkbox chips.
 * The checked state, keyboard behavior and form submission come from those
 * components.
 */
export function ChipGroup<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ChipGroupProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const mergedProps = merge(
		{ orientation: "horizontal" as Orientation },
		props as ChipGroupProps,
	);

	// Switching between radio and checkbox semantics after the first render
	// isn't supported: the chips would have to be recreated.
	const isMultiple = untrack(() => mergedProps.multiple === true);

	if (isDev) {
		let warnedMultiple = false;
		createEffect(
			() => (mergedProps.multiple === true) !== isMultiple,
			(changed) => {
				if (!changed || warnedMultiple) return;
				warnedMultiple = true;
				console.warn(
					"[kobalte]: Changing `multiple` on `Chip.Group` after creation is not supported. Mount a new `Chip.Group` instead.",
				);
			},
		);
	}

	const others = omit(
		mergedProps,
		"ref",
		"multiple",
		"value",
		"defaultValue",
		"onChange",
		"orientation",
	);

	const context: ChipGroupContextValue = {
		isMultiple: () => isMultiple,
		isDisabled: () => mergedProps.disabled ?? false,
		isReadOnly: () => mergedProps.readOnly ?? false,
		orientation: () => mergedProps.orientation,
		ref,
		removeValue: () => {},
	};

	if (isMultiple) {
		const multipleProps = mergedProps as ChipGroupMultipleOptions;

		const [value, setValue] = createControllableArraySignal<string>({
			value: () => multipleProps.value,
			defaultValue: () => multipleProps.defaultValue,
			onChange: (next) => multipleProps.onChange?.(next),
		});

		context.removeValue = (removed) => {
			const current = untrack(value) ?? [];
			if (current.includes(removed)) {
				setValue(current.filter((v) => v !== removed));
			}
		};

		return (
			<ChipGroupContext value={context}>
				<CheckboxGroup.Root<
					Component<
						Omit<
							ChipGroupRenderProps,
							keyof CheckboxGroup.CheckboxGroupRootRenderProps
						>
					>
				>
					ref={[setRef, untrack(() => mergedProps.ref)]}
					value={value()}
					defaultValue={multipleProps.defaultValue}
					onChange={setValue}
					data-orientation={mergedProps.orientation}
					{...(others as any)}
				/>
			</ChipGroupContext>
		);
	}

	const singleProps = mergedProps as ChipGroupSingleOptions;

	const [value, setValue] = createControllableSignal<string | null>({
		value: () => singleProps.value,
		defaultValue: () => singleProps.defaultValue ?? null,
		onChange: (next) => singleProps.onChange?.(next ?? null),
	});

	context.removeValue = (removed) => {
		if (untrack(value) === removed) {
			setValue(null);
		}
	};

	context.syncCheckedInputs = () => {
		const root = untrack(ref);
		if (root == null) {
			return;
		}
		const current = untrack(value);
		for (const input of root.querySelectorAll<HTMLInputElement>(
			"input[data-kb-chip-input]",
		)) {
			input.checked = current != null && input.value === current;
		}
	};

	return (
		<ChipGroupContext value={context}>
			<RadioGroup.Root<
				Component<
					Omit<ChipGroupRenderProps, keyof RadioGroup.RadioGroupRootRenderProps>
				>
			>
				ref={[setRef, untrack(() => mergedProps.ref)]}
				// `RadioGroup` has no "nothing checked" value; an empty string
				// matches no chip.
				value={value() ?? ""}
				defaultValue={singleProps.defaultValue}
				onChange={(next: string) => setValue(next === "" ? null : next)}
				orientation={mergedProps.orientation}
				data-orientation={mergedProps.orientation}
				{...(others as any)}
			/>
		</ChipGroupContext>
	);
}
