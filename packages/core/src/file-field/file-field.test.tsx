import { render } from "@solidjs/testing-library";

import * as FileField from ".";

describe("FileField", () => {
	it("gives the hidden input its own id and points the label at it", () => {
		const { getByText, container } = render(() => (
			<FileField.Root id="files">
				<FileField.Label>Documents</FileField.Label>
				<FileField.HiddenInput />
			</FileField.Root>
		));

		const root = container.querySelector('[role="group"]') as HTMLElement;
		const input = container.querySelector(
			'input[type="file"]',
		) as HTMLInputElement;
		const label = getByText("Documents") as HTMLLabelElement;

		expect(root.id).toBe("files");
		expect(input.id).not.toBe(root.id);
		expect(label.getAttribute("for")).toBe(input.id);
		expect(container.querySelectorAll(`[id="${input.id}"]`).length).toBe(1);
	});

	it("does not render its own options as attributes on the root", () => {
		const { container } = render(() => (
			<FileField.Root
				multiple
				accept="image/png"
				maxFiles={2}
				maxFileSize={100}
				minFileSize={1}
				allowDragAndDrop
				translations={{ bytes: "B", kb: "KB", mb: "MB", gb: "GB", tb: "TB" }}
			>
				<FileField.HiddenInput />
			</FileField.Root>
		));

		const root = container.querySelector('[role="group"]') as HTMLElement;

		for (const name of [
			"multiple",
			"accept",
			"maxfiles",
			"maxfilesize",
			"minfilesize",
			"allowdraganddrop",
			"translations",
		]) {
			expect(root.hasAttribute(name)).toBe(false);
		}
	});

	it("falls back to its default id when 'id' is explicitly undefined", () => {
		// A wrapper forwarding an unset `id` passes an explicit `undefined`.
		const { container } = render(() => (
			<>
				<FileField.Root id={undefined}>
					<FileField.Label>First</FileField.Label>
					<FileField.HiddenInput />
				</FileField.Root>
				<FileField.Root id={undefined}>
					<FileField.Label>Second</FileField.Label>
					<FileField.HiddenInput />
				</FileField.Root>
			</>
		));

		const roots = [...container.querySelectorAll('[role="group"]')];
		const inputs = [...container.querySelectorAll('input[type="file"]')];
		const labels = [...container.querySelectorAll("label")];

		for (const [i, root] of roots.entries()) {
			expect(root.id).toMatch(/^FileField-/);
			expect(inputs[i]!.id).toBe(`${root.id}-input`);
			expect(labels[i]!.getAttribute("for")).toBe(inputs[i]!.id);
		}
		expect(inputs[0]!.id).not.toBe(inputs[1]!.id);
	});
});
