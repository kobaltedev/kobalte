import type { Color, ColorChannel } from "@solid-primitives/utils/colors";

const channelFormatterCache = new Map<string, Intl.NumberFormat>();

/**
 * Formats a color channel value using a cached `Intl.NumberFormat` instance,
 * avoiding per-frame formatter allocations during color drags.
 */
export function formatColorChannelValue(
	color: Color,
	channel: ColorChannel,
	locale?: string,
): string {
	let value = color.getChannelValue(channel);
	if (
		channel === "saturation" ||
		channel === "lightness" ||
		channel === "brightness"
	) {
		value /= 100;
	}

	const key = `${locale ?? ""}|${color.getColorSpace()}|${channel}`;
	let formatter = channelFormatterCache.get(key);
	if (!formatter) {
		formatter = new Intl.NumberFormat(
			locale,
			color.getChannelFormatOptions(channel),
		);
		channelFormatterCache.set(key, formatter);
	}

	return formatter.format(value);
}
