import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import {
	ButtonRoot,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useFileFieldContext } from "./file-field-context.tsx";
import { useFileFieldItemContext } from "./file-field-item-context.tsx";

export interface FileFieldItemDeleteTriggerOptions {}

export interface FileFieldItemDeleteTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface FileFieldItemDeleteTriggerRenderProps
	extends FileFieldItemDeleteTriggerCommonProps,
		ButtonRootRenderProps {
	disabled: boolean | undefined;
}

export type FileFieldItemDeleteTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = Partial<FileFieldItemDeleteTriggerCommonProps<ElementOf<T>>>;

export function FileFieldItemDeleteTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, FileFieldItemDeleteTriggerProps<T>>,
) {
	const context = useFileFieldContext();
	const { file } = useFileFieldItemContext();

	const others = omit(props as FileFieldItemDeleteTriggerProps, "onClick");

	const handleDelete = () => {
		context.removeFile(file);
	};

	return (
		<ButtonRoot<
			Component<
				Omit<FileFieldItemDeleteTriggerRenderProps, keyof ButtonRootRenderProps>
			>
		>
			onClick={composeEventHandlers([props.onClick, handleDelete])}
			disabled={context.disabled()}
			{...others}
		/>
	);
}
