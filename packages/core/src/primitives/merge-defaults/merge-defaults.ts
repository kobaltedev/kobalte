import { type Merge, merge } from "solid-js";

/**
 * Merges `props` over `defaults`, and keeps the default of a prop which is
 * `undefined`.
 *
 * `merge()` takes an explicit `undefined` as a value, so a wrapper which
 * forwards an optional prop (`<Slider step={props.step} />`) would remove the
 * default.
 */
export function mergeDefaults<D extends object, P extends object>(
	defaults: D,
	props: P,
): Merge<[D, P]> {
	const resolved = {};

	for (const key of Object.keys(defaults)) {
		Object.defineProperty(resolved, key, {
			enumerable: true,
			get() {
				const value = props[key as keyof P];
				return value === undefined ? defaults[key as keyof D] : value;
			},
		});
	}

	return merge(props, resolved) as unknown as Merge<[D, P]>;
}
