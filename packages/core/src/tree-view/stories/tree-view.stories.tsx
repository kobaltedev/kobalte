import { createSignal, For, Show } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import { I18nProvider } from "../../i18n/index.tsx";
import {
	createTreeCollection,
	type TreeCollection,
	TreeView,
	type TreeViewRootOptions,
	useTreeViewContext,
	useTreeViewNodeContext,
} from "../index.tsx";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/TreeView",
	tags: ["autodocs"],
});

export default meta;

interface FileNode {
	id: string;
	name: string;
	disabled?: boolean;
	childrenCount?: number;
	children?: FileNode[];
}

const files = (): FileNode => ({
	id: "root",
	name: "",
	children: [
		{
			id: "src",
			name: "src",
			children: [
				{
					id: "components",
					name: "components",
					children: [
						{ id: "button.tsx", name: "button.tsx" },
						{ id: "dialog.tsx", name: "dialog.tsx" },
						{ id: "tree-view.tsx", name: "tree-view.tsx" },
					],
				},
				{ id: "index.ts", name: "index.ts" },
				{ id: "utils.ts", name: "utils.ts" },
			],
		},
		{
			id: "public",
			name: "public",
			children: [
				{ id: "favicon.ico", name: "favicon.ico" },
				{ id: "robots.txt", name: "robots.txt", disabled: true },
			],
		},
		{ id: "package.json", name: "package.json" },
		{ id: "readme.md", name: "README.md" },
	],
});

const fileCollection = (rootNode: FileNode = files()) =>
	createTreeCollection<FileNode>({
		rootNode,
		nodeToString: (node) => node.name,
	});

function CheckboxMark() {
	const node = useTreeViewNodeContext();

	return (
		<TreeView.NodeCheckbox class={style.checkbox}>
			{node.state().checked === "indeterminate"
				? "–"
				: node.state().checked
					? "✓"
					: ""}
		</TreeView.NodeCheckbox>
	);
}

function TreeNode(props: {
	node: FileNode;
	checkable?: boolean;
	animated?: boolean;
	indentGuides?: boolean;
}) {
	const context = useTreeViewContext<FileNode>();

	return (
		<Show
			when={context.collection().isBranchNode(props.node)}
			fallback={
				<TreeView.Item node={props.node} class={style.item}>
					<Show when={props.checkable}>
						<CheckboxMark />
					</Show>
					<TreeView.ItemText>{props.node.name}</TreeView.ItemText>
				</TreeView.Item>
			}
		>
			<TreeView.Branch node={props.node} class={style.branch}>
				<TreeView.BranchControl class={style.control}>
					<TreeView.BranchTrigger>
						<TreeView.BranchIndicator class={style.indicator}>
							▸
						</TreeView.BranchIndicator>
					</TreeView.BranchTrigger>
					<Show when={props.checkable}>
						<CheckboxMark />
					</Show>
					<TreeView.ItemText>{props.node.name}</TreeView.ItemText>
				</TreeView.BranchControl>
				<TreeView.BranchContent
					class={[style.content, { [style.animated]: props.animated }]}
				>
					<Show when={props.indentGuides}>
						<TreeView.BranchIndentGuide class={style.guide} />
					</Show>
					<ChildNodes {...props} />
				</TreeView.BranchContent>
			</TreeView.Branch>
		</Show>
	);
}

function ChildNodes(props: {
	checkable?: boolean;
	animated?: boolean;
	indentGuides?: boolean;
}) {
	const nodeContext = useTreeViewNodeContext<FileNode>();

	return (
		<For each={nodeContext.childNodes()} keyed={(node) => node.id}>
			{(node) => (
				<TreeNode
					node={node()}
					checkable={props.checkable}
					animated={props.animated}
					indentGuides={props.indentGuides}
				/>
			)}
		</For>
	);
}

function TopLevelNodes(props: {
	checkable?: boolean;
	animated?: boolean;
	indentGuides?: boolean;
}) {
	const context = useTreeViewContext<FileNode>();

	return (
		<For
			each={context.collection().getNodeChildren(context.collection().rootNode)}
			keyed={(node) => node.id}
		>
			{(node) => (
				<TreeNode
					node={node()}
					checkable={props.checkable}
					animated={props.animated}
					indentGuides={props.indentGuides}
				/>
			)}
		</For>
	);
}

function FileTree(
	props: Partial<TreeViewRootOptions<FileNode>> & {
		animated?: boolean;
		indentGuides?: boolean;
	},
) {
	return (
		<TreeView
			collection={props.collection ?? fileCollection()}
			class={style.wrapper}
			{...props}
		>
			<TreeView.Label class={style.label}>Files</TreeView.Label>
			<TreeView.Tree class={style.tree}>
				<TopLevelNodes
					checkable={props.checkable}
					animated={props.animated}
					indentGuides={props.indentGuides}
				/>
			</TreeView.Tree>
		</TreeView>
	);
}

/** Single selection; click a folder or use the arrow keys to expand it. */
export const Basic = meta.story({
	name: "Basic",
	render: () => <FileTree defaultExpandedValue={["src"]} />,
});

/** Multiple selection with Shift/Ctrl modifiers, Shift+Arrow and Ctrl+A. */
export const MultipleSelection = meta.story({
	name: "MultipleSelection",
	render: () => (
		<FileTree selectionMode="multiple" defaultExpandedValue={["src"]} />
	),
});

/** Controlled selected and expanded values. */
export const Controlled = meta.story({
	name: "Controlled",
	render: () => {
		const [selected, setSelected] = createSignal<string[]>(["index.ts"]);
		const [expanded, setExpanded] = createSignal<string[]>(["src"]);

		return (
			<div>
				<FileTree
					selectedValue={selected()}
					onSelectedValueChange={setSelected}
					expandedValue={expanded()}
					onExpandedValueChange={setExpanded}
				/>
				<p>Selected: {selected().join(", ") || "none"}</p>
				<p>Expanded: {expanded().join(", ") || "none"}</p>
				<button type="button" onClick={() => setExpanded([])}>
					Collapse all
				</button>
			</div>
		);
	},
});

/** Checkboxes propagate to descendants and show an indeterminate state on parents. */
export const Checkbox = meta.story({
	name: "Checkbox",
	render: () => {
		const [checked, setChecked] = createSignal<string[]>(["button.tsx"]);

		return (
			<div>
				<FileTree
					checkable
					selectionMode="none"
					defaultExpandedValue={["src", "components"]}
					checkedValue={checked()}
					onCheckedValueChange={setChecked}
				/>
				<p>Checked: {checked().join(", ") || "none"}</p>
			</div>
		);
	},
});

/** Branches with `childrenCount` and no children load them on first expansion. */
export const LazyLoading = meta.story({
	name: "LazyLoading",
	render: () => {
		const rootNode: FileNode = {
			id: "root",
			name: "",
			children: [
				{ id: "remote-a", name: "remote-a", childrenCount: 3 },
				{ id: "remote-b", name: "remote-b", childrenCount: 2 },
				{ id: "local.txt", name: "local.txt" },
			],
		};

		const [collection] = createSignal<TreeCollection<FileNode>>(
			fileCollection(rootNode),
		);

		return (
			<FileTree
				collection={collection()}
				loadChildren={({ value, node }) =>
					new Promise<FileNode[]>((resolve) =>
						setTimeout(
							() =>
								resolve(
									Array.from({ length: node.childrenCount ?? 0 }, (_, i) => ({
										id: `${value}/file-${i + 1}`,
										name: `file-${i + 1}.txt`,
									})),
								),
							800,
						),
					)
				}
			/>
		);
	},
});

/** Animates the branch content with `--kb-tree-view-content-height`. */
export const Animated = meta.story({
	name: "Animated",
	render: () => <FileTree animated />,
});

/** Disabled nodes are skipped by the keyboard and can't be selected. */
export const Disabled = meta.story({
	name: "Disabled",
	render: () => {
		const rootNode = files();
		rootNode.children![0].disabled = true;

		return (
			<FileTree
				collection={fileCollection(rootNode)}
				defaultExpandedValue={["public"]}
			/>
		);
	},
});

/** In right-to-left locales, ArrowLeft expands and ArrowRight collapses. */
export const RTL = meta.story({
	name: "RTL",
	render: () => (
		<I18nProvider locale="ar">
			<FileTree defaultExpandedValue={["src"]} />
		</I18nProvider>
	),
});

/** Decorative lines along the children of each branch. */
export const IndentGuides = meta.story({
	name: "IndentGuides",
	render: () => (
		<FileTree indentGuides defaultExpandedValue={["src", "components"]} />
	),
});
