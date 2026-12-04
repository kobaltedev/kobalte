import {
	type FormInvalidDetails,
	type FormRootCommonProps,
	type FormRootOptions,
	type FormRootProps,
	type FormRootRenderProps,
	type FormValidationBehavior,
	type FormValidationErrors,
	FormRoot as Root,
} from "./form-root.tsx";

export type {
	FormInvalidDetails,
	FormRootCommonProps,
	FormRootOptions,
	FormRootProps,
	FormRootRenderProps,
	FormValidationBehavior,
	FormValidationErrors,
};
export { Root };

export const Form = Object.assign(Root, {});

export { type FormContextValue, useFormContext } from "./form-context.tsx";
