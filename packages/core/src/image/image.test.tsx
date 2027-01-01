/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/21a7c97dc8efa79fecca36428eec49f187294085/packages/react/avatar/src/Avatar.test.tsx
 */

import { render } from "@solidjs/testing-library";
import { createSignal, flush, Show } from "solid-js";
import { vi } from "vitest";

import * as Image from ".";

const ROOT_TEST_ID = "image-root";
const FALLBACK_TEXT = "AB";
const IMAGE_ALT_TEXT = "Fake Image";
const DELAY = 300;

describe.skipIf(process.env.GITHUB_ACTIONS)("Image", () => {
	describe("with fallback and a working image", () => {
		const originalGlobalImage = window.Image;

		beforeAll(() => {
			(window.Image as any) = class MockImage {
				onload: () => void = () => {};
				src = "";

				constructor() {
					setTimeout(() => {
						this.onload();
					}, DELAY);
				}
			};
		});

		afterAll(() => {
			window.Image = originalGlobalImage;
		});

		it("should render the fallback initially", () => {
			const { queryByText } = render(() => (
				<Image.Root data-testid={ROOT_TEST_ID}>
					<Image.Fallback>{FALLBACK_TEXT}</Image.Fallback>
					<Image.Img src="/test.jpg" alt={IMAGE_ALT_TEXT} />
				</Image.Root>
			));

			const fallback = queryByText(FALLBACK_TEXT);
			expect(fallback).toBeInTheDocument();
		});

		it("should not render the image initially", () => {
			const { queryByRole } = render(() => (
				<Image.Root data-testid={ROOT_TEST_ID}>
					<Image.Fallback>{FALLBACK_TEXT}</Image.Fallback>
					<Image.Img src="/test.jpg" alt={IMAGE_ALT_TEXT} />
				</Image.Root>
			));

			const image = queryByRole("img");
			expect(image).not.toBeInTheDocument();
		});

		it("should render the image after it has loaded", async () => {
			const { findByRole } = render(() => (
				<Image.Root data-testid={ROOT_TEST_ID}>
					<Image.Fallback>{FALLBACK_TEXT}</Image.Fallback>
					<Image.Img src="/test.jpg" alt={IMAGE_ALT_TEXT} />
				</Image.Root>
			));

			const image = await findByRole("img");
			expect(image).toBeInTheDocument();
		});

		it("should have alt text on the image", async () => {
			const { findByAltText } = render(() => (
				<Image.Root data-testid={ROOT_TEST_ID}>
					<Image.Fallback>{FALLBACK_TEXT}</Image.Fallback>
					<Image.Img src="/test.jpg" alt={IMAGE_ALT_TEXT} />
				</Image.Root>
			));

			const image = await findByAltText(IMAGE_ALT_TEXT);
			expect(image).toBeInTheDocument();
		});
	});

	describe("with fallback and delayed render", () => {
		it("should not render a fallback immediately", () => {
			const { queryByText } = render(() => (
				<Image.Root data-testid={ROOT_TEST_ID} fallbackDelay={DELAY}>
					<Image.Fallback>{FALLBACK_TEXT}</Image.Fallback>
				</Image.Root>
			));

			const fallback = queryByText(FALLBACK_TEXT);
			expect(fallback).not.toBeInTheDocument();
		});

		it("should render a fallback after the delay", async () => {
			const { queryByText, findByText } = render(() => (
				<Image.Root data-testid={ROOT_TEST_ID} fallbackDelay={DELAY}>
					<Image.Fallback>{FALLBACK_TEXT}</Image.Fallback>
				</Image.Root>
			));

			let fallback = queryByText(FALLBACK_TEXT);
			expect(fallback).not.toBeInTheDocument();

			fallback = await findByText(FALLBACK_TEXT);
			expect(fallback).toBeInTheDocument();
		});
	});
});

describe("Image unmount", () => {
	const originalGlobalImage = window.Image;

	beforeAll(() => {
		(window.Image as any) = class MockImage {
			onload: () => void = () => {};

			set src(_value: string) {
				queueMicrotask(() => this.onload());
			}
		};
	});

	afterAll(() => {
		window.Image = originalGlobalImage;
	});

	it("should render the fallback when the loaded image is removed", async () => {
		const [src, setSrc] = createSignal<string | undefined>("/test.jpg");
		const onLoadingStatusChange = vi.fn();

		const { queryByRole, queryByText } = render(() => (
			<Image.Root onLoadingStatusChange={onLoadingStatusChange}>
				<Show when={src()}>
					<Image.Img src={src()} alt={IMAGE_ALT_TEXT} />
				</Show>
				<Image.Fallback>{FALLBACK_TEXT}</Image.Fallback>
			</Image.Root>
		));

		const load = async () => {
			flush();
			await Promise.resolve();
			flush();
		};

		await load();
		expect(queryByRole("img")).toBeInTheDocument();
		expect(queryByText(FALLBACK_TEXT)).not.toBeInTheDocument();

		setSrc(undefined);
		flush();
		expect(queryByRole("img")).not.toBeInTheDocument();
		expect(queryByText(FALLBACK_TEXT)).toBeInTheDocument();

		setSrc("/other.jpg");
		await load();
		expect(queryByRole("img")).toHaveAttribute("src", "/other.jpg");
		expect(queryByText(FALLBACK_TEXT)).not.toBeInTheDocument();
		expect(onLoadingStatusChange.mock.calls.flat()).toEqual([
			"loading",
			"loaded",
			"loading",
			"loaded",
		]);
	});
});

describe("Image strict reads", () => {
	const originalGlobalImage = window.Image;

	beforeAll(() => {
		(window.Image as any) = class MockImage {
			onload: () => void = () => {};
			crossOrigin: string | null = null;
			referrerPolicy = "";

			set src(_value: string) {
				queueMicrotask(() => this.onload());
			}
		};
	});

	afterAll(() => {
		window.Image = originalGlobalImage;
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<Image.Root onLoadingStatusChange={() => {}} {...extra}>
					<Image.Fallback {...extra}>{FALLBACK_TEXT}</Image.Fallback>
					<Image.Img src="/test.jpg" alt={IMAGE_ALT_TEXT} {...extra} />
				</Image.Root>
			));
			flush();

			// Root and Fallback while loading.
			expect(container.querySelectorAll("[data-extra]")).toHaveLength(2);
			expect(container.querySelector("img")).toBeNull();

			await new Promise((resolve) => setTimeout(resolve, 0));
			flush();

			// Root and Img once loaded.
			expect(container.querySelectorAll("[data-extra]")).toHaveLength(2);
			expect(container.querySelector("img")).toHaveAttribute("data-extra");

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
