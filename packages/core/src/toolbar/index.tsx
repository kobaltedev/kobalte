import {
	ToolbarButton as Button,
	type ToolbarButtonCommonProps,
	type ToolbarButtonOptions,
	type ToolbarButtonProps,
	type ToolbarButtonRenderProps,
} from "./toolbar-button.tsx";
import {
	ToolbarLink as Link,
	type ToolbarLinkCommonProps,
	type ToolbarLinkOptions,
	type ToolbarLinkProps,
	type ToolbarLinkRenderProps,
} from "./toolbar-link.tsx";
import {
	ToolbarRoot as Root,
	type ToolbarRootCommonProps,
	type ToolbarRootOptions,
	type ToolbarRootProps,
	type ToolbarRootRenderProps,
} from "./toolbar-root.tsx";
import {
	ToolbarSeparator as Separator,
	type ToolbarSeparatorCommonProps,
	type ToolbarSeparatorOptions,
	type ToolbarSeparatorProps,
	type ToolbarSeparatorRenderProps,
} from "./toolbar-separator.tsx";

export type {
	ToolbarButtonCommonProps,
	ToolbarButtonOptions,
	ToolbarButtonProps,
	ToolbarButtonRenderProps,
	ToolbarLinkCommonProps,
	ToolbarLinkOptions,
	ToolbarLinkProps,
	ToolbarLinkRenderProps,
	ToolbarRootCommonProps,
	ToolbarRootOptions,
	ToolbarRootProps,
	ToolbarRootRenderProps,
	ToolbarSeparatorCommonProps,
	ToolbarSeparatorOptions,
	ToolbarSeparatorProps,
	ToolbarSeparatorRenderProps,
};

export { Button, Link, Root, Separator };

export const Toolbar = Object.assign(Root, {
	Button,
	Link,
	Separator,
});

export {
	type ToolbarContextValue,
	useToolbarContext,
} from "./toolbar-context.tsx";
