import { Popover, type PopoverPortalProps } from "../popover/index.tsx";

export interface ColorPickerPortalProps extends PopoverPortalProps {}

/** Portals the color picker content into `document.body`. */
export function ColorPickerPortal(props: ColorPickerPortalProps) {
	return <Popover.Portal {...props} />;
}
