import { captureReactivityDiagnostics } from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createSignal, flush, useContext } from "solid-js";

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

	it("accepts the same file again after it was deleted", async () => {
		const createObjectURL = URL.createObjectURL;
		const revokeObjectURL = URL.revokeObjectURL;
		let nextUrl = 0;
		URL.createObjectURL = () => `blob:file-${nextUrl++}`;
		URL.revokeObjectURL = () => {};

		try {
			const user = userEvent.setup();
			const onFileChange = vi.fn();
			const { container, getByText, queryByText } = render(() => (
				<FileField.Root onFileChange={onFileChange}>
					<FileField.HiddenInput />
					<FileField.ItemList>
						{() => (
							<FileField.Item>
								<FileField.ItemName />
								<FileField.ItemDeleteTrigger>
									Delete
								</FileField.ItemDeleteTrigger>
							</FileField.Item>
						)}
					</FileField.ItemList>
				</FileField.Root>
			));

			const a = new File(["a"], "a.txt", { type: "text/plain" });
			const input = container.querySelector(
				'input[type="file"]',
			) as HTMLInputElement;

			await user.upload(input, a);
			flush();
			expect(getByText("a.txt")).toBeInTheDocument();

			fireEvent.click(getByText("Delete"));
			flush();
			expect(queryByText("a.txt")).not.toBeInTheDocument();
			expect(input.files).toHaveLength(0);

			// Like a browser, `upload` fires no change event when the input already holds the same files.
			await user.upload(input, a);
			flush();
			expect(onFileChange).toHaveBeenCalledTimes(3);
			expect(onFileChange.mock.calls[2][0].acceptedFiles).toEqual([a]);
			expect(getByText("a.txt")).toBeInTheDocument();
		} finally {
			URL.createObjectURL = createObjectURL;
			URL.revokeObjectURL = revokeObjectURL;
		}
	});

	it("reports the remaining files to onFileChange after a delete", () => {
		const createObjectURL = URL.createObjectURL;
		const revokeObjectURL = URL.revokeObjectURL;
		let nextUrl = 0;
		URL.createObjectURL = () => `blob:file-${nextUrl++}`;
		URL.revokeObjectURL = () => {};

		try {
			const onFileChange = vi.fn();
			const { container, getAllByText } = render(() => (
				<FileField.Root multiple maxFiles={5} onFileChange={onFileChange}>
					<FileField.HiddenInput />
					<FileField.ItemList>
						{() => (
							<FileField.Item>
								<FileField.ItemName />
								<FileField.ItemDeleteTrigger>
									Delete
								</FileField.ItemDeleteTrigger>
							</FileField.Item>
						)}
					</FileField.ItemList>
				</FileField.Root>
			));

			const a = new File(["a"], "a.txt", { type: "text/plain" });
			const b = new File(["b"], "b.txt", { type: "text/plain" });
			const input = container.querySelector(
				'input[type="file"]',
			) as HTMLInputElement;

			Object.defineProperty(input, "files", {
				value: [a, b],
				configurable: true,
			});
			fireEvent.change(input);
			flush();

			expect(getAllByText("Delete")).toHaveLength(2);
			onFileChange.mockClear();

			fireEvent.click(getAllByText("Delete")[0]);
			flush();

			expect(onFileChange).toHaveBeenCalledTimes(1);
			expect(onFileChange.mock.calls[0][0].acceptedFiles).toEqual([b]);
			expect(getAllByText("Delete")).toHaveLength(1);
		} finally {
			URL.createObjectURL = createObjectURL;
			URL.revokeObjectURL = revokeObjectURL;
		}
	});

	it("does not report earlier rejections to onFileChange after a delete", () => {
		const createObjectURL = URL.createObjectURL;
		const revokeObjectURL = URL.revokeObjectURL;
		let nextUrl = 0;
		URL.createObjectURL = () => `blob:file-${nextUrl++}`;
		URL.revokeObjectURL = () => {};

		try {
			const onFileChange = vi.fn();
			const { container, getByText } = render(() => (
				<FileField.Root
					multiple
					maxFiles={5}
					accept="text/plain"
					onFileChange={onFileChange}
				>
					<FileField.HiddenInput />
					<FileField.ItemList>
						{() => (
							<FileField.Item>
								<FileField.ItemName />
								<FileField.ItemDeleteTrigger>
									Delete
								</FileField.ItemDeleteTrigger>
							</FileField.Item>
						)}
					</FileField.ItemList>
				</FileField.Root>
			));

			const a = new File(["a"], "a.txt", { type: "text/plain" });
			const b = new File(["b"], "b.png", { type: "image/png" });
			const input = container.querySelector(
				'input[type="file"]',
			) as HTMLInputElement;

			Object.defineProperty(input, "files", {
				value: [a, b],
				configurable: true,
			});
			fireEvent.change(input);
			flush();

			expect(onFileChange).toHaveBeenCalledTimes(1);
			expect(onFileChange.mock.calls[0][0].acceptedFiles).toEqual([a]);
			expect(onFileChange.mock.calls[0][0].rejectedFiles).toEqual([
				{ file: b, errors: ["FILE_INVALID_TYPE"] },
			]);

			fireEvent.click(getByText("Delete"));
			flush();

			expect(onFileChange).toHaveBeenCalledTimes(2);
			expect(onFileChange.mock.calls[1][0]).toEqual({
				acceptedFiles: [],
				rejectedFiles: [],
			});
		} finally {
			URL.createObjectURL = createObjectURL;
			URL.revokeObjectURL = revokeObjectURL;
		}
	});

	it("clears the list when the form is reset", () => {
		const createObjectURL = URL.createObjectURL;
		const revokeObjectURL = URL.revokeObjectURL;
		URL.createObjectURL = () => "blob:file";
		const onRevoke = vi.fn();
		URL.revokeObjectURL = onRevoke;

		try {
			const onFileChange = vi.fn();
			const { container } = render(() => (
				<form>
					<FileField.Root onFileChange={onFileChange}>
						<FileField.HiddenInput />
						<FileField.ItemList>
							{() => (
								<FileField.Item>
									<FileField.ItemName />
								</FileField.Item>
							)}
						</FileField.ItemList>
					</FileField.Root>
				</form>
			));
			const form = container.querySelector("form") as HTMLFormElement;
			const input = container.querySelector("input") as HTMLInputElement;

			form.reset();
			flush();
			expect(onFileChange).not.toHaveBeenCalled();

			Object.defineProperty(input, "files", {
				value: [new File(["a"], "a.txt", { type: "text/plain" })],
				configurable: true,
			});
			fireEvent.change(input);
			flush();
			expect(container.querySelectorAll("li").length).toBe(1);

			form.reset();
			flush();
			expect(container.querySelectorAll("li").length).toBe(0);
			expect(onRevoke).toHaveBeenCalledWith("blob:file");
			expect(onFileChange).toHaveBeenLastCalledWith({
				acceptedFiles: [],
				rejectedFiles: [],
			});
		} finally {
			URL.createObjectURL = createObjectURL;
			URL.revokeObjectURL = revokeObjectURL;
		}
	});

	it("counts files already in the field toward maxFiles", () => {
		const createObjectURL = URL.createObjectURL;
		const revokeObjectURL = URL.revokeObjectURL;
		let nextUrl = 0;
		URL.createObjectURL = () => `blob:file-${nextUrl++}`;
		URL.revokeObjectURL = () => {};

		try {
			const onFileChange = vi.fn();
			const { container, getAllByText } = render(() => (
				<FileField.Root multiple maxFiles={2} onFileChange={onFileChange}>
					<FileField.HiddenInput />
					<FileField.ItemList>
						{() => (
							<FileField.Item>
								<FileField.ItemName />
								<FileField.ItemDeleteTrigger>
									Delete
								</FileField.ItemDeleteTrigger>
							</FileField.Item>
						)}
					</FileField.ItemList>
				</FileField.Root>
			));

			const a = new File(["a"], "a.txt", { type: "text/plain" });
			const b = new File(["b"], "b.txt", { type: "text/plain" });
			const c = new File(["c"], "c.txt", { type: "text/plain" });
			const input = container.querySelector(
				'input[type="file"]',
			) as HTMLInputElement;
			const select = (files: File[]) => {
				Object.defineProperty(input, "files", {
					value: files,
					configurable: true,
				});
				fireEvent.change(input);
				flush();
			};

			select([a]);
			select([b, c]);

			expect(getAllByText("Delete")).toHaveLength(1);
			expect(onFileChange.mock.calls[1][0].acceptedFiles).toEqual([]);
			expect(onFileChange.mock.calls[1][0].rejectedFiles).toEqual([
				{ file: b, errors: ["TOO_MANY_FILES"] },
				{ file: c, errors: ["TOO_MANY_FILES"] },
			]);

			select([b]);
			select([c]);

			expect(getAllByText("Delete")).toHaveLength(2);
			expect(onFileChange.mock.calls[3][0].rejectedFiles).toEqual([
				{ file: c, errors: ["TOO_MANY_FILES"] },
			]);

			fireEvent.click(getAllByText("Delete")[0]);
			flush();
			select([c]);

			expect(getAllByText("Delete")).toHaveLength(2);
			expect(onFileChange.mock.calls[5][0].acceptedFiles).toEqual([c]);
		} finally {
			URL.createObjectURL = createObjectURL;
			URL.revokeObjectURL = revokeObjectURL;
		}
	});

	it("keeps all the rejected files of a single file field in the context", () => {
		const a = new File(["a"], "a.txt", { type: "text/plain" });
		const b = new File(["b"], "b.txt", { type: "text/plain" });
		const image = new File(["c"], "c.png", { type: "image/png" });

		const RejectedFiles = () => {
			const context = useContext(FileField.Context);
			return (
				<output data-testid="rejected">
					{context?.rejectedFiles
						.map(({ file, errors }) => `${file.name} ${errors.join(" ")}`)
						.join(", ")}
				</output>
			);
		};

		const { getByTestId } = render(() => (
			<FileField.Root accept="text/plain">
				<FileField.Dropzone data-testid="dropzone" />
				<FileField.HiddenInput />
				<RejectedFiles />
			</FileField.Root>
		));

		const drop = (files: File[]) => {
			fireEvent.drop(getByTestId("dropzone"), {
				dataTransfer: { types: ["Files"], files },
			});
			flush();
		};
		const rejected = () => getByTestId("rejected").textContent;

		drop([image]);
		expect(rejected()).toBe("c.png FILE_INVALID_TYPE");

		drop([a, b]);
		expect(rejected()).toBe("a.txt TOO_MANY_FILES, b.txt TOO_MANY_FILES");

		drop([a]);
		expect(rejected()).toBe("");
	});

	describe("files held by the hidden input", () => {
		const a = new File(["a"], "a.txt", { type: "text/plain" });
		const b = new File(["b"], "b.txt", { type: "text/plain" });
		const c = new File(["c"], "c.txt", { type: "text/plain" });
		const image = new File(["d"], "d.png", { type: "image/png" });

		// jsdom has no `DataTransfer`.
		beforeEach(() => {
			vi.stubGlobal(
				"DataTransfer",
				class {
					files: File[] = [];
					items = { add: (file: File) => this.files.push(file) };
				},
			);
		});

		afterEach(() => {
			vi.unstubAllGlobals();
		});

		function setup(props: { multiple?: boolean; maxFiles?: number } = {}) {
			const { container, getByTestId } = render(() => (
				<FileField.Root accept="text/plain" {...props}>
					<FileField.Dropzone data-testid="dropzone" />
					<FileField.HiddenInput />
				</FileField.Root>
			));
			const input = container.querySelector(
				'input[type="file"]',
			) as HTMLInputElement;

			return {
				input,
				heldFiles: () => Array.from(input.files ?? [], (file) => file.name),
				pick: (files: File[]) => {
					Object.defineProperty(input, "files", {
						value: files,
						configurable: true,
						writable: true,
					});
					fireEvent.change(input);
					flush();
				},
				drop: (files: File[]) => {
					fireEvent.drop(getByTestId("dropzone"), {
						dataTransfer: { types: ["Files"], files },
					});
					flush();
				},
			};
		}

		it("are all the accepted files of a multiple field", () => {
			const { heldFiles, pick, drop } = setup({ multiple: true, maxFiles: 3 });

			pick([a]);
			expect(heldFiles()).toEqual(["a.txt"]);

			drop([b]);
			expect(heldFiles()).toEqual(["a.txt", "b.txt"]);

			pick([c, image]);
			expect(heldFiles()).toEqual(["a.txt", "b.txt", "c.txt"]);

			// Over `maxFiles`.
			pick([a]);
			expect(heldFiles()).toEqual(["a.txt", "b.txt", "c.txt"]);
		});

		it("are the accepted file of a single file field", () => {
			const { heldFiles, pick, drop } = setup();

			pick([image]);
			expect(heldFiles()).toEqual([]);

			drop([a]);
			expect(heldFiles()).toEqual(["a.txt"]);

			pick([image]);
			expect(heldFiles()).toEqual(["a.txt"]);

			drop([b, c]);
			expect(heldFiles()).toEqual(["a.txt"]);

			pick([b]);
			expect(heldFiles()).toEqual(["b.txt"]);
		});

		it("are only cleared for a rejected file when 'DataTransfer' is not available", async () => {
			vi.unstubAllGlobals();
			const { input, heldFiles } = setup();
			const user = userEvent.setup({ applyAccept: false });

			await user.upload(input, a);
			flush();
			expect(heldFiles()).toEqual(["a.txt"]);

			await user.upload(input, image);
			flush();
			expect(heldFiles()).toEqual([]);
		});
	});

	it("revokes object URLs when replacing a file in single-file mode and on unmount", () => {
		const createObjectURL = URL.createObjectURL;
		const revokeObjectURL = URL.revokeObjectURL;
		let nextUrl = 0;
		const revoked: string[] = [];
		URL.createObjectURL = () => `blob:file-${nextUrl++}`;
		URL.revokeObjectURL = (url: string) => {
			revoked.push(url);
		};

		try {
			const { container, unmount } = render(() => (
				<FileField.Root>
					<FileField.HiddenInput />
				</FileField.Root>
			));

			const input = container.querySelector(
				'input[type="file"]',
			) as HTMLInputElement;
			const a = new File(["a"], "a.txt", { type: "text/plain" });
			const b = new File(["b"], "b.txt", { type: "text/plain" });

			Object.defineProperty(input, "files", {
				value: [a],
				configurable: true,
			});
			fireEvent.change(input);
			flush();
			expect(revoked).toEqual([]);

			// Replacing the file in single-file mode revokes the previous Blob URL.
			Object.defineProperty(input, "files", {
				value: [b],
				configurable: true,
			});
			fireEvent.change(input);
			flush();
			expect(revoked).toEqual(["blob:file-0"]);

			// Unmounting revokes any remaining Blob URLs.
			unmount();
			expect(revoked).toEqual(["blob:file-0", "blob:file-1"]);
		} finally {
			URL.createObjectURL = createObjectURL;
			URL.revokeObjectURL = revokeObjectURL;
		}
	});

	describe("Dropzone", () => {
		function renderAnatomy(
			props: { allowDragAndDrop?: boolean; onFileChange?: () => void } = {},
			onDropzoneClick?: (event: MouseEvent) => void,
		) {
			const result = render(() => (
				<FileField.Root multiple {...props}>
					<FileField.Label>Documents</FileField.Label>
					<FileField.Dropzone data-testid="dropzone" onClick={onDropzoneClick}>
						Drop files here
						<FileField.Trigger>Choose files</FileField.Trigger>
					</FileField.Dropzone>
					<FileField.HiddenInput />
				</FileField.Root>
			));
			const input = result.container.querySelector(
				'input[type="file"]',
			) as HTMLInputElement;
			const inputClick = vi.spyOn(input, "click").mockImplementation(() => {});
			return {
				...result,
				input,
				inputClick,
				dropzone: result.getByTestId("dropzone"),
				trigger: result.getByText("Choose files"),
			};
		}

		function filesDataTransfer(files: File[]) {
			return {
				types: ["Files"],
				files,
				items: files.map((file) => ({ kind: "file", type: file.type })),
				dropEffect: "none",
			};
		}

		it("is a plain drop region, not a button wrapping the trigger", () => {
			const { dropzone, trigger } = renderAnatomy();

			expect(dropzone.hasAttribute("role")).toBe(false);
			expect(dropzone.hasAttribute("tabindex")).toBe(false);
			expect(dropzone.hasAttribute("aria-label")).toBe(false);
			expect(dropzone.contains(trigger)).toBe(true);
			expect(trigger.tagName).toBe("BUTTON");
		});

		it("does not open the file dialog when a key bubbles from the nested trigger", () => {
			const { trigger, inputClick } = renderAnatomy();

			fireEvent.keyDown(trigger, { key: "Enter" });
			fireEvent.keyDown(trigger, { key: " " });

			expect(inputClick).not.toHaveBeenCalled();
		});

		it("opens the file dialog once for a trigger click and once for a dropzone click", () => {
			const { trigger, dropzone, inputClick } = renderAnatomy();

			fireEvent.click(trigger);
			expect(inputClick).toHaveBeenCalledTimes(1);

			fireEvent.click(dropzone);
			expect(inputClick).toHaveBeenCalledTimes(2);
		});

		it("does not open the file dialog when 'onClick' prevents the event", () => {
			const onFileChange = vi.fn();
			const { trigger, dropzone, inputClick } = renderAnatomy(
				{ onFileChange },
				(event) => event.preventDefault(),
			);

			fireEvent.click(dropzone);
			expect(inputClick).not.toHaveBeenCalled();

			fireEvent.click(trigger);
			expect(inputClick).toHaveBeenCalledTimes(1);

			fireEvent.drop(dropzone, {
				dataTransfer: filesDataTransfer([
					new File(["a"], "a.txt", { type: "text/plain" }),
				]),
			});
			expect(onFileChange).toHaveBeenCalledTimes(1);
		});

		it("still opens on Enter and Space when the consumer opts in to button semantics", () => {
			const { container } = render(() => (
				<FileField.Root>
					<FileField.Dropzone role="button" tabindex="0" aria-label="Upload">
						Drop files here
					</FileField.Dropzone>
					<FileField.HiddenInput />
				</FileField.Root>
			));
			const input = container.querySelector(
				'input[type="file"]',
			) as HTMLInputElement;
			const inputClick = vi.spyOn(input, "click").mockImplementation(() => {});
			const dropzone = container.querySelector(
				'[role="button"]',
			) as HTMLElement;

			expect(dropzone.getAttribute("tabindex")).toBe("0");
			expect(dropzone.getAttribute("aria-label")).toBe("Upload");

			// `fireEvent` returns false when the handler called preventDefault, so
			// Space doesn't scroll the page.
			expect(fireEvent.keyDown(dropzone, { key: "Enter" })).toBe(false);
			expect(fireEvent.keyDown(dropzone, { key: " " })).toBe(false);

			expect(inputClick).toHaveBeenCalledTimes(2);
		});

		it("does not cancel other keys on an opted-in dropzone", () => {
			const { container } = render(() => (
				<FileField.Root>
					<FileField.Dropzone role="button" tabindex="0" aria-label="Upload">
						Drop files here
					</FileField.Dropzone>
					<FileField.HiddenInput />
				</FileField.Root>
			));
			const dropzone = container.querySelector(
				'[role="button"]',
			) as HTMLElement;

			expect(fireEvent.keyDown(dropzone, { key: "Tab" })).toBe(true);
		});

		it("sets aria-disabled only when the disabled dropzone has a role", () => {
			const { getByTestId } = render(() => (
				<>
					<FileField.Root disabled>
						<FileField.Dropzone data-testid="plain">Drop</FileField.Dropzone>
						<FileField.HiddenInput />
					</FileField.Root>
					<FileField.Root disabled>
						<FileField.Dropzone
							data-testid="button"
							role="button"
							tabindex="0"
							aria-label="Upload"
						>
							Drop
						</FileField.Dropzone>
						<FileField.HiddenInput />
					</FileField.Root>
					<FileField.Root>
						<FileField.Dropzone
							data-testid="enabled"
							role="button"
							tabindex="0"
							aria-label="Upload"
						>
							Drop
						</FileField.Dropzone>
						<FileField.HiddenInput />
					</FileField.Root>
				</>
			));

			expect(getByTestId("plain").hasAttribute("aria-disabled")).toBe(false);
			expect(getByTestId("button").getAttribute("aria-disabled")).toBe("true");
			expect(getByTestId("enabled").hasAttribute("aria-disabled")).toBe(false);
		});

		it("ignores dragover and drop when allowDragAndDrop is false", () => {
			const onFileChange = vi.fn();
			const { dropzone } = renderAnatomy({
				allowDragAndDrop: false,
				onFileChange,
			});
			const file = new File(["a"], "a.txt", { type: "text/plain" });

			const dragOverNotCancelled = fireEvent.dragOver(dropzone, {
				dataTransfer: filesDataTransfer([file]),
			});
			flush();
			expect(dragOverNotCancelled).toBe(true);
			expect(dropzone.hasAttribute("data-dragging")).toBe(false);

			const dropNotCancelled = fireEvent.drop(dropzone, {
				dataTransfer: filesDataTransfer([file]),
			});
			flush();
			expect(dropNotCancelled).toBe(true);
			expect(onFileChange).not.toHaveBeenCalled();
		});

		it("accepts dropped files when drag and drop is allowed", () => {
			const onFileChange = vi.fn();
			const { dropzone } = renderAnatomy({ onFileChange });
			const file = new File(["a"], "a.txt", { type: "text/plain" });

			const dragOverNotCancelled = fireEvent.dragOver(dropzone, {
				dataTransfer: filesDataTransfer([file]),
			});
			flush();
			expect(dragOverNotCancelled).toBe(false);
			expect(dropzone.hasAttribute("data-dragging")).toBe(true);

			fireEvent.drop(dropzone, { dataTransfer: filesDataTransfer([file]) });
			flush();
			expect(onFileChange).toHaveBeenCalledTimes(1);
			expect(onFileChange.mock.calls[0][0].acceptedFiles).toEqual([file]);
		});

		it("clears data-dragging after a successful drop", () => {
			const { dropzone } = renderAnatomy();
			const file = new File(["a"], "a.txt", { type: "text/plain" });

			fireEvent.dragOver(dropzone, { dataTransfer: filesDataTransfer([file]) });
			flush();
			expect(dropzone.hasAttribute("data-dragging")).toBe(true);

			fireEvent.drop(dropzone, { dataTransfer: filesDataTransfer([file]) });
			flush();
			expect(dropzone.hasAttribute("data-dragging")).toBe(false);
		});

		it("clears data-dragging on dragleave and drop after allowDragAndDrop turns off mid-drag", () => {
			const [allow, setAllow] = createSignal(true);
			const diagnostics = captureReactivityDiagnostics();
			try {
				const result = render(() => (
					<FileField.Root allowDragAndDrop={allow()}>
						<FileField.Dropzone data-testid="dropzone">
							Drop files here
						</FileField.Dropzone>
						<FileField.HiddenInput />
					</FileField.Root>
				));
				const dropzone = result.getByTestId("dropzone");
				const file = new File(["a"], "a.txt", { type: "text/plain" });

				fireEvent.dragOver(dropzone, {
					dataTransfer: filesDataTransfer([file]),
				});
				flush();
				expect(dropzone.hasAttribute("data-dragging")).toBe(true);

				setAllow(false);
				flush();
				fireEvent.dragLeave(dropzone);
				flush();
				expect(dropzone.hasAttribute("data-dragging")).toBe(false);

				setAllow(true);
				flush();
				fireEvent.dragOver(dropzone, {
					dataTransfer: filesDataTransfer([file]),
				});
				flush();
				expect(dropzone.hasAttribute("data-dragging")).toBe(true);

				setAllow(false);
				flush();
				fireEvent.drop(dropzone, { dataTransfer: filesDataTransfer([file]) });
				flush();
				expect(dropzone.hasAttribute("data-dragging")).toBe(false);
				expect(diagnostics.messages()).toEqual([]);
			} finally {
				diagnostics.stop();
			}
		});

		it("renders the documented anatomy without reactivity diagnostics", () => {
			const diagnostics = captureReactivityDiagnostics();
			try {
				const { trigger, dropzone } = renderAnatomy();
				fireEvent.click(trigger);
				fireEvent.click(dropzone);
				flush();
				expect(diagnostics.messages()).toEqual([]);
			} finally {
				diagnostics.stop();
			}
		});
	});
});
