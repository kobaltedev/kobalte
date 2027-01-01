import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { merge, omit, type Ref, untrack } from "solid-js";

import {
	type FormControlDataSet,
	useFormControlContext,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useEditableContext } from "./editable-context.tsx";

export interface EditablePreviewOptions {}

export interface EditablePreviewCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onDblClick: JSX.EventHandlerUnion<T, MouseEvent>;
	"aria-describedby": string | undefined;

	/** The content of the preview. Defaults to the value, or the placeholder when it is empty. */
	children: JSX.Element;
}

export interface EditablePreviewRenderProps
	extends EditablePreviewCommonProps,
		FormControlDataSet {
	hidden: boolean | undefined;
	tabindex: number | undefined;
	role: "button" | undefined;
	"aria-labelledby": string | undefined;
	"aria-invalid": "true" | undefined;
	"data-placeholder-shown": string | undefined;
}

export type EditablePreviewProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = EditablePreviewOptions & Partial<EditablePreviewCommonProps<ElementOf<T>>>;

/**
 * Displays the value (or the placeholder) while not editing. Depending on
 * `activationMode`, focusing, clicking or double clicking it enters edit mode.
 */
export function EditablePreview<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, EditablePreviewProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useEditableContext();

	const defaultId = untrack(() => context.generateId("preview"));

	const local = merge({ id: defaultId }, props as EditablePreviewProps);

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => local.id ?? defaultId;

	const others = omit(
		local,
		"id",
		"ref",
		"onKeyDown",
		"onFocus",
		"onClick",
		"onDblClick",
		"aria-describedby",
		"children",
	);

	const onFocus: JSX.EventHandlerUnion<HTMLElement, FocusEvent> = (e) => {
		callHandler(e, local.onFocus);

		if (context.activationMode() === "focus" && !context.isRestoringFocus()) {
			context.edit();
		}
	};

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, local.onClick);

		if (context.activationMode() === "click") {
			context.edit();
		}
	};

	const onDblClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, local.onDblClick);

		if (context.activationMode() === "dblclick") {
			context.edit();
		}
	};

	// Focus returns to the preview after submitting or cancelling, so keyboard
	// users can start editing again from it, whatever the activation mode.
	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		callHandler(e, local.onKeyDown);

		if (
			e.defaultPrevented ||
			e.isComposing ||
			!isActivatable() ||
			context.isEditing()
		) {
			return;
		}

		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault();
			context.edit();
		}
	};

	const isActivatable = () =>
		context.isInteractive() && context.activationMode() !== "none";

	// A tab stop whenever it can start editing (on focus, or with Enter/Space
	// in the click modes). With activationMode "none" it stays programmatically
	// focusable so focus can return to it after editing.
	const tabindex = () => {
		if (!context.isInteractive()) {
			return undefined;
		}

		return isActivatable() ? 0 : -1;
	};

	return (
		<Polymorphic<EditablePreviewRenderProps>
			as="span"
			id={id()}
			ref={[context.setPreviewRef, untrack(() => local.ref)]}
			hidden={context.isEditing()}
			tabindex={tabindex()}
			role={isActivatable() ? "button" : undefined}
			aria-labelledby={
				isActivatable() && formControlContext.labelId()
					? `${formControlContext.labelId()} ${id()}`
					: undefined
			}
			aria-describedby={
				isActivatable()
					? formControlContext.getAriaDescribedBy(local["aria-describedby"])
					: local["aria-describedby"]
			}
			aria-invalid={
				isActivatable() && formControlContext.validationState() === "invalid"
					? "true"
					: undefined
			}
			onKeyDown={onKeyDown}
			onFocus={onFocus}
			onClick={onClick}
			onDblClick={onDblClick}
			data-placeholder-shown={context.isValueEmpty() ? "" : undefined}
			{...formControlContext.dataset()}
			{...others}
		>
			{local.children ??
				(context.isValueEmpty() ? context.placeholder() : context.value())}
		</Polymorphic>
	);
}
