import { type Accessor, createContext, useContext } from "solid-js";

export interface ClipboardDataSet {
	"data-copied": string | undefined;
}

export interface ClipboardContextValue {
	/** The value that will be written to the clipboard. */
	value: Accessor<string>;

	/** Whether the value was recently copied (resets after `timeout`). */
	copied: Accessor<boolean>;

	/** Copies the value to the clipboard. */
	copy: () => Promise<void>;

	dataset: Accessor<ClipboardDataSet>;

	generateId: (part: string) => string;
}

export const ClipboardContext = createContext<ClipboardContextValue>();

export function useClipboardContext() {
	const context = useContext(ClipboardContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useClipboardContext` must be used within a `Clipboard` component",
		);
	}

	return context;
}
