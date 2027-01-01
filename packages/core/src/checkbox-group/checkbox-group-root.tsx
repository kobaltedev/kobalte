import type { ValidationState } from "@kobalte/utils";
import { createControllableArraySignal } from "@solid-primitives/controlled-signal";
import { createFormResetListener } from "@solid-primitives/form";
import { access } from "@solid-primitives/utils";
import type { ValidComponent } from "@solidjs/web";
import {
	createMemo,
	createSignal,
	createUniqueId,
	flush,
	omit,
	type Ref,
	untrack,
} from "solid-js";
import {
	createFormControl,
	FORM_CONTROL_PROP_NAMES,
	FormControlContext,
	type FormControlDataSet,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	CheckboxGroupContext,
	type CheckboxGroupContextValue,
} from "./checkbox-group-context.tsx";

export interface CheckboxGroupRootOptions {
	/** The controlled values of the checked checkboxes. */
	value?: string[];

	/**
	 * The values of the checkboxes that should be checked when initially rendered.
	 * Useful when you do not need to control the state of the checkboxes.
	 */
	defaultValue?: string[];

	/** Event handler called when the checked values change. */
	onChange?: (value: string[]) => void;

	/**
	 * Every value a "select all" checkbox (a `Checkbox` with the `parent` prop)
	 * controls. Required for the parent checkbox to work.
	 */
	allValues?: string[];

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * The name of the checkbox group.
	 * Every checked checkbox submits its value under this name with its owning form.
	 */
	name?: string;

	/** Whether the checkbox group should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/**
	 * Whether the user must check at least one checkbox.
	 * Presentational only (`data-required`); native checkboxes have no group-level `required`.
	 */
	required?: boolean;

	/** Whether every checkbox in the group is disabled. */
	disabled?: boolean;

	/** Whether every checkbox in the group is read only. */
	readOnly?: boolean;
}

export interface CheckboxGroupRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
	"aria-label"?: string;
}

export interface CheckboxGroupRootRenderProps
	extends CheckboxGroupRootCommonProps,
		FormControlDataSet {
	role: "group";
	"aria-disabled": "true" | undefined;
}

export type CheckboxGroupRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CheckboxGroupRootOptions &
	Partial<CheckboxGroupRootCommonProps<ElementOf<T>>>;

/**
 * A set of checkboxes that share one value: the list of the checked checkboxes' values.
 */
export function CheckboxGroupRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CheckboxGroupRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultId = `checkboxgroup-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{
			id: defaultId,
		},
		props as CheckboxGroupRootProps,
	);

	const formControlProps = omit(
		mergedProps,
		"ref",
		"value",
		"defaultValue",
		"onChange",
		"allValues",
		"aria-labelledby",
		"aria-describedby",
	) as unknown as typeof mergedProps;
	const others = omit(
		mergedProps,
		"ref",
		"value",
		"defaultValue",
		"onChange",
		"allValues",
		"aria-labelledby",
		"aria-describedby",
		...FORM_CONTROL_PROP_NAMES,
	);

	const [value, setValue] = createControllableArraySignal<string>({
		value: () => mergedProps.value,
		defaultValue: () => mergedProps.defaultValue,
		onChange: (value) => mergedProps.onChange?.(value),
	});

	const { formControlContext } = createFormControl(formControlProps);

	createFormResetListener(ref, () => {
		setValue(mergedProps.defaultValue ?? []);
		// Update the inputs now: the native reset that follows this event puts back
		// their `defaultChecked`, which is in sync with the state.
		flush();
	});

	const ariaLabelledBy = () => {
		return formControlContext.getAriaLabelledBy(
			access(formControlProps.id),
			others["aria-label"],
			mergedProps["aria-labelledby"],
		);
	};

	const ariaDescribedBy = () => {
		return formControlContext.getAriaDescribedBy(
			mergedProps["aria-describedby"],
		);
	};

	const canChange = () =>
		!untrack(() => formControlContext.isDisabled()) &&
		!untrack(() => formControlContext.isReadOnly());

	// A write is invisible to reads until the next flush, so several updates in
	// the same frame (e.g. two clicks dispatched synchronously) would each start
	// from the committed value and drop the previous one. Chain them on the last
	// value written in this frame instead.
	let pending: string[] | undefined;

	const update = (next: (current: string[]) => string[]) => {
		if (!canChange()) {
			return;
		}

		const current = pending ?? untrack(value);
		const nextValue = next(current);

		if (nextValue === current) {
			return;
		}

		if (pending === undefined) {
			queueMicrotask(() => {
				pending = undefined;
			});
		}
		pending = nextValue;

		setValue(nextValue);
	};

	const isChecked = (itemValue: string) => value().includes(itemValue);

	const setChecked = (itemValue: string, checked: boolean) => {
		update((current) => {
			const has = current.includes(itemValue);

			if (checked) {
				return has ? current : [...current, itemValue];
			}

			return has ? current.filter((v) => v !== itemValue) : current;
		});
	};

	const isAllChecked = createMemo(() => {
		const all = mergedProps.allValues;
		if (!all || all.length === 0) {
			return false;
		}

		const current = value();
		return all.every((v) => current.includes(v));
	});

	const isSomeChecked = createMemo(() => {
		const all = mergedProps.allValues;
		const current = value();

		if (!all) {
			return current.length > 0;
		}

		return all.some((v) => current.includes(v));
	});

	const setAllChecked = (checked: boolean) => {
		const all = untrack(() => mergedProps.allValues) ?? [];

		update((current) => {
			if (checked) {
				const missing = all.filter((v) => !current.includes(v));
				return missing.length > 0 ? [...current, ...missing] : current;
			}

			const next = current.filter((v) => !all.includes(v));
			return next.length === current.length ? current : next;
		});
	};

	const context: CheckboxGroupContextValue = {
		value,
		allValues: () => mergedProps.allValues,
		name: () => formControlContext.name(),
		isDisabled: () => formControlContext.isDisabled() ?? false,
		isReadOnly: () => formControlContext.isReadOnly() ?? false,
		validationState: () => formControlContext.validationState(),
		isChecked,
		setChecked,
		toggleValue: (itemValue) =>
			setChecked(itemValue, !untrack(() => isChecked(itemValue))),
		isAllChecked,
		isSomeChecked,
		setAllChecked,
	};

	return (
		<FormControlContext value={formControlContext}>
			<CheckboxGroupContext value={context}>
				<Polymorphic<CheckboxGroupRootRenderProps>
					as="div"
					ref={[setRef, untrack(() => mergedProps.ref)]}
					role="group"
					id={access(formControlProps.id)!}
					aria-disabled={formControlContext.isDisabled() ? "true" : undefined}
					aria-labelledby={ariaLabelledBy()}
					aria-describedby={ariaDescribedBy()}
					{...formControlContext.dataset()}
					{...others}
				/>
			</CheckboxGroupContext>
		</FormControlContext>
	);
}
