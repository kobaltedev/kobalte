/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/7638f4d671e32b7aa2db110a875fe48f24b68fd0/packages/react-stately/src/utils/number.ts
 */

/**
 * Takes a value and forces it to the closest min/max if it's outside. Also forces it to the closest valid step.
 */
export function clamp(
	value: number,
	min = Number.NEGATIVE_INFINITY,
	max = Number.POSITIVE_INFINITY,
): number {
	return Math.min(Math.max(value, min), max);
}

export function roundToStepPrecision(value: number, step: number): number {
	const precision = getPrecision(step);
	if (precision > 0) {
		const pow = 10 ** precision;
		value = Math.round(value * pow) / pow;
	}
	return value;
}

/** Number of decimals needed to represent the step. */
export function getPrecision(step: number): number {
	const stepString = step.toString();
	// Handle negative exponents in exponential notation (e.g., "1e-7" → precision 8)
	const eIndex = stepString.toLowerCase().indexOf("e-");
	if (eIndex > 0) {
		return Math.abs(Math.floor(Math.log10(Math.abs(step)))) + eIndex;
	}
	const pointIndex = stepString.indexOf(".");
	if (pointIndex >= 0) {
		return stepString.length - pointIndex;
	}
	return 0;
}

export function snapValueToStep(
	value: number,
	min: number | undefined,
	max: number | undefined,
	step: number,
): number {
	min = Number(min);
	max = Number(max);
	const base = Number.isNaN(min) ? 0 : min;

	// Count in whole units of the finest decimal among step, min and max, so
	// the grid `min + k * step` is integer arithmetic and the result is that
	// exact decimal: no step past max, no 0.30000000000000004.
	const scale =
		10 **
		Math.max(
			getPrecision(step),
			getPrecision(base),
			Number.isNaN(max) ? 0 : getPrecision(max),
		);
	const units = (x: number) => {
		const scaled = x * scale;
		const whole = Math.round(scaled);
		// A value written with no more decimals than the grid counts exactly.
		return Math.abs(scaled - whole) < 1e-6 ? whole : scaled;
	};
	const stepUnits = units(step);
	const baseUnits = units(base);

	// The nearest grid point; at an exact midpoint, the one nearer positive
	// infinity, as HTML asks of number and range inputs (`Math.round`).
	let k = Math.round((units(value) - baseUnits) / stepUnits);

	// Above max, the last grid point at or below it; below min, min.
	if (!Number.isNaN(max)) {
		k = Math.min(k, Math.floor((units(max) - baseUnits) / stepUnits));
	}
	if (!Number.isNaN(min)) {
		k = Math.max(k, 0);
	}

	return (baseUnits + k * stepUnits) / scale;
}
