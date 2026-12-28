import type { ValidComponent } from "@solidjs/web";
import { omit } from "solid-js";
import * as Dialog from "../dialog/index.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { COMMAND_INTL_TRANSLATIONS } from "./command.intl.ts";
import { CommandRoot, type CommandRootProps } from "./command-root.tsx";

export interface CommandDialogOptions {
	/** The controlled open state of the dialog. */
	open?: boolean;

	/** The open state of the dialog when initially rendered. */
	defaultOpen?: boolean;

	/** Event handler called when the open state of the dialog changes. */
	onOpenChange?: (isOpen: boolean) => void;

	/**
	 * Whether the dialog is modal.
	 * @defaultValue true
	 */
	modal?: boolean;

	/** Whether the dialog (portal, overlay and content) is always mounted. */
	forceMount?: boolean;

	/** The element the dialog portals into. Defaults to `document.body`. */
	mount?: Element;

	/** Class applied to the dialog overlay. */
	overlayClass?: string;

	/** Class applied to the dialog content. */
	contentClass?: string;
}

export interface CommandDialogCommonProps<T extends HTMLElement = HTMLElement>
	extends CommandRootProps<T> {}

export interface CommandDialogRenderProps extends CommandDialogCommonProps {}

export type CommandDialogProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CommandDialogOptions & Partial<CommandDialogCommonProps<ElementOf<T>>>;

/**
 * Renders the command menu inside a Kobalte `Dialog`: a portalled overlay and
 * content labelled by the command's `label` (or the `dialogLabel` translation).
 * Every other prop goes to `Command`.
 */
export function CommandDialog<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CommandDialogProps<T>>,
) {
	const commandProps = omit(
		props as CommandDialogProps,
		"open",
		"defaultOpen",
		"onOpenChange",
		"modal",
		"forceMount",
		"mount",
		"overlayClass",
		"contentClass",
	);

	return (
		<Dialog.Root
			open={(props as CommandDialogProps).open}
			defaultOpen={(props as CommandDialogProps).defaultOpen}
			onOpenChange={(isOpen) =>
				(props as CommandDialogProps).onOpenChange?.(isOpen)
			}
			modal={(props as CommandDialogProps).modal ?? true}
			forceMount={(props as CommandDialogProps).forceMount}
		>
			<Dialog.Portal mount={(props as CommandDialogProps).mount}>
				<Dialog.Overlay
					class={(props as CommandDialogProps).overlayClass}
					data-kb-command-overlay=""
				/>
				<Dialog.Content
					class={(props as CommandDialogProps).contentClass}
					aria-label={
						(props as CommandDialogProps).label ??
						(
							(props as CommandDialogProps).translations ??
							COMMAND_INTL_TRANSLATIONS
						).dialogLabel
					}
					data-kb-command-dialog=""
				>
					<CommandRoot {...(commandProps as CommandRootProps)} />
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
