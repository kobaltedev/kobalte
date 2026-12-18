import type { ValidationState } from "@kobalte/utils";
import { access } from "@solid-primitives/utils";
import { isServer, type ValidComponent } from "@solidjs/web";
import {
	createSignal,
	createUniqueId,
	merge,
	omit,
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
import { createTagName } from "../primitives/index.ts";
import { FieldsetLegendContext } from "./fieldset-context.tsx";

export interface FieldsetRootOptions {
	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * Whether the fieldset is disabled.
	 * Every Kobalte form control rendered inside it is disabled too, and so is
	 * every nested fieldset.
	 */
	disabled?: boolean;

	/** Whether the fieldset should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;
}

export interface FieldsetRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	"aria-label"?: string;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
}

export interface FieldsetRootRenderProps
	extends FieldsetRootCommonProps,
		FormControlDataSet {
	disabled: boolean | undefined;
	role: "group" | undefined;
	"aria-disabled": "true" | undefined;
}

export type FieldsetRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = FieldsetRootOptions & Partial<FieldsetRootCommonProps<ElementOf<T>>>;

/**
 * Groups related form controls under a common legend.
 * Disabling the fieldset disables every Kobalte form control rendered inside it.
 */
export function FieldsetRoot<T extends ValidComponent = "fieldset">(
	props: PolymorphicProps<T, FieldsetRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultId = `fieldset-${createUniqueId()}`;

	const mergedProps = merge({ id: defaultId }, props as FieldsetRootProps);

	const others = omit(
		mergedProps,
		"ref",
		"id",
		"disabled",
		"validationState",
		"aria-labelledby",
		"aria-describedby",
	);

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => access(mergedProps.id) ?? defaultId;

	// The form control wrapper ORs the parent fieldset's disabled state into
	// this one, so nested fieldsets inherit it without extra work here.
	const { formControlContext } = createFormControl({
		id,
		disabled: () => mergedProps.disabled,
		validationState: () => mergedProps.validationState,
	});

	const isDisabled = () => formControlContext.isDisabled() ?? false;

	const inheritedFormState: InheritedFormStateValue = {
		isDisabled,
	};

	const [registeredLegendId, setRegisteredLegendId] = createSignal<
		string | undefined
	>(undefined, { ownedWrite: true });

	const registerLegend = (legendId: string) => {
		setRegisteredLegendId(legendId);
		return () =>
			setRegisteredLegendId((prev) => (prev === legendId ? undefined : prev));
	};

	const tagName = createTagName(ref, () => {
		const as = (mergedProps as { as?: ValidComponent }).as;
		return typeof as === "string" ? as : "fieldset";
	});

	const isNativeFieldset = () => tagName() === "fieldset";

	const legendId = () =>
		registeredLegendId() ??
		(isServer &&
		mergedProps["aria-label"] == null &&
		mergedProps["aria-labelledby"] == null
			? formControlContext.generateId("legend")
			: undefined);

	const ariaLabelledBy = () => {
		const userLabelledBy = mergedProps["aria-labelledby"];
		if (isNativeFieldset()) return userLabelledBy;

		const legend = legendId();
		const hasAriaLabelledBy = userLabelledBy != null || legend != null;

		return (
			[
				userLabelledBy,
				legend,
				hasAriaLabelledBy && others["aria-label"] != null ? id() : undefined,
			]
				.filter(Boolean)
				.join(" ") || undefined
		);
	};

	return (
		<FormControlContext value={formControlContext}>
			<InheritedFormStateContext value={inheritedFormState}>
				<FieldsetLegendContext value={{ registerLegend }}>
					<Polymorphic<FieldsetRootRenderProps>
						as="fieldset"
						ref={[setRef, untrack(() => mergedProps.ref)]}
						id={id()}
						role={isNativeFieldset() ? undefined : "group"}
						disabled={isNativeFieldset() ? isDisabled() : undefined}
						aria-disabled={
							!isNativeFieldset() && isDisabled() ? "true" : undefined
						}
						aria-labelledby={ariaLabelledBy()}
						aria-describedby={formControlContext.getAriaDescribedBy(
							mergedProps["aria-describedby"],
						)}
						{...formControlContext.dataset()}
						{...others}
					/>
				</FieldsetLegendContext>
			</InheritedFormStateContext>
		</FormControlContext>
	);
}
