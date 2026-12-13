import { createRoot, createSignal, flush, OBSERVE } from "solid-js";
import { attribution } from "solid-js/attribution";

import { createListState, type ListState } from "./create-list-state.ts";

type Item = { key: string };

const items = (...keys: string[]): Item[] => keys.map((key) => ({ key }));

describe("createListState", () => {
	let dispose: (() => void) | undefined;

	afterEach(() => {
		dispose?.();
		dispose = undefined;
		flush();
	});

	const setup = (initial: Item[]) => {
		const [dataSource, setDataSource] = createSignal(initial);

		let state!: ListState;
		dispose = createRoot((d) => {
			state = createListState({
				dataSource,
				getKey: "key",
			});
			return d;
		});
		flush();

		return { state, setDataSource };
	};

	it("resets the focused key when its item leaves the collection", () => {
		const { state, setDataSource } = setup(items("1", "2", "3"));

		state.selectionManager().setFocusedKey("2");
		flush();
		expect(state.selectionManager().focusedKey()).toBe("2");

		setDataSource(items("1", "3"));
		flush();
		expect(state.selectionManager().focusedKey()).toBeUndefined();

		// The reset sticks: the key does not come back with its item.
		setDataSource(items("1", "2", "3"));
		flush();
		expect(state.selectionManager().focusedKey()).toBeUndefined();
	});

	it("keeps the focused key while its item stays in the collection", () => {
		const { state, setDataSource } = setup(items("1", "2", "3"));

		state.selectionManager().setFocusedKey("3");
		flush();

		setDataSource(items("3", "4"));
		flush();
		expect(state.selectionManager().focusedKey()).toBe("3");

		state.selectionManager().setFocusedKey("4");
		flush();
		expect(state.selectionManager().focusedKey()).toBe("4");
	});

	it("does not write the focused key from an effect that reads it", () => {
		const release = attribution.enable({ log: false });
		const capture = OBSERVE!.diagnostics.capture();

		try {
			const { state, setDataSource } = setup(items("1", "2", "3"));

			// The detector needs several runs before it reports.
			for (let i = 0; i < 4; i++) {
				state.selectionManager().setFocusedKey("2");
				flush();
				setDataSource(items("1", "3"));
				flush();
				expect(state.selectionManager().focusedKey()).toBeUndefined();
				setDataSource(items("1", "2", "3"));
				flush();
			}

			const codes = capture.stop().map((event) => event.code);
			expect(
				codes.filter(
					(code) =>
						code === "EFFECT_WRITES_OWN_SOURCE" || code === "EFFECT_RELAY_TEAR",
				),
			).toEqual([]);
		} finally {
			release();
		}
	});
});
