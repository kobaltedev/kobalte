/**
 * Arbitrates the custom validity of native form elements between the parts
 * that set it (`Form` for server errors, `Field` for custom matchers), so one
 * never overwrites the message of the other.
 */

/** Who set a custom validity message. Earlier sources win. */
export type CustomValiditySource = "server" | "field";

/** The native constraint flags, without `customError` and `valid`. */
export type NativeValidityFlag =
	| "valueMissing"
	| "typeMismatch"
	| "patternMismatch"
	| "tooShort"
	| "tooLong"
	| "rangeUnderflow"
	| "rangeOverflow"
	| "stepMismatch"
	| "badInput";

export const NATIVE_VALIDITY_FLAGS: readonly NativeValidityFlag[] = [
	"valueMissing",
	"typeMismatch",
	"patternMismatch",
	"tooShort",
	"tooLong",
	"rangeUnderflow",
	"rangeOverflow",
	"stepMismatch",
	"badInput",
];

export type NativeValidityFlags = Record<
	NativeValidityFlag | "customError" | "valid",
	boolean
>;

export interface NativeValidityResult {
	/** The native flags. `customError` only reflects the `"field"` source. */
	validity: NativeValidityFlags;
	/**
	 * The browser's message for the failing native constraint (or a consumer's
	 * own custom validity). Empty when only a custom matcher fails: its message
	 * is an internal placeholder, and the matched `Field.ErrorMessage` renders
	 * the error. Never the server message.
	 */
	message: string;
}

/** An element that takes part in constraint validation. */
export interface ValidatableElement extends HTMLElement {
	readonly validity: ValidityState;
	readonly validationMessage: string;
	readonly willValidate: boolean;
	setCustomValidity(message: string): void;
	checkValidity(): boolean;
	name?: string;
}

const SOURCE_ORDER: readonly CustomValiditySource[] = ["server", "field"];

const sources = new WeakMap<Element, Map<CustomValiditySource, string>>();

export function isValidatableElement(el: unknown): el is ValidatableElement {
	return (
		el != null &&
		typeof (el as ValidatableElement).setCustomValidity === "function" &&
		(el as ValidatableElement).validity != null
	);
}

function arbitrate(map: Map<CustomValiditySource, string> | undefined) {
	if (!map) return "";

	for (const source of SOURCE_ORDER) {
		const message = map.get(source);
		if (message) return message;
	}

	return "";
}

/**
 * Sets (or clears, with an empty message) the custom validity of `el` for
 * `source`, then applies the first non-empty message (server before field).
 */
export function setCustomValiditySource(
	el: Element,
	source: CustomValiditySource,
	message: string,
) {
	if (!isValidatableElement(el)) return;

	let map = sources.get(el);

	if (!message) {
		// Nothing was ever set by Kobalte: leave a consumer's own message alone.
		if (!map?.has(source)) return;
		map.delete(source);
	} else {
		if (!map) {
			map = new Map();
			sources.set(el, map);
		}
		map.set(source, message);
	}

	el.setCustomValidity(arbitrate(map));
}

/** Returns the message `source` set on `el`, or `""`. */
export function getCustomValiditySource(
	el: Element,
	source: CustomValiditySource,
): string {
	return sources.get(el)?.get(source) ?? "";
}

/**
 * Reads the native constraint flags and message of `el` without the custom
 * validity Kobalte applied: the arbitrated message is removed for the read and
 * restored afterwards. No event fires.
 */
export function readNativeValidity(
	el: ValidatableElement,
): NativeValidityResult {
	const map = sources.get(el);
	const applied = arbitrate(map);

	if (applied) el.setCustomValidity("");

	const validity = {} as NativeValidityFlags;
	let nativeInvalid = false;

	for (const flag of NATIVE_VALIDITY_FLAGS) {
		const value = Boolean(el.validity[flag]);
		validity[flag] = value;
		if (value) nativeInvalid = true;
	}

	// A message set by the consumer (outside Kobalte) is still part of the read.
	const foreignCustomError = !applied && el.validity.customError;
	const message =
		nativeInvalid || foreignCustomError ? el.validationMessage : "";

	if (applied) el.setCustomValidity(applied);

	const fieldMessage = map?.get("field") ?? "";

	validity.customError = Boolean(fieldMessage) || foreignCustomError;
	validity.valid = !nativeInvalid && !validity.customError;

	return { validity, message };
}
