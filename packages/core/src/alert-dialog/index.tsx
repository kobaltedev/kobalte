import {
	type DialogCloseButtonCommonProps as AlertDialogCloseButtonCommonProps,
	type DialogCloseButtonOptions as AlertDialogCloseButtonOptions,
	type DialogCloseButtonProps as AlertDialogCloseButtonProps,
	type DialogCloseButtonRenderProps as AlertDialogCloseButtonRenderProps,
	DialogCloseButton as CloseButton,
} from "../dialog/dialog-close-button.tsx";
import {
	type DialogDescriptionCommonProps as AlertDialogDescriptionCommonProps,
	type DialogDescriptionOptions as AlertDialogDescriptionOptions,
	type DialogDescriptionProps as AlertDialogDescriptionProps,
	type DialogDescriptionRenderProps as AlertDialogDescriptionRenderProps,
	DialogDescription as Description,
} from "../dialog/dialog-description.tsx";
import {
	type DialogOverlayCommonProps as AlertDialogOverlayCommonProps,
	type DialogOverlayOptions as AlertDialogOverlayOptions,
	type DialogOverlayProps as AlertDialogOverlayProps,
	type DialogOverlayRenderProps as AlertDialogOverlayRenderProps,
	DialogOverlay as Overlay,
} from "../dialog/dialog-overlay.tsx";
import {
	type DialogPortalProps as AlertDialogPortalProps,
	DialogPortal as Portal,
} from "../dialog/dialog-portal.tsx";
import {
	type DialogRootOptions as AlertDialogRootOptions,
	type DialogRootProps as AlertDialogRootProps,
	DialogRoot,
} from "../dialog/dialog-root.tsx";
import {
	type DialogTitleCommonProps as AlertDialogTitleCommonProps,
	type DialogTitleOptions as AlertDialogTitleOptions,
	type DialogTitleProps as AlertDialogTitleProps,
	type DialogTitleRenderProps as AlertDialogTitleRenderProps,
	DialogTitle as Title,
} from "../dialog/dialog-title.tsx";
import {
	type DialogTriggerCommonProps as AlertDialogTriggerCommonProps,
	type DialogTriggerOptions as AlertDialogTriggerOptions,
	type DialogTriggerProps as AlertDialogTriggerProps,
	type DialogTriggerRenderProps as AlertDialogTriggerRenderProps,
	DialogTrigger as Trigger,
} from "../dialog/dialog-trigger.tsx";
import {
	type AlertDialogContentCommonProps,
	type AlertDialogContentOptions,
	type AlertDialogContentProps,
	type AlertDialogContentRenderProps,
	AlertDialogContent as Content,
} from "./alert-dialog-content.tsx";

function Root(props: AlertDialogRootProps) {
	return DialogRoot(props);
}

export type {
	AlertDialogCloseButtonCommonProps,
	AlertDialogCloseButtonOptions,
	AlertDialogCloseButtonProps,
	AlertDialogCloseButtonRenderProps,
	AlertDialogContentCommonProps,
	AlertDialogContentOptions,
	AlertDialogContentProps,
	AlertDialogContentRenderProps,
	AlertDialogDescriptionCommonProps,
	AlertDialogDescriptionOptions,
	AlertDialogDescriptionProps,
	AlertDialogDescriptionRenderProps,
	AlertDialogOverlayCommonProps,
	AlertDialogOverlayOptions,
	AlertDialogOverlayProps,
	AlertDialogOverlayRenderProps,
	AlertDialogPortalProps,
	AlertDialogRootOptions,
	AlertDialogRootProps,
	AlertDialogTitleCommonProps,
	AlertDialogTitleOptions,
	AlertDialogTitleProps,
	AlertDialogTitleRenderProps,
	AlertDialogTriggerCommonProps,
	AlertDialogTriggerOptions,
	AlertDialogTriggerProps,
	AlertDialogTriggerRenderProps,
};

export {
	CloseButton,
	Content,
	Description,
	Overlay,
	Portal,
	Root,
	Title,
	Trigger,
};

export const AlertDialog = Object.assign(Root, {
	CloseButton,
	Content,
	Description,
	Overlay,
	Portal,
	Title,
	Trigger,
});
