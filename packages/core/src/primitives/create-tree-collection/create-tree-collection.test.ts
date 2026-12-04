import { describe, expect, it } from "vitest";

import { createTreeCollection } from "./create-tree-collection.ts";

interface Node {
	id: string;
	label?: string;
	disabled?: boolean;
	childrenCount?: number;
	children?: Node[];
}

function makeTree() {
	return createTreeCollection<Node>({
		rootNode: {
			id: "ROOT",
			children: [
				{
					id: "src",
					label: "src",
					children: [
						{ id: "app", label: "app.tsx" },
						{
							id: "lib",
							label: "lib",
							children: [
								{ id: "a", label: "a.ts" },
								{ id: "b", label: "b.ts", disabled: true },
							],
						},
					],
				},
				{ id: "readme", label: "README.md" },
				{ id: "lazy", label: "lazy", childrenCount: 2 },
			],
		},
	});
}

describe("createTreeCollection", () => {
	it("builds entries with level, index, set size and paths", () => {
		const tree = makeTree();

		expect(tree.size).toBe(7);

		expect(tree.getEntry("src")).toMatchObject({
			value: "src",
			textValue: "src",
			level: 1,
			index: 0,
			setSize: 3,
			indexPath: [0],
			parentValue: undefined,
			isBranch: true,
			isLoaded: true,
			childValues: ["app", "lib"],
		});

		expect(tree.getEntry("b")).toMatchObject({
			level: 3,
			index: 1,
			setSize: 2,
			indexPath: [0, 1, 1],
			parentValue: "lib",
			disabled: true,
			isBranch: false,
		});

		expect(tree.getEntry("lazy")).toMatchObject({
			isBranch: true,
			isLoaded: false,
			childValues: [],
		});

		expect(tree.flatten().map((e) => e.value)).toEqual([
			"src",
			"app",
			"lib",
			"a",
			"b",
			"readme",
			"lazy",
		]);
	});

	it("uses the default and custom node accessors", () => {
		const tree = createTreeCollection({
			rootNode: { key: "root", items: [{ key: "x", name: "Ex" }] },
			nodeToValue: (n: any) => n.key,
			nodeToString: (n: any) => n.name ?? "",
			nodeToChildren: (n: any) => n.items,
			nodeWithChildren: (n: any, items) => ({ ...n, items }),
		});

		expect(tree.getEntry("x")?.textValue).toBe("Ex");

		const next = tree.setChildren("x", [{ key: "y", name: "Why" }]);
		expect(next.getValuePath("y")).toEqual(["x", "y"]);
	});

	it("answers lookup queries", () => {
		const tree = makeTree();

		expect(tree.has("a")).toBe(true);
		expect(tree.has("nope")).toBe(false);
		expect(tree.getNode("a")?.label).toBe("a.ts");
		expect(tree.at([0, 1, 0])?.id).toBe("a");
		expect(tree.at([])?.id).toBe("ROOT");
		expect(tree.at([9])).toBeUndefined();
		expect(tree.getIndexPath("a")).toEqual([0, 1, 0]);
		expect(tree.getValuePath("a")).toEqual(["src", "lib", "a"]);
		expect(tree.getParentValue("a")).toBe("lib");
		expect(tree.getParentValue("src")).toBeUndefined();
		expect(tree.getChildValues()).toEqual(["src", "readme", "lazy"]);
		expect(tree.getChildValues("lib")).toEqual(["a", "b"]);
		expect(tree.getSiblingValues("readme")).toEqual(["src", "readme", "lazy"]);
		expect(tree.getBranchValues()).toEqual(["src", "lib", "lazy"]);
		expect(tree.getLeafValues()).toEqual(["app", "a", "b", "readme", "lazy"]);
		expect(tree.isBranchNode(tree.getNode("lazy")!)).toBe(true);
		expect(tree.isBranchNode(tree.getNode("app")!)).toBe(false);
	});

	it("returns descendants with options", () => {
		const tree = makeTree();

		expect(tree.getDescendantValues("src")).toEqual(["app", "lib", "a", "b"]);
		expect(tree.getDescendantValues("src", { leavesOnly: true })).toEqual([
			"app",
			"a",
			"b",
		]);
		expect(
			tree.getDescendantValues("src", { leavesOnly: true, skipDisabled: true }),
		).toEqual(["app", "a"]);
	});

	it("returns visible values for an expanded set", () => {
		const tree = makeTree();

		expect(tree.getVisibleValues(new Set())).toEqual(["src", "readme", "lazy"]);
		expect(tree.getVisibleValues(new Set(["src"]))).toEqual([
			"src",
			"app",
			"lib",
			"readme",
			"lazy",
		]);
		// A collapsed parent hides an expanded child.
		expect(tree.getVisibleValues(new Set(["lib"]))).toEqual([
			"src",
			"readme",
			"lazy",
		]);
	});

	it("visits with skip and stop", () => {
		const tree = makeTree();
		const seen: string[] = [];

		tree.visit((entry) => {
			seen.push(entry.value);
			if (entry.value === "lib") return "skip";
			if (entry.value === "readme") return "stop";
		});

		expect(seen).toEqual(["src", "app", "lib", "readme"]);
	});

	it("returns new collections from immutable updates", () => {
		const tree = makeTree();
		const before = tree.flatten().map((e) => e.value);

		const loaded = tree.setChildren("lazy", [
			{ id: "l1", label: "l1" },
			{ id: "l2", label: "l2" },
		]);

		expect(loaded).not.toBe(tree);
		expect(loaded.getEntry("lazy")?.isLoaded).toBe(true);
		expect(loaded.getChildValues("lazy")).toEqual(["l1", "l2"]);
		// Unchanged subtrees keep their identity.
		expect(loaded.getNode("src")).toBe(tree.getNode("src"));
		expect(tree.flatten().map((e) => e.value)).toEqual(before);

		const replaced = tree.replace([1], { id: "license", label: "LICENSE" });
		expect(replaced.getChildValues()).toEqual(["src", "license", "lazy"]);

		const before2 = tree.insertBefore([0, 0], [{ id: "z" }]);
		expect(before2.getChildValues("src")).toEqual(["z", "app", "lib"]);

		const after = tree.insertAfter([0, 1, 1], [{ id: "c" }]);
		expect(after.getChildValues("lib")).toEqual(["a", "b", "c"]);

		const removed = tree.remove([[0, 1, 0], [1], [0, 0]]);
		expect(removed.flatten().map((e) => e.value)).toEqual([
			"src",
			"lib",
			"b",
			"lazy",
		]);

		expect(tree.size).toBe(7);
	});

	it("throws on duplicate values", () => {
		expect(() =>
			createTreeCollection<Node>({
				rootNode: { id: "root", children: [{ id: "a" }, { id: "a" }] },
			}),
		).toThrow(/duplicate node value "a"/);

		expect(() => makeTree().insertAfter([1], [{ id: "app" }])).toThrow(
			/duplicate/,
		);
	});

	it("computes checked states with disabled leaves", () => {
		const tree = makeTree();

		expect(tree.getCheckedState("src", [])).toBe(false);
		expect(tree.getCheckedState("src", ["app"])).toBe("indeterminate");
		// `b` is disabled, so `lib` is checked once `a` is.
		expect(tree.getCheckedState("lib", ["a"])).toBe(true);
		expect(tree.getCheckedState("src", ["app", "a"])).toBe(true);
		// A checked disabled leaf alone makes its parent indeterminate.
		expect(tree.getCheckedState("lib", ["b"])).toBe("indeterminate");
		expect(tree.getCheckedState("a", ["a"])).toBe(true);
		expect(tree.getCheckedState("lazy", ["lazy"])).toBe(true);

		const map = tree.getCheckedMap(["app"]);
		expect(map.get("src")).toBe("indeterminate");
		expect(map.get("lib")).toBe(false);
		expect(map.get("app")).toBe(true);
		expect(map.get("readme")).toBe(false);
	});

	it("toggles checked leaves", () => {
		const tree = makeTree();

		// Checking a branch checks its enabled leaves only and keeps unknown values.
		const checked = tree.toggleChecked("src", ["unknown"]);
		expect([...checked].sort()).toEqual(["a", "app", "unknown"]);

		// Toggling a checked branch unchecks its enabled leaves; disabled leaves keep their state.
		const unchecked = tree.toggleChecked("src", ["app", "a", "b"]);
		expect([...unchecked]).toEqual(["b"]);

		// Indeterminate branches become checked.
		expect([...tree.toggleChecked("src", ["app"])].sort()).toEqual([
			"a",
			"app",
		]);

		// Disabled nodes can't be toggled.
		expect([...tree.toggleChecked("b", [])]).toEqual([]);

		// Leaves toggle themselves.
		expect([...tree.toggleChecked("readme", [])]).toEqual(["readme"]);
		expect([...tree.toggleChecked("readme", ["readme"])]).toEqual([]);
	});
});
