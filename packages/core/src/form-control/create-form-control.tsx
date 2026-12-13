import { createFormControl as _createFormControl } from "@solid-primitives/a11y";
import { access } from "@solid-primitives/utils";
import { isServer } from "@solidjs/web";
import { onSettled, untrack } from "solid-js";

import type { FormControlContextValue } from "./form-control-context.tsx";
import { useFormValidationContext } from "./form-validation-context.ts";
import { useInheritedFormState } from "./inherited-form-state-context.ts";

export type { CreateFormControlProps } from "@solid-primitives/a11y";

export const FORM_CONTROL_PROP_NAMES = [
	"id",
	"name",
	"validationState",
	"required",
	"disabled",
	"readOnly",
] as const;

const NO_ERRORS: string[] = [];

export function createFormControl(
	props: Parameters<typeof _createFormControl>[0],
) {
	const context = _createFormControl(props);

	// A `Form` distributes its errors (server errors and native constraint
	// messages) by the control's explicit `name`. An error wins over a
	// `"valid"` prop. Outside a `Form` the original accessors are kept as is.
	const form = useFormValidationContext();

	const name = (): string | undefined => access(props.name);

	const errors = (): string[] => {
		if (!form) return NO_ERRORS;
		const n = name();
		return n ? form.getErrors(n) : NO_ERRORS;
	};

	const validationState: FormControlContextValue["validationState"] = form
		? () => (errors().length > 0 ? "invalid" : context.validationState())
		: context.validationState;

	// A grouping component (e.g. `Fieldset`) may disable every form control
	// rendered inside it. OR its state into the control's own `disabled`, so
	// every part that reads `isDisabled()` or `dataset()` follows it.
	const inherited = useInheritedFormState();

	const isDisabled = (): boolean | undefined =>
		inherited?.isDisabled() ? true : context.isDisabled();

	const isReadOnly = (): boolean | undefined =>
		inherited?.isReadOnly?.() ? true : context.isReadOnly();

	const dataset: FormControlContextValue["dataset"] =
		inherited || form
			? () => {
					const state = validationState();
					return {
						...context.dataset(),
						"data-valid": state === "valid" ? "" : undefined,
						"data-invalid": state === "invalid" ? "" : undefined,
						"data-disabled": isDisabled() ? "" : undefined,
						"data-readonly": isReadOnly() ? "" : undefined,
					};
				}
			: context.dataset;

	// The parts register their id in an effect, and effects don't run on the
	// server, so the associations between them (`for`, `aria-labelledby` and
	// `aria-describedby`) are missing from the server-rendered HTML. Fall back
	// to the id every part generates by default (`${id}-label`, `${id}-input`,
	// …) so the whole field is associated in the response a no-JavaScript
	// visitor gets. A registered id always wins, so a custom id passed by the
	// caller is used as soon as its part registers it.
	const defaultId =
		(registered: () => string | undefined, part: string) =>
		(): string | undefined =>
			registered() ?? (isServer ? context.generateId(part) : undefined);

	const labelId = defaultId(context.labelId, "label");
	const fieldId = defaultId(context.fieldId, "input");
	const descriptionId = defaultId(context.descriptionId, "description");
	// The error message registers its id while mounted, whatever the validation
	// state, so the field only references it while invalid.
	const errorMessageId = (): string | undefined => {
		if (validationState() !== "invalid") return undefined;

		return (
			context.errorMessageId() ??
			(isServer ? context.generateId("error-message") : undefined)
		);
	};

	const formControlContext: FormControlContextValue = {
		...context,
		validationState,
		errors,
		isDisabled,
		isReadOnly,
		dataset,
		labelId,
		fieldId,
		descriptionId,
		errorMessageId,
		getAriaLabelledBy: (
			fieldId: string | undefined,
			fieldAriaLabel: string | undefined,
			fieldAriaLabelledBy: string | undefined,
		) => {
			const hasAriaLabelledBy =
				fieldAriaLabelledBy != null || labelId() != null;

			return (
				[
					fieldAriaLabelledBy,
					labelId(),
					hasAriaLabelledBy && fieldAriaLabel != null ? fieldId : undefined,
				]
					.filter(Boolean)
					.join(" ") || undefined
			);
		},
		getAriaDescribedBy: (fieldAriaDescribedBy: string | undefined) =>
			[descriptionId(), errorMessageId(), fieldAriaDescribedBy]
				.filter(Boolean)
				.join(" ") || undefined,
	};

	if (form) {
		// `generateId` is `${id}-${part}`, so the root id is what precedes the
		// separator of an empty part.
		const rootId = () => context.generateId("").slice(0, -1);

		// The returned unregister becomes onSettled's cleanup: Solid 2.0.5 throws
		// REACTIVE_WRITE_IN_OWNED_SCOPE when a write runs inside `onCleanup`, and
		// the provider's unregister may write its own state.
		onSettled(() =>
			untrack(() =>
				form.registerControl({
					name,
					rootId,
					fieldId: context.fieldId,
					isInvalid: () => validationState() === "invalid",
				}),
			),
		);
	}

	return { formControlContext };
}
