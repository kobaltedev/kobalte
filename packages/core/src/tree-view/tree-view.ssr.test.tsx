import { renderToString } from "@solidjs/web";
import { For, Show } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { I18nProvider } from "../i18n/index.tsx";
import {
	createTreeCollection,
	TreeView,
	type TreeViewRootOptions,
	useTreeViewContext,
	useTreeViewNodeContext,
} from "./index.tsx";

interface Node {
	id: string;
	label: string;
	childrenCount?: number;
	children?: Node[];
}

const rootNode: Node = {
	id: "root",
	label: "Root",
	children: [
		{
			id: "docs",
			label: "Documents",
			children: [
				{ id: "report", label: "Report" },
				{ id: "resume", label: "Resume" },
			],
		},
		{
			id: "photos",
			label: "Photos",
			children: [{ id: "beach", label: "Beach" }],
		},
		{ id: "remote", label: "Remote", childrenCount: 3 },
		{ id: "readme", label: "Readme" },
	],
};

function TreeNode(props: { node: Node }) {
	const context = useTreeViewContext<Node>();

	return (
		<Show
			when={context.collection().isBranchNode(props.node)}
			fallback={
				<TreeView.Item node={props.node} data-node={props.node.id}>
					<TreeView.ItemText>{props.node.label}</TreeView.ItemText>
					<TreeView.ItemIndicator data-indicator={props.node.id} />
				</TreeView.Item>
			}
		>
			<TreeView.Branch node={props.node} data-node={props.node.id}>
				<TreeView.BranchControl>
					<TreeView.NodeCheckbox />
					<TreeView.ItemText>{props.node.label}</TreeView.ItemText>
				</TreeView.BranchControl>
				<TreeView.BranchContent>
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

function TreeExample(props: Partial<TreeViewRootOptions<Node>>) {
	return (
		<TreeView collection={createTreeCollection({ rootNode })} {...props}>
			<TreeView.Label>Files</TreeView.Label>
			<TreeView.Tree>
				<For each={rootNode.children} keyed={(node) => node.id}>
					{(node) => <TreeNode node={node()} />}
				</For>
			</TreeView.Tree>
		</TreeView>
	);
}

/** Returns the opening tag of the element with `data-node="<id>"`. */
function tagOf(html: string, id: string) {
	const match = html.match(new RegExp(`<[a-z]+[^>]*data-node="${id}"[^>]*>`));
	return match?.[0] ?? "";
}

describe("TreeView (SSR)", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("renders roles and tree attributes", () => {
		const html = renderToString(() => (
			<TreeExample defaultExpandedValue={["docs"]} />
		));

		expect(html).toContain('role="tree"');
		expect(html).toContain('tabindex="0"');

		const docs = tagOf(html, "docs");
		expect(docs).toContain('role="treeitem"');
		expect(docs).toContain('aria-level="1"');
		expect(docs).toContain('aria-setsize="4"');
		expect(docs).toContain('aria-posinset="1"');
		expect(docs).toContain('aria-expanded="true"');
		expect(docs).toContain('tabindex="-1"');

		const report = tagOf(html, "report");
		expect(report).toContain('aria-level="2"');
		expect(report).toContain('aria-setsize="2"');
		expect(report).not.toContain("aria-expanded");

		expect(html).toContain('role="group"');
	});

	it("renders expanded children and omits collapsed ones", () => {
		const html = renderToString(() => (
			<TreeExample defaultExpandedValue={["docs"]} />
		));

		expect(html).toContain("Report");
		expect(tagOf(html, "photos")).toContain('aria-expanded="false"');
		expect(html).not.toContain("Beach");
	});

	it("renders the default selection and checked state", () => {
		const html = renderToString(() => (
			<TreeExample defaultSelectedValue={["readme"]} />
		));

		expect(tagOf(html, "readme")).toContain('aria-selected="true"');
		expect(tagOf(html, "docs")).toContain('aria-selected="false"');

		const checked = renderToString(() => (
			<TreeExample checkable defaultCheckedValue={["report"]} />
		));

		expect(tagOf(checked, "docs")).toContain('aria-checked="mixed"');
		expect(tagOf(checked, "readme")).toContain('aria-checked="false"');
		expect(tagOf(checked, "readme")).not.toContain("aria-selected");
		expect(checked).toContain('data-state="indeterminate"');
	});

	it("never loads children or writes state on the server", () => {
		const loadChildren = vi.fn(() => Promise.resolve([]));
		const warn = vi.spyOn(console, "warn");
		const error = vi.spyOn(console, "error");

		const html = renderToString(() => (
			<TreeExample
				defaultExpandedValue={["remote"]}
				loadChildren={loadChildren}
			/>
		));

		expect(tagOf(html, "remote")).toContain('role="treeitem"');
		expect(loadChildren).not.toHaveBeenCalled();

		const messages = [...warn.mock.calls, ...error.mock.calls]
			.flat()
			.map(String)
			.join("\n");

		expect(messages).not.toContain("SERVER_WRITE");
	});

	it("labels branches, supports multiple selection, forceMount, item indicator and RTL on the server", () => {
		const html = renderToString(() => (
			<I18nProvider locale="ar">
				<TreeExample
					selectionMode="multiple"
					defaultSelectedValue={["readme"]}
					forceMount
				/>
			</I18nProvider>
		));

		expect(html).toContain('dir="rtl"');
		expect(html).toContain('aria-multiselectable="true"');
		expect(html).toContain('data-indicator="readme"');
		expect(html).not.toContain('data-indicator="report"');
		// Collapsed branch children are still rendered when forceMount is true.
		expect(html).toContain("Beach");

		const docs = tagOf(html, "docs");
		const labelledBy = docs.match(/aria-labelledby="([^"]+)"/)?.[1];
		expect(labelledBy).toBeTruthy();
		expect(html).toContain(`id="${labelledBy}"`);

		const ltrHtml = renderToString(() => <TreeExample />);
		expect(ltrHtml).not.toContain('dir="ltr"');
	});
});
