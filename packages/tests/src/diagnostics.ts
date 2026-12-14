import { OBSERVE } from "solid-js";
import { attribution } from "solid-js/attribution";

const DEFAULT_CODES = [
	"STRICT_READ_UNTRACKED",
	"EFFECT_WRITES_OWN_SOURCE",
	"EFFECT_RELAY_TEAR",
];

export interface CaptureReactivityDiagnosticsOptions {
	/**
	 * The diagnostic codes to keep, e.g. `UNSTABLE_MEMO_OUTPUT`.
	 * Defaults to untracked strict reads and the EFFECT_* relay findings.
	 */
	codes?: string[];
}

/**
 * Captures the reactivity diagnostics a test cares about: by default untracked
 * strict reads and effects that relay state by writing signals.
 * The EFFECT_* findings come from the attribution engine, so it is enabled for
 * the capture. Call `stop()` when done, ideally in a `finally` block.
 */
export function captureReactivityDiagnostics(
	options: CaptureReactivityDiagnosticsOptions = {},
) {
	const codes = new Set(options.codes ?? DEFAULT_CODES);
	const release = attribution.enable({ log: false });
	const capture = OBSERVE!.diagnostics.capture();
	return {
		/** The messages of the matching diagnostics so far. */
		messages: () =>
			capture.events
				.filter((event) => codes.has(event.code))
				.map((event) => event.message),
		clear: () => capture.clear(),
		stop: () => {
			capture.stop();
			release();
		},
	};
}
