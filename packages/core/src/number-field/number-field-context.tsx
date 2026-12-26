import type { JSX } from "@solidjs/web";
import { type Accessor, createContext, useContext } from "solid-js";
import type { SpinButtonIntlTranslations } from "../spin-button/spin-button.intl.ts";

export interface NumberFieldContextValue {
	value: Accessor<number | string | undefined>;
	setValue: (value: number | string) => void;
	rawValue: Accessor<number>;
	generateId: (part: string) => string;
	formatNumber: (number: number) => string;
	/** The text the input shows: the formatted value, or the text being typed. */
	displayValue: Accessor<string>;
	format: (rawValue?: number) => void;
	/** Formats typed text that `change` was not fired for. */
	commitTypedText: () => void;
	onInput: JSX.EventHandlerUnion<HTMLInputElement, InputEvent>;
	textValue: Accessor<string | undefined>;
	minValue: Accessor<number>;
	maxValue: Accessor<number>;
	step: Accessor<number>;
	largeStep: Accessor<number>;
	changeOnWheel: Accessor<boolean>;
	translations: Accessor<SpinButtonIntlTranslations | undefined>;
	inputRef: Accessor<HTMLInputElement | undefined>;
	setInputRef: (el: HTMLInputElement) => void;
	hiddenInputRef: Accessor<HTMLInputElement | undefined>;
	setHiddenInputRef: (el: HTMLInputElement) => void;
	varyValue: (offset: number) => void;
}

export const NumberFieldContext = createContext<NumberFieldContextValue>();

export function useNumberFieldContext() {
	const context = useContext(NumberFieldContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useNumberFieldContext` must be used within a `NumberField` component",
		);
	}

	return context;
}
