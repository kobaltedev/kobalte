import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createSignal, omit, type Ref, untrack } from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useFileFieldContext } from "./file-field-context.tsx";
import { isDragEventWithFiles } from "./util.ts";

export interface FileFieldDropzoneOptions {}

export interface FileFieldDropzoneCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	ref: Ref<T>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onDragOver: JSX.EventHandlerUnion<T, DragEvent>;
	onDragLeave: JSX.EventHandlerUnion<T, DragEvent>;
	onDrop: JSX.EventHandlerUnion<T, DragEvent>;
}

export interface FileFieldDropzoneRenderProps
	extends FileFieldDropzoneCommonProps {
	/**
	 * Only set when the consumer gives the dropzone a `role` (e.g. `role="button"`).
	 * A plain drop region has no role, and `aria-disabled` on it means nothing.
	 */
	"aria-disabled"?: "true";
	"data-dragging": boolean;
}

export type FileFieldDropzoneProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = FileFieldDropzoneOptions &
	Partial<FileFieldDropzoneCommonProps<ElementOf<T>>>;

export function FileFieldDropzone<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, FileFieldDropzoneProps<T>>,
) {
	const [isDragging, setIsDragging] = createSignal(false);
	const context = useFileFieldContext();

	const others = omit(
		props as FileFieldDropzoneProps,
		"ref",
		"onClick",
		"onKeyDown",
		"onDragOver",
		"onDragLeave",
		"onDrop",
	);

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		if (e.defaultPrevented) {
			return;
		}
		// if label is within file dropzone, avoid opening up file dialog
		if (e.target.tagName === "LABEL") {
			e.stopPropagation();
		} else {
			// open the hidden input
			context.fileInputRef()?.click();
		}
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		// Only act when the dropzone itself is focused (consumers opt in to that
		// with role/tabindex). Keys bubbling from a nested FileField.Trigger
		// already open the dialog through the trigger's own activation.
		if (e.defaultPrevented || e.target !== e.currentTarget) {
			return;
		}
		if (e.key !== "Enter" && e.key !== " ") {
			return;
		}
		// Stop Space from scrolling the page (and Enter from submitting) when the
		// consumer made the dropzone itself a focusable button.
		e.preventDefault();
		// open the file dialog if user presses space and enter key
		context.fileInputRef()?.click();
	};

	const onDragOver: JSX.EventHandlerUnion<HTMLElement, DragEvent> = (e) => {
		if (!context.allowDragAndDrop() || context.disabled()) {
			return;
		}
		e.preventDefault();

		try {
			if (e.dataTransfer) {
				e.dataTransfer.dropEffect = "copy";
			}
		} catch {}
		if ((e.dataTransfer?.items ?? []).length > 0) {
			setIsDragging(true);
		}
	};

	// Always clear the drag state, even if `allowDragAndDrop` or `disabled`
	// changed mid-drag, so `data-dragging` can't get stuck.
	const onDragLeave: JSX.EventHandlerUnion<HTMLElement, DragEvent> = (_e) => {
		setIsDragging(false);
	};

	const onDrop: JSX.EventHandlerUnion<HTMLElement, DragEvent> = (e) => {
		// Browsers fire `drop` instead of `dragleave`, so end the drag here too.
		setIsDragging(false);
		if (!context.allowDragAndDrop()) {
			return;
		}
		e.preventDefault();
		e.stopPropagation();

		const isFilesEvent = isDragEventWithFiles(e);
		if (context.disabled() || !isFilesEvent) {
			return;
		}
		const files = e.dataTransfer?.files;
		const fileList = Array.from(files ?? []) as File[];
		context.processFiles(fileList);
	};

	return (
		<Polymorphic<FileFieldDropzoneRenderProps>
			as="div"
			aria-disabled={
				context.disabled() && (props as { role?: string }).role
					? "true"
					: undefined
			}
			data-dragging={isDragging()}
			ref={
				[
					(el: HTMLElement) => context.setDropzoneRef(el),
					untrack(() => props.ref) as (el: HTMLElement) => void,
				] as any
			}
			onClick={composeEventHandlers([props.onClick, onClick])}
			onKeyDown={composeEventHandlers([props.onKeyDown, onKeyDown])}
			onDragOver={composeEventHandlers([props.onDragOver, onDragOver])}
			onDragLeave={composeEventHandlers([props.onDragLeave, onDragLeave])}
			onDrop={composeEventHandlers([props.onDrop, onDrop])}
			{...others}
		/>
	);
}
