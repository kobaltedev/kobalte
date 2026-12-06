import type { Time, TimeFieldGranularity } from "./types.ts";

export interface ResolvedTimeGranularity {
	hour: boolean;
	minute: boolean;
	second: boolean;
}

/** Resolves a `TimeFieldGranularity` into the units it enables (`"minute"` by default). */
export function resolveTimeGranularity(
	granularity: TimeFieldGranularity | undefined,
): ResolvedTimeGranularity {
	const resolved = granularity ?? "minute";

	if (typeof resolved === "object") return resolved;

	return {
		hour: true,
		minute: resolved === "minute" || resolved === "second",
		second: resolved === "second",
	};
}

/** The number of seconds since midnight; missing units count as 0. */
export function toSeconds(time: Time): number {
	return (time.hour ?? 0) * 3600 + (time.minute ?? 0) * 60 + (time.second ?? 0);
}

/** Whether every unit the granularity enables is set. */
export function isTimeComplete(
	time: Time | undefined,
	granularity: ResolvedTimeGranularity,
): time is Time {
	if (!time) return false;

	return (
		(!granularity.hour || time.hour != null) &&
		(!granularity.minute || time.minute != null) &&
		(!granularity.second || time.second != null)
	);
}

const pad = (value: number) => value.toString().padStart(2, "0");

/** Serializes a time as `HH:mm`, or `HH:mm:ss` when seconds are enabled, in 24-hour form. */
export function serializeTime(
	time: Time,
	granularity: ResolvedTimeGranularity,
): string {
	const result = `${pad(time.hour ?? 0)}:${pad(time.minute ?? 0)}`;

	return granularity.second ? `${result}:${pad(time.second ?? 0)}` : result;
}

const TIME_PATTERN = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

/** Parses `HH:mm[:ss]` (24-hour), the inverse of `serializeTime`. */
export function parseTime(value: string): Time | undefined {
	const match = TIME_PATTERN.exec(value.trim());

	if (!match) return undefined;

	const hour = Number(match[1]);
	const minute = Number(match[2]);
	const second = match[3] != null ? Number(match[3]) : 0;

	if (hour > 23 || minute > 59 || second > 59) return undefined;

	return { hour, minute, second };
}
