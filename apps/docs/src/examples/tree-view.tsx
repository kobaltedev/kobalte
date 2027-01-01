import {
	createTreeCollection,
	TreeView,
	useTreeViewContext,
	useTreeViewNodeContext,
} from "@kobalte/core/tree-view";
import { createSignal, For, Show } from "solid-js";

import style from "./tree-view.module.css";

interface FileNode {
	id: string;
	name: string;
	childrenCount?: number;
	children?: FileNode[];
}

const collection = createTreeCollection<FileNode>({
	nodeToString: (node) => node.name,
	rootNode: {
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
						],
					},
					{ id: "index.ts", name: "index.ts" },
				],
			},
			{
				id: "public",
				name: "public",
				children: [{ id: "favicon.ico", name: "favicon.ico" }],
			},
			{ id: "package.json", name: "package.json" },
		],
	},
});

function TreeNode(props: { node: FileNode; checkable?: boolean }) {
	const context = useTreeViewContext<FileNode>();

	return (
		<Show
			when={context.collection().isBranchNode(props.node)}
			fallback={
				<TreeView.Item node={props.node} class={style["tree-view__item"]}>
					<Show when={props.checkable}>
						<NodeCheckbox />
					</Show>
					<TreeView.ItemText>{props.node.name}</TreeView.ItemText>
				</TreeView.Item>
			}
		>
			<TreeView.Branch node={props.node} class={style["tree-view__branch"]}>
				<TreeView.BranchControl class={style["tree-view__control"]}>
					<TreeView.BranchTrigger>
						<TreeView.BranchIndicator class={style["tree-view__indicator"]}>
							▸
						</TreeView.BranchIndicator>
					</TreeView.BranchTrigger>
					<Show when={props.checkable}>
						<NodeCheckbox />
					</Show>
					<TreeView.ItemText>{props.node.name}</TreeView.ItemText>
				</TreeView.BranchControl>
				<TreeView.BranchContent class={style["tree-view__content"]}>
					<ChildNodes checkable={props.checkable} />
				</TreeView.BranchContent>
			</TreeView.Branch>
		</Show>
	);
}

function ChildNodes(props: { checkable?: boolean }) {
	const node = useTreeViewNodeContext<FileNode>();

	return (
		<For each={node.childNodes()} keyed={(child) => child.id}>
			{(child) => <TreeNode node={child()} checkable={props.checkable} />}
		</For>
	);
}

function TopLevelNodes(props: { checkable?: boolean }) {
	const context = useTreeViewContext<FileNode>();

	return (
		<For
			each={context.collection().getNodeChildren(context.collection().rootNode)}
			keyed={(child) => child.id}
		>
			{(child) => <TreeNode node={child()} checkable={props.checkable} />}
		</For>
	);
}

function NodeCheckbox() {
	const node = useTreeViewNodeContext();

	return (
		<TreeView.NodeCheckbox class={style["tree-view__checkbox"]}>
			{node.state().checked === "indeterminate"
				? "–"
				: node.state().checked
					? "✓"
					: ""}
		</TreeView.NodeCheckbox>
	);
}

export function BasicExample() {
	return (
		<TreeView
			collection={collection}
			defaultExpandedValue={["src"]}
			class={style["tree-view"]}
		>
			<TreeView.Label class={style["tree-view__label"]}>Files</TreeView.Label>
			<TreeView.Tree class={style["tree-view__tree"]}>
				<TopLevelNodes />
			</TreeView.Tree>
		</TreeView>
	);
}

export function MultipleSelectionExample() {
	const [selected, setSelected] = createSignal<string[]>(["index.ts"]);

	return (
		<>
			<TreeView
				collection={collection}
				selectionMode="multiple"
				selectedValue={selected()}
				onSelectedValueChange={setSelected}
				defaultExpandedValue={["src"]}
				class={style["tree-view"]}
			>
				<TreeView.Label class={style["tree-view__label"]}>Files</TreeView.Label>
				<TreeView.Tree class={style["tree-view__tree"]}>
					<TopLevelNodes />
				</TreeView.Tree>
			</TreeView>
			<p class={style["tree-view__output"]}>
				Selected: {selected().join(", ") || "none"}
			</p>
		</>
	);
}

export function CheckboxExample() {
	const [checked, setChecked] = createSignal<string[]>(["button.tsx"]);

	return (
		<>
			<TreeView
				collection={collection}
				checkable
				selectionMode="none"
				checkedValue={checked()}
				onCheckedValueChange={setChecked}
				defaultExpandedValue={["src", "components"]}
				class={style["tree-view"]}
			>
				<TreeView.Label class={style["tree-view__label"]}>Files</TreeView.Label>
				<TreeView.Tree class={style["tree-view__tree"]}>
					<TopLevelNodes checkable />
				</TreeView.Tree>
			</TreeView>
			<p class={style["tree-view__output"]}>
				Checked: {checked().join(", ") || "none"}
			</p>
		</>
	);
}

const lazyCollection = createTreeCollection<FileNode>({
	nodeToString: (node) => node.name,
	rootNode: {
		id: "root",
		name: "",
		children: [
			{ id: "remote", name: "remote", childrenCount: 3 },
			{ id: "local.txt", name: "local.txt" },
		],
	},
});

export function LazyLoadingExample() {
	return (
		<TreeView
			collection={lazyCollection}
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
			class={style["tree-view"]}
		>
			<TreeView.Label class={style["tree-view__label"]}>Remote</TreeView.Label>
			<TreeView.Tree class={style["tree-view__tree"]}>
				<TopLevelNodes />
			</TreeView.Tree>
		</TreeView>
	);
}
