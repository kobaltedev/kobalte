import { fireEvent, render } from "@solidjs/testing-library";
import {
	createSignal,
	For,
	flush,
	Show,
	type Element as SolidElement,
} from "solid-js";
import { vi } from "vitest";

import { I18nProvider } from "../i18n/index.tsx";
import {
	createTreeCollection,
	type TreeCollection,
	TreeView,
	type TreeViewRootOptions,
	useTreeViewContext,
	useTreeViewNodeContext,
} from "./index.tsx";

interface Node {
	id: string;
	label: string;
	disabled?: boolean;
	childrenCount?: number;
	children?: Node[];
}

const fileTree = (): Node => ({
	id: "root",
	label: "Root",
	children: [
		{
			id: "docs",
			label: "Documents",
			children: [
				{
					id: "work",
					label: "Work",
					children: [
						{ id: "report", label: "Report" },
						{ id: "slides", label: "Slides" },
					],
				},
				{ id: "resume", label: "Resume" },
			],
		},
		{
			id: "photos",
			label: "Photos",
			children: [
				{ id: "beach", label: "Beach" },
				{ id: "mountain", label: "Mountain", disabled: true },
				{ id: "city", label: "City" },
			],
		},
		{ id: "readme", label: "Readme" },
	],
});

const makeCollection = (rootNode: Node = fileTree()) =>
	createTreeCollection<Node>({ rootNode });

function TreeNode(props: { node: Node }) {
	const context = useTreeViewContext<Node>();

	return (
		<Show
			when={context.collection().isBranchNode(props.node)}
			fallback={
				<TreeView.Item node={props.node} data-testid={`node-${props.node.id}`}>
					<TreeView.NodeCheckbox data-testid={`checkbox-${props.node.id}`} />
					<TreeView.ItemText>{props.node.label}</TreeView.ItemText>
					<TreeView.ItemIndicator data-testid={`indicator-${props.node.id}`} />
				</TreeView.Item>
			}
		>
			<TreeView.Branch node={props.node} data-testid={`node-${props.node.id}`}>
				<TreeView.BranchControl data-testid={`control-${props.node.id}`}>
					<TreeView.BranchTrigger data-testid={`trigger-${props.node.id}`} />
					<TreeView.BranchIndicator
						data-testid={`branch-indicator-${props.node.id}`}
					/>
					<TreeView.NodeCheckbox data-testid={`checkbox-${props.node.id}`} />
					<TreeView.ItemText>{props.node.label}</TreeView.ItemText>
				</TreeView.BranchControl>
				<TreeView.BranchContent data-testid={`content-${props.node.id}`}>
					<TreeView.BranchIndentGuide data-testid={`guide-${props.node.id}`} />
					<ChildNodes />
				</TreeView.BranchContent>
			</TreeView.Branch>
		</Show>
	);
}

function ChildNodes() {
	const nodeContext = useTreeViewNodeContext<Node>();

	return (
		<For each={nodeContext.childNodes()} keyed={(node) => node.id}>
			{(node) => <TreeNode node={node()} />}
		</For>
	);
}

function TopLevelNodes() {
	const context = useTreeViewContext<Node>();

	return (
		<For
			each={context.collection().getNodeChildren(context.collection().rootNode)}
			keyed={(node) => node.id}
		>
			{(node) => <TreeNode node={node()} />}
		</For>
	);
}

type ExampleProps = Partial<TreeViewRootOptions<Node>> & {
	children?: SolidElement;
	dir?: "ltr" | "rtl" | "auto";
};

function TreeExample(props: ExampleProps) {
	return (
		<TreeView
			collection={props.collection ?? makeCollection()}
			{...props}
			data-testid="root"
		>
			<TreeView.Label data-testid="label">Files</TreeView.Label>
			<TreeView.Tree data-testid="tree">
				<TopLevelNodes />
			</TreeView.Tree>
		</TreeView>
	);
}

const node = (getByTestId: (id: string) => HTMLElement, id: string) =>
	getByTestId(`node-${id}`);

const tabStops = (tree: HTMLElement) =>
	[tree, ...tree.querySelectorAll<HTMLElement>("[tabindex]")].filter(
		(el) => el.getAttribute("tabindex") === "0",
	);

describe("TreeView", () => {
	afterEach(() => {
		document.documentElement.removeAttribute("dir");
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	describe("aria", () => {
		it("renders a labelled tree", () => {
			const { getByRole, getByTestId } = render(() => <TreeExample />);

			const tree = getByRole("tree");

			expect(tree).toHaveAttribute("aria-labelledby", getByTestId("label").id);
			expect(tree).not.toHaveAttribute("aria-multiselectable");
		});

		it("sets aria-multiselectable in multiple mode", () => {
			const { getByRole } = render(() => (
				<TreeExample selectionMode="multiple" />
			));

			expect(getByRole("tree")).toHaveAttribute("aria-multiselectable", "true");
		});

		it("nests treeitems in groups with level, setsize and posinset", () => {
			const { getByTestId } = render(() => (
				<TreeExample defaultExpandedValue={["docs", "work"]} />
			));

			const docs = node(getByTestId, "docs");
			const work = node(getByTestId, "work");
			const slides = node(getByTestId, "slides");
			const readme = node(getByTestId, "readme");

			expect(docs).toHaveAttribute("role", "treeitem");
			expect(docs).toHaveAttribute("aria-level", "1");
			expect(docs).toHaveAttribute("aria-setsize", "3");
			expect(docs).toHaveAttribute("aria-posinset", "1");

			expect(work).toHaveAttribute("aria-level", "2");
			expect(work).toHaveAttribute("aria-setsize", "2");
			expect(work).toHaveAttribute("aria-posinset", "1");

			expect(slides).toHaveAttribute("aria-level", "3");
			expect(slides).toHaveAttribute("aria-setsize", "2");
			expect(slides).toHaveAttribute("aria-posinset", "2");

			expect(readme).toHaveAttribute("aria-posinset", "3");

			const group = getByTestId("content-work");
			expect(group).toHaveAttribute("role", "group");
			expect(group.parentElement).toBe(work);
			expect(slides.parentElement).toBe(group);
			expect(slides).toHaveStyle({ "--kb-tree-view-depth": "3" });
			expect(slides).toHaveAttribute("data-depth", "3");
		});

		it("sets aria-expanded on branches only", () => {
			const { getByTestId } = render(() => (
				<TreeExample defaultExpandedValue={["docs"]} />
			));

			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
			expect(node(getByTestId, "docs")).toHaveAttribute("data-expanded");
			expect(node(getByTestId, "work")).toHaveAttribute(
				"aria-expanded",
				"false",
			);
			expect(node(getByTestId, "work")).toHaveAttribute("data-closed");
			expect(node(getByTestId, "work")).toHaveAttribute("data-branch");
			expect(node(getByTestId, "resume")).not.toHaveAttribute("aria-expanded");
			expect(node(getByTestId, "resume")).not.toHaveAttribute("data-branch");
		});

		it("labels a branch with its control", () => {
			const { getByTestId } = render(() => <TreeExample />);

			const control = getByTestId("control-docs");

			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-labelledby",
				control.id,
			);
			expect(control).not.toHaveAttribute("role");
		});

		it("labels a branch with a BranchControl that has a custom id", () => {
			const collection = makeCollection({
				id: "root",
				label: "Root",
				children: [
					{
						id: "branch",
						label: "Branch",
						children: [{ id: "c", label: "C" }],
					},
				],
			});

			const { getByTestId } = render(() => (
				<TreeView collection={collection} defaultExpandedValue={["branch"]}>
					<TreeView.Tree>
						<TreeView.Branch
							node={collection.getNode("branch")!}
							data-testid="branch"
						>
							<TreeView.BranchControl id="my-control">
								<TreeView.ItemText>Branch</TreeView.ItemText>
							</TreeView.BranchControl>
							<TreeView.BranchContent>
								<TreeView.Item node={collection.getNode("c")!}>
									<TreeView.ItemText>C</TreeView.ItemText>
								</TreeView.Item>
							</TreeView.BranchContent>
						</TreeView.Branch>
					</TreeView.Tree>
				</TreeView>
			));

			const branch = getByTestId("branch");

			expect(branch).toHaveAttribute("aria-labelledby", "my-control");
			expect(document.getElementById("my-control")).not.toBeNull();
		});

		it("sets aria-selected unless selection is off or the tree is checkable", () => {
			const { getByTestId, unmount } = render(() => (
				<TreeExample defaultSelectedValue={["readme"]} />
			));

			expect(node(getByTestId, "readme")).toHaveAttribute(
				"aria-selected",
				"true",
			);
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-selected",
				"false",
			);
			expect(node(getByTestId, "readme")).not.toHaveAttribute("aria-checked");

			unmount();

			const none = render(() => <TreeExample selectionMode="none" />);

			expect(node(none.getByTestId, "readme")).not.toHaveAttribute(
				"aria-selected",
			);

			none.unmount();

			const checkable = render(() => (
				<TreeExample checkable defaultSelectedValue={["readme"]} />
			));

			const readme = node(checkable.getByTestId, "readme");

			expect(readme).not.toHaveAttribute("aria-selected");
			expect(readme).toHaveAttribute("aria-checked", "false");
			expect(readme).toHaveAttribute("data-selected");
		});

		it("hides decorative parts", () => {
			const { getByTestId } = render(() => (
				<TreeExample defaultExpandedValue={["docs"]} checkable />
			));

			for (const id of [
				"trigger-docs",
				"branch-indicator-docs",
				"checkbox-docs",
				"guide-docs",
			]) {
				expect(getByTestId(id)).toHaveAttribute("aria-hidden", "true");
			}

			expect(getByTestId("trigger-docs")).not.toHaveAttribute("tabindex");
			expect(getByTestId("guide-docs")).toHaveAttribute("data-depth", "1");
		});

		it("marks disabled nodes", () => {
			const { getByTestId } = render(() => (
				<TreeExample defaultExpandedValue={["photos"]} />
			));

			const mountain = node(getByTestId, "mountain");

			expect(mountain).toHaveAttribute("aria-disabled", "true");
			expect(mountain).toHaveAttribute("data-disabled");
			expect(mountain).not.toHaveAttribute("aria-selected");
		});
	});

	describe("focus", () => {
		it("makes the tree a single tab stop", () => {
			const { getByRole, getAllByRole } = render(() => <TreeExample />);

			const tree = getByRole("tree");

			expect(tree).toHaveAttribute("tabindex", "0");
			expect(
				getAllByRole("treeitem").filter(
					(el) => el.getAttribute("tabindex") === "0",
				),
			).toHaveLength(0);

			fireEvent.focusIn(tree);
			flush();

			expect(tree).toHaveAttribute("tabindex", "-1");
			expect(
				getAllByRole("treeitem").filter(
					(el) => el.getAttribute("tabindex") === "0",
				),
			).toHaveLength(1);
		});

		it("focuses the first node on entry", () => {
			const { getByRole, getByTestId } = render(() => <TreeExample />);

			fireEvent.focusIn(getByRole("tree"));
			flush();

			expect(document.activeElement).toBe(node(getByTestId, "docs"));
			expect(node(getByTestId, "docs")).toHaveAttribute("data-highlighted");
		});

		it("focuses the first selected node on entry", () => {
			const { getByRole, getByTestId } = render(() => (
				<TreeExample defaultSelectedValue={["readme"]} />
			));

			fireEvent.focusIn(getByRole("tree"));
			flush();

			expect(document.activeElement).toBe(node(getByTestId, "readme"));
		});

		it("keeps a tab stop when a controlled collapse hides the focused node", () => {
			const [expanded, setExpanded] = createSignal<string[]>(["docs", "work"]);

			const { getByRole, getByTestId } = render(() => (
				<TreeExample expandedValue={expanded()} />
			));

			const tree = getByRole("tree");

			fireEvent.focusIn(tree);
			flush();
			fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
			flush();
			fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
			flush();
			expect(document.activeElement).toBe(node(getByTestId, "report"));

			(document.activeElement as HTMLElement).blur();
			fireEvent.focusOut(tree);
			flush();

			// "Collapse all" from outside the tree.
			setExpanded([]);
			flush();

			// Focus moves to the nearest visible ancestor of the hidden node.
			expect(tabStops(tree)).toEqual([node(getByTestId, "docs")]);
		});

		it("keeps a tab stop when the collection drops the focused node", () => {
			const [collection, setCollection] = createSignal(makeCollection());

			const { getByRole, getByTestId } = render(() => (
				<TreeExample
					collection={collection()}
					defaultExpandedValue={["docs", "work"]}
				/>
			));

			const tree = getByRole("tree");

			fireEvent.focusIn(tree);
			flush();
			fireEvent.keyDown(document.activeElement!, { key: "End" });
			flush();
			expect(document.activeElement).toBe(node(getByTestId, "readme"));

			(document.activeElement as HTMLElement).blur();
			fireEvent.focusOut(tree);
			flush();

			const withoutReadme = fileTree();
			withoutReadme.children = withoutReadme.children!.filter(
				(n) => n.id !== "readme",
			);
			setCollection(makeCollection(withoutReadme));
			flush();

			// No ancestor survives: the tree itself is the tab stop again.
			expect(tabStops(tree)).toEqual([tree]);

			// Deleting a nested node moves the tab stop to its parent.
			fireEvent.focusIn(tree);
			flush();
			fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
			flush();
			fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
			flush();
			expect(document.activeElement).toBe(node(getByTestId, "report"));

			(document.activeElement as HTMLElement).blur();
			fireEvent.focusOut(tree);
			flush();

			const withoutReport = fileTree();
			withoutReport.children![0].children![0].children = [
				{ id: "slides", label: "Slides" },
			];
			setCollection(makeCollection(withoutReport));
			flush();

			expect(tabStops(tree)).toEqual([node(getByTestId, "work")]);
		});
	});

	describe("keyboard", () => {
		const setup = (props: ExampleProps = {}) => {
			const result = render(() => <TreeExample {...props} />);
			const tree = result.getByRole("tree");

			fireEvent.focusIn(tree);
			flush();

			const press = (key: string, init: KeyboardEventInit = {}) => {
				fireEvent.keyDown(document.activeElement ?? tree, { key, ...init });
				flush();
			};

			return { ...result, tree, press };
		};

		it("moves through visible nodes with ArrowDown and ArrowUp without wrapping", () => {
			const { getByTestId, press } = setup({
				defaultExpandedValue: ["docs"],
			});

			press("ArrowDown");
			expect(document.activeElement).toBe(node(getByTestId, "work"));

			// `work` is collapsed: its children are skipped.
			press("ArrowDown");
			expect(document.activeElement).toBe(node(getByTestId, "resume"));

			press("ArrowDown");
			press("ArrowDown");
			expect(document.activeElement).toBe(node(getByTestId, "readme"));

			press("ArrowDown");
			expect(document.activeElement).toBe(node(getByTestId, "readme"));

			press("ArrowUp");
			expect(document.activeElement).toBe(node(getByTestId, "photos"));
		});

		it("skips disabled nodes", () => {
			const { getByTestId, press } = setup({
				defaultExpandedValue: ["photos"],
			});

			press("End");
			press("ArrowUp");
			expect(document.activeElement).toBe(node(getByTestId, "city"));

			press("ArrowUp");
			expect(document.activeElement).toBe(node(getByTestId, "beach"));
		});

		it("expands with ArrowRight, then moves to the first child", () => {
			const onExpandedValueChange = vi.fn();
			const { getByTestId, press } = setup({ onExpandedValueChange });

			press("ArrowRight");

			expect(onExpandedValueChange).toHaveBeenCalledWith(["docs"]);
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
			expect(document.activeElement).toBe(node(getByTestId, "docs"));

			press("ArrowRight");
			expect(document.activeElement).toBe(node(getByTestId, "work"));

			// Leaf: nothing happens.
			press("ArrowDown");
			press("ArrowRight");
			expect(document.activeElement).toBe(node(getByTestId, "resume"));
		});

		it("collapses with ArrowLeft, or moves to the parent", () => {
			const { getByTestId, press } = setup({
				defaultExpandedValue: ["docs", "work"],
			});

			press("ArrowDown");
			press("ArrowDown");
			expect(document.activeElement).toBe(node(getByTestId, "report"));

			press("ArrowLeft");
			expect(document.activeElement).toBe(node(getByTestId, "work"));

			press("ArrowLeft");
			expect(node(getByTestId, "work")).toHaveAttribute(
				"aria-expanded",
				"false",
			);
			expect(document.activeElement).toBe(node(getByTestId, "work"));

			press("ArrowLeft");
			expect(document.activeElement).toBe(node(getByTestId, "docs"));

			press("ArrowLeft");
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"false",
			);

			// Top-level and collapsed: nothing happens.
			press("ArrowLeft");
			expect(document.activeElement).toBe(node(getByTestId, "docs"));
		});

		it("swaps ArrowLeft and ArrowRight in RTL", () => {
			const { getByTestId, getByRole } = render(() => (
				<I18nProvider locale="ar">
					<TreeExample />
				</I18nProvider>
			));

			expect(getByTestId("root")).toHaveAttribute("dir", "rtl");

			fireEvent.focusIn(getByRole("tree"));
			flush();

			const press = (key: string) => {
				fireEvent.keyDown(document.activeElement!, { key });
				flush();
			};

			press("ArrowRight");
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"false",
			);

			press("ArrowLeft");
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);

			press("ArrowLeft");
			expect(document.activeElement).toBe(node(getByTestId, "work"));

			press("ArrowRight");
			expect(document.activeElement).toBe(node(getByTestId, "docs"));

			press("ArrowRight");
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"false",
			);
		});

		it("follows dir=rtl on an ancestor or the document when the locale is LTR", () => {
			document.documentElement.setAttribute("dir", "rtl");

			const { getByTestId, getByRole, unmount } = render(() => <TreeExample />);

			expect(getByTestId("root")).not.toHaveAttribute("dir");

			fireEvent.focusIn(getByRole("tree"));
			flush();

			fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
			flush();
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);

			fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
			flush();
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"false",
			);

			unmount();
			document.documentElement.removeAttribute("dir");

			const ancestor = render(() => (
				<div dir="rtl">
					<TreeExample />
				</div>
			));

			fireEvent.focusIn(ancestor.getByRole("tree"));
			flush();

			fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
			flush();
			expect(node(ancestor.getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
		});

		it("follows dir on TreeView or TreeView.Tree and falls back for dir=auto", () => {
			const rtlRoot = render(() => <TreeExample dir="rtl" />);

			expect(rtlRoot.getByTestId("root")).toHaveAttribute("dir", "rtl");
			fireEvent.focusIn(rtlRoot.getByRole("tree"));
			flush();

			fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
			flush();
			expect(node(rtlRoot.getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
			rtlRoot.unmount();

			const ltrOverride = render(() => (
				<I18nProvider locale="ar">
					<TreeExample dir="ltr" />
				</I18nProvider>
			));

			expect(ltrOverride.getByTestId("root")).toHaveAttribute("dir", "ltr");
			fireEvent.focusIn(ltrOverride.getByRole("tree"));
			flush();

			fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
			flush();
			expect(node(ltrOverride.getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
			ltrOverride.unmount();

			const autoDir = render(() => (
				<I18nProvider locale="ar">
					<TreeExample dir="auto" />
				</I18nProvider>
			));

			fireEvent.focusIn(autoDir.getByRole("tree"));
			flush();

			fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
			flush();
			expect(node(autoDir.getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
		});

		it("moves to the first and last visible nodes with Home and End", () => {
			const { getByTestId, press } = setup({
				defaultExpandedValue: ["photos"],
			});

			press("End");
			expect(document.activeElement).toBe(node(getByTestId, "readme"));

			press("Home");
			expect(document.activeElement).toBe(node(getByTestId, "docs"));
		});

		it("expands sibling branches with *", () => {
			const { getByTestId, press } = setup();

			press("*");

			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
			expect(node(getByTestId, "photos")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
			// Only siblings, not descendants.
			expect(node(getByTestId, "work")).toHaveAttribute(
				"aria-expanded",
				"false",
			);
		});

		it("focuses visible nodes by typing their text", () => {
			vi.useFakeTimers();

			const { getByTestId, press } = setup({
				defaultExpandedValue: ["docs"],
			});

			// `report` is inside the collapsed `work` branch: `resume` matches first.
			press("r");
			expect(document.activeElement).toBe(node(getByTestId, "resume"));

			vi.advanceTimersByTime(1000);

			// Case-insensitive, and repeating cycles to the next match.
			press("R");
			expect(document.activeElement).toBe(node(getByTestId, "readme"));

			vi.advanceTimersByTime(1000);

			press("p");
			expect(document.activeElement).toBe(node(getByTestId, "photos"));
		});

		it("does not typeahead when typeahead is false", () => {
			const { getByTestId, press } = setup({ typeahead: false });

			press("r");

			expect(document.activeElement).toBe(node(getByTestId, "docs"));
		});

		const spacedTree = () =>
			makeCollection({
				id: "root",
				label: "Root",
				children: [
					{ id: "alpha", label: "Alpha" },
					{ id: "folder", label: "New folder" },
					{ id: "item", label: "New item" },
				],
			});

		it("treats Space as part of an active typeahead search", () => {
			vi.useFakeTimers();

			const onSelectedValueChange = vi.fn();
			const { getByTestId, press } = setup({
				collection: spacedTree(),
				onSelectedValueChange,
			});

			for (const key of ["n", "e", "w", " ", "i"]) {
				press(key);
			}

			expect(document.activeElement).toBe(node(getByTestId, "item"));
			expect(onSelectedValueChange).not.toHaveBeenCalled();
			expect(node(getByTestId, "folder")).toHaveAttribute(
				"aria-selected",
				"false",
			);

			// Once the search times out, Space selects again.
			vi.advanceTimersByTime(1000);
			flush();
			press(" ");

			expect(onSelectedValueChange).toHaveBeenLastCalledWith(["item"]);
		});

		it("does not toggle checked with Space during a typeahead search", () => {
			vi.useFakeTimers();

			const onCheckedValueChange = vi.fn();
			const { getByTestId, press } = setup({
				collection: spacedTree(),
				checkable: true,
				onCheckedValueChange,
			});

			for (const key of ["n", "e", "w", " ", "i"]) {
				press(key);
			}

			expect(document.activeElement).toBe(node(getByTestId, "item"));
			expect(onCheckedValueChange).not.toHaveBeenCalled();
		});

		it("selects with Enter and toggles a branch", () => {
			const onSelectedValueChange = vi.fn();
			const { getByTestId, press } = setup({ onSelectedValueChange });

			press("Enter");

			expect(onSelectedValueChange).toHaveBeenLastCalledWith(["docs"]);
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
		});

		it("does not toggle a branch with Enter when expandOnClick is false", () => {
			const { getByTestId, press } = setup({ expandOnClick: false });

			press("Enter");

			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-selected",
				"true",
			);
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"false",
			);
		});

		it("only handles Enter on the node it was pressed on", () => {
			const onSelectedValueChange = vi.fn();
			const { getByTestId, press } = setup({
				defaultExpandedValue: ["docs"],
				onSelectedValueChange,
			});

			press("ArrowDown");
			press("ArrowDown");
			expect(document.activeElement).toBe(node(getByTestId, "resume"));

			press("Enter");

			expect(onSelectedValueChange).toHaveBeenCalledTimes(1);
			expect(onSelectedValueChange).toHaveBeenLastCalledWith(["resume"]);
			// The parent branch did not toggle.
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
		});

		it("selects with Space", () => {
			const { getByTestId, press } = setup();

			press(" ");

			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-selected",
				"true",
			);
			// Space doesn't toggle a branch.
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"false",
			);
		});

		it("clears the selection with Escape", () => {
			const { getByTestId, press } = setup({
				defaultSelectedValue: ["docs"],
			});

			press("Escape");

			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-selected",
				"false",
			);
		});

		it("keeps the selection on Escape with disallowEmptySelection", () => {
			const { getByTestId, press } = setup({
				defaultSelectedValue: ["docs"],
				disallowEmptySelection: true,
			});

			press("Escape");

			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});

		it("ignores keys from editable targets", () => {
			const { getByTestId } = render(() => (
				<TreeView collection={makeCollection()}>
					<TreeView.Tree>
						<input data-testid="input" />
						<TopLevelNodes />
					</TreeView.Tree>
				</TreeView>
			));

			fireEvent.keyDown(getByTestId("input"), { key: "*" });
			flush();

			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"false",
			);
		});
	});

	describe("selection", () => {
		it("selects a single node on click", () => {
			const onSelectedValueChange = vi.fn();
			const { getByTestId } = render(() => (
				<TreeExample onSelectedValueChange={onSelectedValueChange} />
			));

			fireEvent.click(node(getByTestId, "readme"));
			flush();

			expect(onSelectedValueChange).toHaveBeenLastCalledWith(["readme"]);

			fireEvent.click(getByTestId("control-photos"));
			flush();

			expect(onSelectedValueChange).toHaveBeenLastCalledWith(["photos"]);
			expect(node(getByTestId, "photos")).toHaveAttribute("data-selected");
			expect(node(getByTestId, "readme")).not.toHaveAttribute("data-selected");
		});

		it("renders the item indicator only when selected", () => {
			const { getByTestId, queryByTestId } = render(() => <TreeExample />);

			expect(queryByTestId("indicator-readme")).toBeNull();

			fireEvent.click(node(getByTestId, "readme"));
			flush();

			expect(getByTestId("indicator-readme")).toHaveAttribute(
				"aria-hidden",
				"true",
			);
		});

		it("selects several nodes in multiple mode", () => {
			const onSelectedValueChange = vi.fn();
			const { getByTestId } = render(() => (
				<TreeExample
					selectionMode="multiple"
					onSelectedValueChange={onSelectedValueChange}
				/>
			));

			fireEvent.click(node(getByTestId, "readme"));
			flush();
			fireEvent.click(getByTestId("control-docs"));
			flush();

			expect(onSelectedValueChange).toHaveBeenLastCalledWith(
				expect.arrayContaining(["readme", "docs"]),
			);
		});

		it("selects a range with Shift+Click", () => {
			const onSelectedValueChange = vi.fn();
			const { getByTestId } = render(() => (
				<TreeExample
					selectionMode="multiple"
					expandOnClick={false}
					onSelectedValueChange={onSelectedValueChange}
				/>
			));

			fireEvent.click(getByTestId("control-docs"));
			flush();
			fireEvent.click(node(getByTestId, "readme"), { shiftKey: true });
			flush();

			expect([...onSelectedValueChange.mock.lastCall![0]].sort()).toEqual([
				"docs",
				"photos",
				"readme",
			]);
		});

		it("extends the selection with Shift+Arrow and selects all with Ctrl+A", () => {
			const onSelectedValueChange = vi.fn();
			const { getByRole } = render(() => (
				<TreeExample
					selectionMode="multiple"
					defaultExpandedValue={["photos"]}
					onSelectedValueChange={onSelectedValueChange}
				/>
			));

			fireEvent.focusIn(getByRole("tree"));
			flush();

			fireEvent.keyDown(document.activeElement!, { key: " " });
			flush();
			fireEvent.keyDown(document.activeElement!, {
				key: "ArrowDown",
				shiftKey: true,
			});
			flush();

			expect([...onSelectedValueChange.mock.lastCall![0]].sort()).toEqual([
				"docs",
				"photos",
			]);

			fireEvent.keyDown(document.activeElement!, { key: "a", ctrlKey: true });
			flush();

			// Visible, non-disabled nodes only.
			expect([...onSelectedValueChange.mock.lastCall![0]].sort()).toEqual([
				"beach",
				"city",
				"docs",
				"photos",
				"readme",
			]);
		});

		it("does not select in none mode", () => {
			const onSelectedValueChange = vi.fn();
			const { getByTestId } = render(() => (
				<TreeExample
					selectionMode="none"
					onSelectedValueChange={onSelectedValueChange}
				/>
			));

			fireEvent.click(node(getByTestId, "readme"));
			flush();

			expect(onSelectedValueChange).not.toHaveBeenCalled();
			expect(node(getByTestId, "readme")).not.toHaveAttribute("data-selected");
		});

		it("supports a controlled selection", () => {
			const [selected, setSelected] = createSignal(["readme"]);
			const onSelectedValueChange = vi.fn();

			const { getByTestId } = render(() => (
				<TreeExample
					selectedValue={selected()}
					onSelectedValueChange={onSelectedValueChange}
				/>
			));

			expect(node(getByTestId, "readme")).toHaveAttribute("data-selected");

			fireEvent.click(getByTestId("control-docs"));
			flush();

			expect(onSelectedValueChange).toHaveBeenLastCalledWith(["docs"]);
			// Not applied until the parent updates the prop.
			expect(node(getByTestId, "readme")).toHaveAttribute("data-selected");

			setSelected(["docs"]);
			flush();

			expect(node(getByTestId, "docs")).toHaveAttribute("data-selected");
			expect(node(getByTestId, "readme")).not.toHaveAttribute("data-selected");
		});

		it("does not select disabled nodes", () => {
			const onSelectedValueChange = vi.fn();
			const { getByTestId } = render(() => (
				<TreeExample
					defaultExpandedValue={["photos"]}
					onSelectedValueChange={onSelectedValueChange}
				/>
			));

			fireEvent.click(node(getByTestId, "mountain"));
			flush();

			expect(onSelectedValueChange).not.toHaveBeenCalled();
		});
	});

	describe("expansion", () => {
		it("toggles a branch when its control is clicked", () => {
			vi.useFakeTimers();

			const { getByTestId, queryByTestId } = render(() => <TreeExample />);

			expect(queryByTestId("content-docs")).toBeNull();

			fireEvent.click(getByTestId("control-docs"));
			flush();

			expect(getByTestId("content-docs")).toBeInTheDocument();
			expect(node(getByTestId, "docs")).toHaveAttribute("data-selected");

			fireEvent.click(getByTestId("control-docs"));
			flush();
			vi.runAllTimers();
			flush();

			expect(queryByTestId("content-docs")).toBeNull();
		});

		it("toggles without selecting with BranchTrigger", () => {
			const onSelectedValueChange = vi.fn();
			const { getByTestId } = render(() => (
				<TreeExample onSelectedValueChange={onSelectedValueChange} />
			));

			fireEvent.pointerDown(getByTestId("trigger-docs"), {
				pointerType: "mouse",
				button: 0,
			});
			fireEvent.click(getByTestId("trigger-docs"));
			flush();

			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
			expect(onSelectedValueChange).not.toHaveBeenCalled();
		});

		it("does not toggle on click when expandOnClick is false", () => {
			const { getByTestId } = render(() => (
				<TreeExample expandOnClick={false} />
			));

			fireEvent.click(getByTestId("control-docs"));
			flush();

			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"false",
			);
			expect(node(getByTestId, "docs")).toHaveAttribute("data-selected");

			fireEvent.click(getByTestId("trigger-docs"));
			flush();

			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
		});

		it("supports a controlled expanded value", () => {
			const [expanded, setExpanded] = createSignal<string[]>([]);
			const onExpandedValueChange = vi.fn();

			const { getByTestId } = render(() => (
				<TreeExample
					expandedValue={expanded()}
					onExpandedValueChange={onExpandedValueChange}
				/>
			));

			fireEvent.click(getByTestId("control-docs"));
			flush();

			expect(onExpandedValueChange).toHaveBeenLastCalledWith(["docs"]);
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"false",
			);

			setExpanded(["docs", "photos"]);
			flush();

			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
			expect(node(getByTestId, "photos")).toHaveAttribute(
				"aria-expanded",
				"true",
			);
		});

		it("moves focus to a branch collapsed with focus inside", () => {
			const { getByRole, getByTestId } = render(() => (
				<TreeExample defaultExpandedValue={["docs"]} />
			));

			fireEvent.focusIn(getByRole("tree"));
			flush();
			fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
			flush();
			expect(document.activeElement).toBe(node(getByTestId, "work"));

			fireEvent.click(getByTestId("trigger-docs"));
			flush();

			expect(document.activeElement).toBe(node(getByTestId, "docs"));
			expect(node(getByTestId, "docs")).toHaveAttribute("tabindex", "0");
		});

		it("does not expand or collapse a disabled branch", () => {
			const rootNode = fileTree();
			rootNode.children![0].disabled = true;

			const { getByTestId } = render(() => (
				<TreeExample collection={makeCollection(rootNode)} />
			));

			const docs = node(getByTestId, "docs");

			expect(docs).toHaveAttribute("aria-disabled", "true");

			fireEvent.click(getByTestId("control-docs"));
			fireEvent.click(getByTestId("trigger-docs"));
			flush();

			expect(docs).toHaveAttribute("aria-expanded", "false");
			expect(docs).not.toHaveAttribute("tabindex");
		});

		it("keeps the content mounted with forceMount", () => {
			const { getByTestId } = render(() => <TreeExample forceMount />);

			expect(getByTestId("content-docs")).toBeInTheDocument();
			expect(getByTestId("content-docs")).toHaveAttribute("data-closed");
		});

		it("unmounts the content after the exit animation", () => {
			vi.useFakeTimers();

			const { getByTestId, queryByTestId } = render(() => (
				<TreeExample defaultExpandedValue={["docs"]} />
			));

			const content = getByTestId("content-docs");

			expect(content.getAttribute("style")).toContain(
				"--kb-tree-view-content-height: var(--kb-collapsible-content-height)",
			);

			fireEvent.click(getByTestId("trigger-docs"));
			flush();
			vi.runAllTimers();
			flush();

			expect(queryByTestId("content-docs")).toBeNull();
		});
	});

	describe("checkbox", () => {
		it("propagates checked state between branches and leaves", () => {
			const onCheckedValueChange = vi.fn();
			const { getByTestId } = render(() => (
				<TreeExample
					checkable
					defaultExpandedValue={["docs", "work"]}
					onCheckedValueChange={onCheckedValueChange}
				/>
			));

			fireEvent.click(getByTestId("checkbox-report"));
			flush();

			expect(onCheckedValueChange).toHaveBeenLastCalledWith(["report"]);
			expect(node(getByTestId, "report")).toHaveAttribute(
				"aria-checked",
				"true",
			);
			expect(node(getByTestId, "work")).toHaveAttribute(
				"aria-checked",
				"mixed",
			);
			expect(node(getByTestId, "work")).toHaveAttribute("data-indeterminate");
			expect(getByTestId("checkbox-work")).toHaveAttribute(
				"data-state",
				"indeterminate",
			);
			expect(node(getByTestId, "docs")).toHaveAttribute(
				"aria-checked",
				"mixed",
			);

			fireEvent.click(getByTestId("checkbox-docs"));
			flush();

			expect([...onCheckedValueChange.mock.lastCall![0]].sort()).toEqual([
				"report",
				"resume",
				"slides",
			]);
			expect(node(getByTestId, "docs")).toHaveAttribute("aria-checked", "true");
			expect(node(getByTestId, "docs")).toHaveAttribute("data-checked");

			fireEvent.click(getByTestId("checkbox-docs"));
			flush();

			expect(onCheckedValueChange).toHaveBeenLastCalledWith([]);
			expect(node(getByTestId, "work")).toHaveAttribute(
				"aria-checked",
				"false",
			);
		});

		it("keeps disabled leaves unchanged", () => {
			const onCheckedValueChange = vi.fn();
			const { getByTestId } = render(() => (
				<TreeExample
					checkable
					defaultExpandedValue={["photos"]}
					onCheckedValueChange={onCheckedValueChange}
				/>
			));

			fireEvent.click(getByTestId("checkbox-photos"));
			flush();

			expect([...onCheckedValueChange.mock.lastCall![0]].sort()).toEqual([
				"beach",
				"city",
			]);
			expect(node(getByTestId, "photos")).toHaveAttribute(
				"aria-checked",
				"true",
			);

			fireEvent.click(getByTestId("checkbox-mountain"));
			flush();

			expect(node(getByTestId, "mountain")).toHaveAttribute(
				"aria-checked",
				"false",
			);
		});

		it("toggles checked with Space instead of selecting", () => {
			const onSelectedValueChange = vi.fn();
			const { getByRole, getByTestId } = render(() => (
				<TreeExample checkable onSelectedValueChange={onSelectedValueChange} />
			));

			fireEvent.focusIn(getByRole("tree"));
			flush();
			fireEvent.keyDown(document.activeElement!, { key: "End" });
			flush();
			fireEvent.keyDown(document.activeElement!, { key: " " });
			flush();

			expect(node(getByTestId, "readme")).toHaveAttribute(
				"aria-checked",
				"true",
			);
			expect(onSelectedValueChange).not.toHaveBeenCalled();
		});

		it("does not select the row when the checkbox is clicked", () => {
			const onSelectedValueChange = vi.fn();
			const { getByTestId } = render(() => (
				<TreeExample checkable onSelectedValueChange={onSelectedValueChange} />
			));

			const checkbox = getByTestId("checkbox-readme");

			fireEvent.pointerDown(checkbox, { pointerType: "mouse", button: 0 });
			fireEvent.click(checkbox);
			flush();

			expect(onSelectedValueChange).not.toHaveBeenCalled();
			expect(node(getByTestId, "readme")).toHaveAttribute(
				"aria-checked",
				"true",
			);
			expect(document.activeElement).toBe(node(getByTestId, "readme"));
		});

		it("supports a controlled checked value", () => {
			const [checked, setChecked] = createSignal<string[]>(["beach"]);
			const onCheckedValueChange = vi.fn();

			const { getByTestId } = render(() => (
				<TreeExample
					checkable
					checkedValue={checked()}
					onCheckedValueChange={onCheckedValueChange}
				/>
			));

			expect(node(getByTestId, "photos")).toHaveAttribute(
				"aria-checked",
				"mixed",
			);

			fireEvent.click(getByTestId("checkbox-readme"));
			flush();

			expect([...onCheckedValueChange.mock.lastCall![0]].sort()).toEqual([
				"beach",
				"readme",
			]);
			expect(node(getByTestId, "readme")).toHaveAttribute(
				"aria-checked",
				"false",
			);

			setChecked(["beach", "city"]);
			flush();

			expect(node(getByTestId, "photos")).toHaveAttribute(
				"aria-checked",
				"true",
			);
		});
	});

	describe("lazy loading", () => {
		const lazyTree = (): Node => ({
			id: "root",
			label: "Root",
			children: [
				{ id: "remote", label: "Remote", childrenCount: 2 },
				{ id: "local", label: "Local" },
			],
		});

		const deferred = <T,>() => {
			let resolve!: (value: T) => void;
			let reject!: (error: unknown) => void;
			const promise = new Promise<T>((res, rej) => {
				resolve = res;
				reject = rej;
			});

			return { promise, resolve, reject };
		};

		const settle = async () => {
			await new Promise((resolve) => setTimeout(resolve, 0));
			flush();
		};

		const remoteChildren = (): Node[] => [
			{ id: "a", label: "Alpha" },
			{ id: "b", label: "Beta" },
		];

		it("loads the children of a lazy branch when it expands", async () => {
			const request = deferred<Node[]>();
			const loadChildren = vi.fn((_details: unknown) => request.promise);
			const onLoadChildrenComplete = vi.fn();

			const { getByTestId, queryByTestId } = render(() => (
				<TreeExample
					collection={makeCollection(lazyTree())}
					loadChildren={loadChildren}
					onLoadChildrenComplete={onLoadChildrenComplete}
				/>
			));

			const remote = node(getByTestId, "remote");

			expect(remote).toHaveAttribute("aria-expanded", "false");
			expect(remote).toHaveAttribute("data-branch");

			fireEvent.click(getByTestId("trigger-remote"));
			fireEvent.click(getByTestId("trigger-remote"));
			flush();

			expect(loadChildren).toHaveBeenCalledTimes(1);
			expect(loadChildren.mock.calls[0][0]).toMatchObject({
				value: "remote",
				valuePath: ["remote"],
				indexPath: [0],
			});
			expect(remote).toHaveAttribute("aria-busy", "true");
			expect(remote).toHaveAttribute("data-loading");
			expect(getByTestId("branch-indicator-remote")).toHaveAttribute(
				"data-loading",
			);
			expect(remote).toHaveAttribute("aria-expanded", "false");

			request.resolve(remoteChildren());
			await settle();

			expect(remote).not.toHaveAttribute("aria-busy");
			expect(remote).toHaveAttribute("aria-expanded", "true");
			expect(node(getByTestId, "a")).toHaveAttribute("aria-setsize", "2");
			expect(node(getByTestId, "b")).toHaveAttribute("aria-posinset", "2");
			expect(queryByTestId("node-a")).toBeInTheDocument();

			expect(onLoadChildrenComplete).toHaveBeenCalledTimes(1);
			const details = onLoadChildrenComplete.mock.calls[0][0];
			expect(details.value).toBe("remote");
			expect(details.children).toHaveLength(2);
			expect(
				(details.collection as TreeCollection<Node>).getChildValues("remote"),
			).toEqual(["a", "b"]);

			// Collapsing and expanding again does not reload.
			fireEvent.click(getByTestId("trigger-remote"));
			fireEvent.click(getByTestId("trigger-remote"));
			flush();

			expect(loadChildren).toHaveBeenCalledTimes(1);
		});

		it("keeps the branch collapsed when loading fails", async () => {
			const request = deferred<Node[]>();
			const onLoadChildrenError = vi.fn();

			const { getByTestId } = render(() => (
				<TreeExample
					collection={makeCollection(lazyTree())}
					loadChildren={() => request.promise}
					onLoadChildrenError={onLoadChildrenError}
				/>
			));

			fireEvent.click(getByTestId("trigger-remote"));
			flush();

			const error = new Error("offline");
			request.reject(error);
			await settle();

			const remote = node(getByTestId, "remote");

			expect(remote).toHaveAttribute("aria-expanded", "false");
			expect(remote).not.toHaveAttribute("data-loading");
			expect(onLoadChildrenError).toHaveBeenCalledWith(error, {
				value: "remote",
				node: expect.objectContaining({ id: "remote" }),
			});
		});

		it("aborts pending loads on unmount", () => {
			let signal: AbortSignal | undefined;

			const { getByTestId, unmount } = render(() => (
				<TreeExample
					collection={makeCollection(lazyTree())}
					loadChildren={(details) => {
						signal = details.signal;
						return new Promise(() => {});
					}}
				/>
			));

			fireEvent.click(getByTestId("trigger-remote"));
			flush();

			expect(signal?.aborted).toBe(false);

			unmount();

			expect(signal?.aborted).toBe(true);
		});

		it("transfers the checked state of an unloaded branch to its leaves", async () => {
			const request = deferred<Node[]>();
			const onCheckedValueChange = vi.fn();

			const { getByTestId } = render(() => (
				<TreeExample
					checkable
					collection={makeCollection(lazyTree())}
					defaultCheckedValue={["remote"]}
					loadChildren={() => request.promise}
					onCheckedValueChange={onCheckedValueChange}
				/>
			));

			expect(node(getByTestId, "remote")).toHaveAttribute(
				"aria-checked",
				"true",
			);

			fireEvent.click(getByTestId("trigger-remote"));
			flush();

			request.resolve(remoteChildren());
			await settle();

			expect([...onCheckedValueChange.mock.lastCall![0]].sort()).toEqual([
				"a",
				"b",
			]);
			expect(node(getByTestId, "remote")).toHaveAttribute(
				"aria-checked",
				"true",
			);
			expect(node(getByTestId, "a")).toHaveAttribute("aria-checked", "true");
		});

		it("resets the loaded children when the collection prop changes", async () => {
			const [collection, setCollection] = createSignal(
				makeCollection(lazyTree()),
			);

			const { getByTestId, queryByTestId } = render(() => (
				<TreeExample
					collection={collection()}
					loadChildren={async () => remoteChildren()}
				/>
			));

			fireEvent.click(getByTestId("trigger-remote"));
			await settle();

			expect(queryByTestId("node-a")).toBeInTheDocument();

			setCollection(makeCollection(lazyTree()));
			flush();

			expect(queryByTestId("node-a")).toBeNull();
		});

		it("applies concurrent loads with a controlled collection", async () => {
			const tree: Node = {
				id: "root",
				label: "Root",
				children: [
					{ id: "r1", label: "R1", childrenCount: 1 },
					{ id: "r2", label: "R2", childrenCount: 1 },
				],
			};
			const [collection, setCollection] = createSignal(makeCollection(tree));
			const requests = new Map<string, { resolve: (value: Node[]) => void }>();
			const onLoadChildrenComplete = vi.fn(
				(details: { collection: TreeCollection<Node> }) =>
					setCollection(details.collection),
			);

			const { getByRole, getByTestId, queryByTestId } = render(() => (
				<TreeExample
					collection={collection()}
					loadChildren={({ value }) => {
						const request = deferred<Node[]>();
						requests.set(value, request);
						return request.promise;
					}}
					onLoadChildrenComplete={onLoadChildrenComplete}
				/>
			));

			fireEvent.focusIn(getByRole("tree"));
			flush();
			fireEvent.keyDown(document.activeElement!, { key: "*" });
			flush();

			expect([...requests.keys()]).toEqual(["r1", "r2"]);

			requests.get("r1")!.resolve([{ id: "r1-child", label: "R1 child" }]);
			await settle();

			expect(queryByTestId("node-r1-child")).toBeInTheDocument();

			requests.get("r2")!.resolve([{ id: "r2-child", label: "R2 child" }]);
			await settle();

			expect(onLoadChildrenComplete).toHaveBeenCalledTimes(2);
			expect(node(getByTestId, "r1")).toHaveAttribute("aria-expanded", "true");
			expect(node(getByTestId, "r2")).toHaveAttribute("aria-expanded", "true");
			expect(node(getByTestId, "r2")).not.toHaveAttribute("aria-busy");
			expect(queryByTestId("node-r1-child")).toBeInTheDocument();
			expect(queryByTestId("node-r2-child")).toBeInTheDocument();
		});

		it("aborts pending loads when a new collection prop replaces the tree", async () => {
			const request = deferred<Node[]>();
			const [collection, setCollection] = createSignal(
				makeCollection(lazyTree()),
			);
			const onLoadChildrenComplete = vi.fn();
			let signal: AbortSignal | undefined;

			const { getByTestId, queryByTestId } = render(() => (
				<TreeExample
					collection={collection()}
					loadChildren={(details) => {
						signal = details.signal;
						return request.promise;
					}}
					onLoadChildrenComplete={onLoadChildrenComplete}
				/>
			));

			fireEvent.click(getByTestId("trigger-remote"));
			flush();

			setCollection(makeCollection(lazyTree()));
			flush();

			expect(signal?.aborted).toBe(true);
			expect(node(getByTestId, "remote")).not.toHaveAttribute("aria-busy");

			request.resolve(remoteChildren());
			await settle();

			expect(onLoadChildrenComplete).not.toHaveBeenCalled();
			expect(queryByTestId("node-a")).toBeNull();
		});

		it("loads children when a lazy branch is initially expanded via defaultExpandedValue", async () => {
			const request = deferred<Node[]>();
			const loadChildren = vi.fn(() => request.promise);

			const { getByTestId, queryByTestId } = render(() => (
				<TreeExample
					collection={makeCollection(lazyTree())}
					defaultExpandedValue={["remote"]}
					loadChildren={loadChildren}
				/>
			));
			flush();

			expect(loadChildren).toHaveBeenCalledTimes(1);
			expect(node(getByTestId, "remote")).toHaveAttribute("aria-busy", "true");
			expect(queryByTestId("node-a")).toBeNull();

			request.resolve(remoteChildren());
			await settle();

			expect(node(getByTestId, "remote")).not.toHaveAttribute("aria-busy");
			expect(getByTestId("node-a")).toBeInTheDocument();
			expect(getByTestId("node-b")).toBeInTheDocument();
		});

		it("loads children when a controlled expandedValue expands a lazy branch after mount", async () => {
			const [expanded, setExpanded] = createSignal<string[]>([]);
			const loadChildren = vi.fn(async () => remoteChildren());

			const { getByTestId, queryByTestId } = render(() => (
				<TreeExample
					collection={makeCollection(lazyTree())}
					expandedValue={expanded()}
					onExpandedValueChange={setExpanded}
					loadChildren={loadChildren}
				/>
			));
			flush();

			expect(loadChildren).not.toHaveBeenCalled();

			setExpanded(["remote"]);
			await settle();

			expect(loadChildren).toHaveBeenCalledTimes(1);
			expect(getByTestId("node-a")).toBeInTheDocument();
			expect(queryByTestId("node-b")).toBeInTheDocument();
		});

		it("does not retry a rejected state-driven load in a loop, and retries after collapse and re-expand", async () => {
			const [expanded, setExpanded] = createSignal<string[]>(["remote"]);
			let shouldFail = true;
			const loadChildren = vi.fn(async () => {
				if (shouldFail) {
					throw new Error("offline");
				}
				return remoteChildren();
			});
			const onLoadChildrenError = vi.fn();

			const { getByTestId } = render(() => (
				<TreeExample
					collection={makeCollection(lazyTree())}
					expandedValue={expanded()}
					onExpandedValueChange={setExpanded}
					loadChildren={loadChildren}
					onLoadChildrenError={onLoadChildrenError}
				/>
			));
			await settle();

			expect(loadChildren).toHaveBeenCalledTimes(1);
			expect(onLoadChildrenError).toHaveBeenCalledTimes(1);

			// Unrelated expansion change does not re-trigger the failed branch.
			setExpanded(["remote", "local"]);
			await settle();
			expect(loadChildren).toHaveBeenCalledTimes(1);

			// Collapsing and re-expanding retries.
			shouldFail = false;
			setExpanded([]);
			flush();
			setExpanded(["remote"]);
			await settle();

			expect(loadChildren).toHaveBeenCalledTimes(2);
			expect(getByTestId("node-a")).toBeInTheDocument();
		});
	});
});
