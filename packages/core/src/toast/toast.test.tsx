import {
	createPointerEvent,
	installAnimationsMock,
	installPointerEvent,
} from "@kobalte/tests";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { Portal } from "@solidjs/web";
import { flush } from "solid-js";
import { vi } from "vitest";
import { I18nProvider } from "../i18n/i18n-provider.tsx";
import * as Toast from ".";
import { toaster } from "./toaster.ts";
import type { ShowToastOptions } from "./types.ts";

describe("Toast", () => {
	installPointerEvent();

	beforeEach(() => {
		vi.useFakeTimers();
		toaster.clear();
	});

	afterEach(() => {
		vi.clearAllMocks();
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	const showToast = (
		rootProps: Partial<Toast.ToastRootProps> = {},
		options?: ShowToastOptions,
	) => {
		return toaster.show(
			(props) => (
				<Toast.Root {...rootProps} toastId={props.toastId}>
					<Toast.Title data-testid="title">Title</Toast.Title>
					<Toast.Description data-testid="description">
						Description
					</Toast.Description>
					<Toast.CloseButton data-testid="close-button" />
					<button
						type="button"
						data-testid="manual-dismiss"
						onClick={() => toaster.dismiss(props.toastId)}
					/>
				</Toast.Root>
			),
			options,
		);
	};

	it("does not log STRICT_READ_UNTRACKED for function-spread props", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const {
				baseElement: container,
				getByRole,
				getByTestId,
			} = render(() => (
				<>
					<button
						type="button"
						data-testid="trigger"
						onClick={() =>
							toaster.show((props) => (
								<Toast.Root toastId={props.toastId} {...extra}>
									<Toast.Title {...extra}>Title</Toast.Title>
									<Toast.Description {...extra}>Description</Toast.Description>
									<Toast.ProgressTrack {...extra}>
										<Toast.ProgressFill {...extra} />
									</Toast.ProgressTrack>
									<Toast.CloseButton {...extra} />
								</Toast.Root>
							))
						}
					>
						Show
					</button>
					<Toast.Region {...extra}>
						<Toast.List data-testid="list" {...extra} />
					</Toast.Region>
				</>
			));

			fireEvent.click(getByTestId("trigger"));
			await Promise.resolve();
			flush();

			expect(getByRole("status")).toBeInTheDocument();
			expect(container.querySelectorAll("[data-extra]")).toHaveLength(8);

			// Pause and resume the timers so the effect-driven timer helpers run.
			fireEvent.focusIn(getByTestId("list"));
			await Promise.resolve();
			flush();
			fireEvent.focusOut(getByTestId("list"));
			await Promise.resolve();
			flush();

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	it("renders divs with live status semantics by default", async () => {
		const { getByRole, getByTestId, queryByRole } = render(() => (
			<>
				<button type="button" data-testid="trigger" onClick={() => showToast()}>
					Show
				</button>
				<Toast.Region>
					<Toast.List data-testid="list" />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		const list = getByTestId("list");
		const toast = getByRole("status");

		expect(list.tagName).toBe("DIV");
		expect(queryByRole("list")).toBeNull();
		expect(list).toContainElement(toast);
		expect(toast.tagName).toBe("DIV");
		expect(toast).toHaveAttribute("aria-live", "assertive");
		expect(toast).toHaveAttribute("aria-atomic", "true");
		expect(toast).toHaveAttribute("aria-labelledby", getByTestId("title").id);
		expect(toast).toHaveAttribute(
			"aria-describedby",
			getByTestId("description").id,
		);
	});

	it("supports overriding the list and toast elements with as", async () => {
		const { getByRole, getByTestId } = render(() => (
			<Toast.Region>
				<Toast.List as="section" data-testid="list" />
			</Toast.Region>
		));

		toaster.show((props) => (
			<Toast.Root as="span" toastId={props.toastId}>
				Message
			</Toast.Root>
		));
		await Promise.resolve();

		expect(getByTestId("list").tagName).toBe("SECTION");
		expect(getByRole("status").tagName).toBe("SPAN");
	});

	it("should have 'aria-live' set to 'assertive' when priority is 'high'", async () => {
		const { getByRole, getByTestId } = render(() => (
			<>
				<button
					type="button"
					data-testid="trigger"
					onClick={() => showToast({ priority: "high" })}
				>
					Show
				</button>
				<Toast.Region>
					<Toast.List />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		const toast = getByRole("status");

		expect(toast).toHaveAttribute("aria-live", "assertive");
	});

	it("should have 'aria-live' set to 'polite' when priority is 'low'", async () => {
		const { getByRole, getByTestId } = render(() => (
			<>
				<button
					type="button"
					data-testid="trigger"
					onClick={() => showToast({ priority: "low" })}
				>
					Show
				</button>
				<Toast.Region>
					<Toast.List />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		const toast = getByRole("status");

		expect(toast).toHaveAttribute("aria-live", "polite");
	});

	it("should have 'aria-atomic' set to 'true'", async () => {
		const { getByRole, getByTestId } = render(() => (
			<>
				<button type="button" data-testid="trigger" onClick={() => showToast()}>
					Show
				</button>
				<Toast.Region>
					<Toast.List />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		const toast = getByRole("status");

		expect(toast).toHaveAttribute("aria-atomic", "true");
	});

	it("should be labelled by its toast title", async () => {
		const { getByRole, getByTestId } = render(() => (
			<>
				<button type="button" data-testid="trigger" onClick={() => showToast()}>
					Show
				</button>
				<Toast.Region>
					<Toast.List />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		const toast = getByRole("status");

		const title = getByTestId("title");

		expect(toast).toHaveAttribute("aria-labelledby", title.id);
	});

	it("should be described by its toast description", async () => {
		const { getByRole, getByTestId } = render(() => (
			<>
				<button type="button" data-testid="trigger" onClick={() => showToast()}>
					Show
				</button>
				<Toast.Region>
					<Toast.List />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		const toast = getByRole("status");

		const description = getByTestId("description");

		expect(toast).toHaveAttribute("aria-describedby", description.id);
	});

	it("should close after duration", async () => {
		const duration = 1000;

		const { getByRole, getByTestId } = render(() => (
			<>
				<button type="button" data-testid="trigger" onClick={() => showToast()}>
					Show
				</button>
				<Toast.Region duration={duration}>
					<Toast.List />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		const toast = getByRole("status");

		expect(toast).toBeInTheDocument();

		vi.advanceTimersByTime(duration);

		//		expect(toast).not.toBeInTheDocument(); // TODO: fix solid-presence vitest
	});

	it("supports overriding toast region duration", async () => {
		const durationOverride = 1000;

		const { getByRole, getByTestId } = render(() => (
			<>
				<button
					type="button"
					data-testid="trigger"
					onClick={() => showToast({ duration: durationOverride })}
				>
					Show
				</button>
				<Toast.Region duration={3000}>
					<Toast.List />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		const toast = getByRole("status");

		expect(toast).toBeInTheDocument();

		vi.advanceTimersByTime(durationOverride);

		//		expect(toast).not.toBeInTheDocument(); // TODO: fix solid-presence vitest
	});

	it("should not close after duration if persistent", async () => {
		const duration = 1000;

		const { getByRole, getByTestId } = render(() => (
			<>
				<button
					type="button"
					data-testid="trigger"
					onClick={() => showToast({ persistent: true })}
				>
					Show
				</button>
				<Toast.Region duration={duration}>
					<Toast.List />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		const toast = getByRole("status");

		expect(toast).toBeInTheDocument();

		vi.advanceTimersByTime(duration);

		expect(toast).toBeInTheDocument();
	});

	it("should close when clicking the toast close button", async () => {
		const { getByRole, getByTestId } = render(() => (
			<>
				<button type="button" data-testid="trigger" onClick={() => showToast()}>
					Show
				</button>
				<Toast.Region>
					<Toast.List />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		const toast = getByRole("status");

		expect(toast).toBeInTheDocument();

		fireEvent.click(getByTestId("close-button"));

		//		expect(toast).not.toBeInTheDocument(); // TODO: fix solid-presence vitest
	});

	it("should close when using toaster dismiss method", async () => {
		const { getByRole, getByTestId } = render(() => (
			<>
				<button type="button" data-testid="trigger" onClick={() => showToast()}>
					Show
				</button>
				<Toast.Region>
					<Toast.List />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		const toast = getByRole("status");

		expect(toast).toBeInTheDocument();

		fireEvent.click(getByTestId("manual-dismiss"));

		//		expect(toast).not.toBeInTheDocument(); // TODO: fix solid-presence vitest
	});

	it("can be updated with the toaster", async () => {
		let toastId = -1;

		const { getByRole, getByTestId } = render(() => (
			<>
				<button
					type="button"
					data-testid="trigger"
					onClick={() => {
						toastId = toaster.show((props) => (
							<Toast.Root {...props}>Initial</Toast.Root>
						));
					}}
				>
					Show
				</button>
				<button
					type="button"
					data-testid="update-trigger"
					onClick={() => {
						toaster.update(toastId, (props) => (
							<Toast.Root {...props}>Updated</Toast.Root>
						));
					}}
				>
					Update
				</button>
				<Toast.Region>
					<Toast.List />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		expect(getByRole("status")).toHaveTextContent("Initial");

		fireEvent.click(getByTestId("update-trigger"));
		await Promise.resolve();

		expect(getByRole("status")).toHaveTextContent("Updated");
	});

	it.skipIf(process.env.GITHUB_ACTIONS)(
		"supports promise resolve",
		async () => {
			const timeout = 1000;

			const promise = () =>
				new Promise<string>((resolve) =>
					setTimeout(() => resolve("data"), timeout),
				);

			const { getByRole, getByTestId } = render(() => (
				<>
					<button
						type="button"
						data-testid="trigger"
						onClick={() =>
							toaster.promise(promise, (props) => (
								<Toast.Root toastId={props.toastId}>
									{props.state} - {props.data}
								</Toast.Root>
							))
						}
					>
						Show
					</button>
					<Toast.Region>
						<Toast.List />
					</Toast.Region>
				</>
			));

			fireEvent.click(getByTestId("trigger"));
			await Promise.resolve();

			expect(getByRole("status")).toHaveTextContent("pending");

			vi.advanceTimersByTime(timeout);
			await Promise.resolve(); // let .then() callback run
			await Promise.resolve(); // let toastStore.update flush

			expect(getByRole("status")).toHaveTextContent("fulfilled - data");
		},
	);

	it("supports promise reject", async () => {
		const timeout = 1000;

		const promise = () =>
			new Promise<string>((_, reject) =>
				setTimeout(() => reject(new Error("error")), timeout),
			);

		const { getByRole, getByTestId } = render(() => (
			<>
				<button
					type="button"
					data-testid="trigger"
					onClick={() =>
						toaster.promise<string, Error>(promise, (props) => (
							<Toast.Root toastId={props.toastId}>
								{props.state} - {props.error?.message}
							</Toast.Root>
						))
					}
				>
					Show
				</button>
				<Toast.Region>
					<Toast.List />
				</Toast.Region>
			</>
		));

		fireEvent.click(getByTestId("trigger"));
		await Promise.resolve();

		expect(getByRole("status")).toHaveTextContent("pending");

		vi.advanceTimersByTime(timeout);
		// Unlike the resolve case, rejection goes through an extra microtask
		// hop (the internal `.then().catch()` chain adds one more `then`
		// than a plain `.then()`), so flush a few more times to let the
		// `.catch()` callback run and `toastStore.update` flush.
		await Promise.resolve();
		await Promise.resolve();
		await Promise.resolve();

		expect(getByRole("status")).toHaveTextContent("rejected - error");
	});

	describe("Toast.Region", () => {
		it("renders correctly", async () => {
			const { getByRole } = render(() => (
				<Toast.Region>
					<Toast.List />
				</Toast.Region>
			));

			const region = getByRole("region");

			expect(region).toBeInTheDocument();
		});

		it("has default 'aria-label' with hot keys", async () => {
			const { getByRole } = render(() => (
				<I18nProvider locale="en">
					<Toast.Region>
						<Toast.List />
					</Toast.Region>
				</I18nProvider>
			));

			const region = getByRole("region");

			expect(region).toHaveAttribute("aria-label", "Notifications (alt+T)");
		});

		it("supports custom 'aria-label' with hot keys placeholder replacement", async () => {
			const { getByRole } = render(() => (
				<I18nProvider locale="en">
					<Toast.Region aria-label="Toasts - {hotkey}">
						<Toast.List />
					</Toast.Region>
				</I18nProvider>
			));

			const region = getByRole("region");

			expect(region).toHaveAttribute("aria-label", "Toasts - alt+T");
		});

		it("has 'pointer-events' set to 'none' when no toast", async () => {
			const { getByRole } = render(() => (
				<Toast.Region>
					<Toast.List />
				</Toast.Region>
			));

			const region = getByRole("region");

			expect(region).toHaveStyle({ "pointer-events": "none" });
		});

		it("should not show move toasts than the limit as the same time", async () => {
			const limit = 3;
			const aboveLimit = limit + 1;

			const { getAllByRole, getByTestId } = render(() => (
				<>
					<button
						type="button"
						data-testid="trigger"
						onClick={() => {
							for (let i = 0; i < aboveLimit; i++) showToast();
						}}
					>
						Show more than limit
					</button>
					<Toast.Region limit={limit}>
						<Toast.List />
					</Toast.Region>
				</>
			));

			fireEvent.click(getByTestId("trigger"));
			await Promise.resolve();

			const toasts = getAllByRole("status");

			expect(toasts.length).toBe(limit);
		});

		it("should not use dismissed toasts for list", async () => {
			const limit = 1;

			let closeId: number;

			const { getByTestId } = render(() => (
				<>
					<button
						type="button"
						data-testid="dismiss-toast"
						onClick={() => {
							toaster.dismiss(closeId);
						}}
					>
						Close a toast
					</button>
					<button
						type="button"
						data-testid="trigger"
						onClick={() => {
							closeId = showToast();
						}}
					>
						Show Toast
					</button>
					<Toast.Region limit={limit}>
						<Toast.List data-testid="custom-region" />
					</Toast.Region>
				</>
			));

			fireEvent.click(getByTestId("trigger"));
			await Promise.resolve();

			fireEvent.click(getByTestId("dismiss-toast"));
			await Promise.resolve();
			await Promise.resolve();

			let toasts =
				getByTestId("custom-region").querySelectorAll('[role="status"]');
			expect(toasts.length).toBe(0);

			fireEvent.click(getByTestId("trigger"));
			await Promise.resolve();

			toasts = getByTestId("custom-region").querySelectorAll('[role="status"]');

			expect(toasts.length).toBe(1);
		});

		it("should render multiple regions simultaneously", async () => {
			const { getByTestId } = render(() => (
				<>
					<button
						type="button"
						data-testid="trigger"
						onClick={() => {
							showToast(
								{},
								{
									region: "custom-id",
								},
							);
							showToast();
							showToast();
							showToast();
							showToast(
								{},
								{
									region: "custom-id",
								},
							);
						}}
					>
						Show more than limit
					</button>
					<Toast.Region>
						<Toast.List data-testid="default-region" />
					</Toast.Region>
					<Toast.Region regionId="custom-id">
						<Toast.List data-testid="custom-region" />
					</Toast.Region>
				</>
			));

			fireEvent.click(getByTestId("trigger"));
			await Promise.resolve();

			const defaultRegionToasts =
				getByTestId("default-region").querySelectorAll('[role="status"]');
			const customRegionToasts =
				getByTestId("custom-region").querySelectorAll('[role="status"]');

			expect(defaultRegionToasts.length).toBe(3);
			expect(customRegionToasts.length).toBe(2);
		});

		it("should keep an updated toast in its region", async () => {
			const { getByTestId } = render(() => (
				<>
					<Toast.Region>
						<Toast.List data-testid="default-region" />
					</Toast.Region>
					<Toast.Region regionId="custom-id">
						<Toast.List data-testid="custom-region" />
					</Toast.Region>
				</>
			));

			const id = showToast({}, { region: "custom-id" });
			flush();
			expect(getByTestId("custom-region")).toHaveTextContent("Title");

			toaster.update(id, (props) => (
				<Toast.Root toastId={props.toastId}>Updated</Toast.Root>
			));
			flush();

			expect(getByTestId("custom-region")).toHaveTextContent(/^Updated$/);
			expect(getByTestId("default-region")).toBeEmptyDOMElement();
		});

		it("should keep a promise toast in its region when the promise settles", async () => {
			const { getByTestId } = render(() => (
				<Toast.Region regionId="custom-id">
					<Toast.List data-testid="custom-region" />
				</Toast.Region>
			));
			const region = getByTestId("custom-region");
			let resolve!: (value: string) => void;

			toaster.promise(
				new Promise<string>((r) => {
					resolve = r;
				}),
				(props) => (
					<Toast.Root toastId={props.toastId}>
						{props.state} {props.data}
					</Toast.Root>
				),
				{ region: "custom-id" },
			);
			flush();
			expect(region).toHaveTextContent("pending");

			resolve("data");
			await vi.advanceTimersByTimeAsync(0);
			flush();

			expect(region).toHaveTextContent("fulfilled data");
		});

		it("should not show a dismissed toast again when it is updated", async () => {
			const { queryByRole } = render(() => (
				<Toast.Region>
					<Toast.List />
				</Toast.Region>
			));

			const id = showToast();
			flush();
			expect(queryByRole("status")).toBeInTheDocument();

			toaster.dismiss(id);
			flush();
			toaster.update(id, (props) => (
				<Toast.Root toastId={props.toastId}>Updated</Toast.Root>
			));
			flush();

			expect(queryByRole("status")).not.toBeInTheDocument();
		});
	});

	describe("Toast.List", () => {
		it.skipIf(process.env.GITHUB_ACTIONS)(
			"pauses timers on pointer move and resume on pointer leave when 'pauseOnInteraction'",
			async () => {
				const duration = 1000;

				const { getByRole, getByTestId } = render(() => (
					<>
						<button
							type="button"
							data-testid="trigger"
							onClick={() => showToast()}
						>
							Show
						</button>
						<Toast.Region duration={duration} pauseOnInteraction>
							<Toast.List data-testid="list" />
						</Toast.Region>
					</>
				));

				fireEvent.click(getByTestId("trigger"));
				await Promise.resolve();

				const toast = getByRole("status");

				expect(toast).toBeInTheDocument();

				const list = getByTestId("list");

				fireEvent(
					list,
					createPointerEvent("pointermove", {
						pointerId: 1,
						pointerType: "mouse",
					}),
				);
				await Promise.resolve();

				vi.advanceTimersByTime(duration);

				expect(toast).toBeInTheDocument();

				fireEvent(
					list,
					createPointerEvent("pointerleave", {
						pointerId: 1,
						pointerType: "mouse",
					}),
				);
				await Promise.resolve();

				vi.advanceTimersByTime(duration);

				//				expect(toast).not.toBeInTheDocument(); // TODO: fix solid-presence vitest
			},
		);

		it.skipIf(process.env.GITHUB_ACTIONS)(
			"pauses timers on focus in and resume on focus out when 'pauseOnInteraction'",
			async () => {
				const duration = 1000;

				const { getByRole, getByTestId } = render(() => (
					<>
						<button
							type="button"
							data-testid="trigger"
							onClick={() => showToast()}
						>
							Show
						</button>
						<Toast.Region duration={duration} pauseOnInteraction>
							<Toast.List data-testid="list" />
						</Toast.Region>
					</>
				));

				fireEvent.click(getByTestId("trigger"));
				await Promise.resolve();

				const toast = getByRole("status");

				expect(toast).toBeInTheDocument();

				const list = getByTestId("list");

				fireEvent.focusIn(list);
				await Promise.resolve();

				vi.advanceTimersByTime(duration);

				expect(toast).toBeInTheDocument();

				fireEvent.focusOut(list);
				await Promise.resolve();

				vi.advanceTimersByTime(duration);

				//				expect(toast).not.toBeInTheDocument(); // TODO: fix solid-presence vitest
			},
		);

		it("resumes timers when the hovered toast is dismissed", async () => {
			const duration = 1000;

			const { getByRole, getByTestId } = render(() => (
				<>
					<button
						type="button"
						data-testid="trigger"
						onClick={() => showToast()}
					>
						Show
					</button>
					<Toast.Region duration={duration} pauseOnInteraction>
						<Toast.List data-testid="list" />
					</Toast.Region>
				</>
			));

			fireEvent.click(getByTestId("trigger"));
			await Promise.resolve();

			fireEvent(
				getByTestId("list"),
				createPointerEvent("pointermove", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			// The toast is removed from under the pointer, so no pointerleave fires.
			fireEvent.click(getByTestId("manual-dismiss"));
			await Promise.resolve();

			fireEvent.click(getByTestId("trigger"));
			await Promise.resolve();

			const toast = getByRole("status");

			vi.advanceTimersByTime(duration);
			flush();

			expect(toast).toHaveAttribute("data-closed");
		});

		it("resumes timers when the focused toast is dismissed", async () => {
			const duration = 1000;

			const { getByRole, getByTestId } = render(() => (
				<>
					<button
						type="button"
						data-testid="trigger"
						onClick={() => showToast()}
					>
						Show
					</button>
					<Toast.Region duration={duration} pauseOnInteraction>
						<Toast.List />
					</Toast.Region>
				</>
			));

			fireEvent.click(getByTestId("trigger"));
			await Promise.resolve();

			getByTestId("manual-dismiss").focus();
			await Promise.resolve();

			// The focused toast is removed, so no focusout reaches the list.
			fireEvent.click(getByTestId("manual-dismiss"));
			await Promise.resolve();

			fireEvent.click(getByTestId("trigger"));
			await Promise.resolve();

			const toast = getByRole("status");

			vi.advanceTimersByTime(duration);
			flush();

			expect(toast).toHaveAttribute("data-closed");
		});

		it.each([{ interaction: "hovered" }, { interaction: "focused" }])(
			"resumes timers when the $interaction toast is dismissed while others stay open",
			async ({ interaction }) => {
				const duration = 1000;

				const { getAllByRole, getAllByTestId, getByTestId } = render(() => (
					<>
						<button
							type="button"
							data-testid="trigger"
							onClick={() => showToast()}
						>
							Show
						</button>
						<Toast.Region duration={duration} pauseOnInteraction>
							<Toast.List data-testid="list" />
						</Toast.Region>
					</>
				));

				fireEvent.click(getByTestId("trigger"));
				fireEvent.click(getByTestId("trigger"));
				await Promise.resolve();

				if (interaction === "hovered") {
					fireEvent(
						getByTestId("list"),
						createPointerEvent("pointermove", {
							pointerId: 1,
							pointerType: "mouse",
						}),
					);
				} else {
					getAllByTestId("manual-dismiss")[0].focus();
				}
				await Promise.resolve();

				// The first toast is removed, the second one stays open.
				fireEvent.click(getAllByTestId("manual-dismiss")[0]);
				await Promise.resolve();

				fireEvent.click(getByTestId("trigger"));
				await Promise.resolve();

				const toasts = getAllByRole("status");

				expect(toasts).toHaveLength(2);

				vi.advanceTimersByTime(duration);
				flush();

				for (const toast of toasts) {
					expect(toast).toHaveAttribute("data-closed");
				}
			},
		);

		it("resumes timers when a queued toast replaces the dismissed one", async () => {
			const duration = 1000;

			const { getByRole, getByTestId } = render(() => (
				<>
					<button
						type="button"
						data-testid="trigger"
						onClick={() => showToast()}
					>
						Show
					</button>
					<Toast.Region duration={duration} limit={1} pauseOnInteraction>
						<Toast.List />
					</Toast.Region>
				</>
			));

			// The second toast is queued until the first one is dismissed.
			fireEvent.click(getByTestId("trigger"));
			fireEvent.click(getByTestId("trigger"));
			await Promise.resolve();

			const firstToast = getByRole("status");

			getByTestId("manual-dismiss").focus();
			await Promise.resolve();

			fireEvent.click(getByTestId("manual-dismiss"));
			await Promise.resolve();

			const queuedToast = getByRole("status");

			expect(queuedToast).not.toBe(firstToast);

			vi.advanceTimersByTime(duration);
			flush();

			expect(queuedToast).toHaveAttribute("data-closed");
		});

		it("keeps timers paused when a toast is dismissed while another one has focus", async () => {
			const duration = 1000;

			const { getAllByRole, getAllByTestId, getByTestId } = render(() => (
				<>
					<button
						type="button"
						data-testid="trigger"
						onClick={() => showToast()}
					>
						Show
					</button>
					<Toast.Region duration={duration} pauseOnInteraction>
						<Toast.List />
					</Toast.Region>
				</>
			));

			fireEvent.click(getByTestId("trigger"));
			fireEvent.click(getByTestId("trigger"));
			await Promise.resolve();

			getAllByTestId("manual-dismiss")[1].focus();
			await Promise.resolve();

			// Focus stays inside the second toast while the first one is removed.
			fireEvent.click(getAllByTestId("manual-dismiss")[0]);
			await Promise.resolve();

			const toasts = getAllByRole("status");

			expect(toasts).toHaveLength(1);

			vi.advanceTimersByTime(duration);
			flush();

			expect(toasts[0]).not.toHaveAttribute("data-closed");
		});

		it.each([{ pauseOnInteraction: true }, { pauseOnInteraction: false }])(
			"keeps timers paused when a toast is dismissed while the window is blurred (pauseOnInteraction: $pauseOnInteraction)",
			async ({ pauseOnInteraction }) => {
				const duration = 1000;

				const { getAllByRole } = render(() => (
					<Toast.Region
						duration={duration}
						pauseOnInteraction={pauseOnInteraction}
						pauseOnPageIdle
					>
						<Toast.List />
					</Toast.Region>
				));

				const firstId = showToast();
				showToast();
				await Promise.resolve();

				fireEvent.blur(window);
				await Promise.resolve();

				toaster.dismiss(firstId);
				await Promise.resolve();

				const toasts = getAllByRole("status");

				expect(toasts).toHaveLength(1);

				vi.advanceTimersByTime(duration);
				flush();

				expect(toasts[0]).not.toHaveAttribute("data-closed");

				fireEvent.focus(window);
				await Promise.resolve();

				vi.advanceTimersByTime(duration);
				flush();

				expect(toasts[0]).toHaveAttribute("data-closed");
			},
		);

		it("resumes timers when the last toast is dismissed while the window is blurred", async () => {
			const duration = 1000;

			const { getByRole, queryByRole } = render(() => (
				<Toast.Region duration={duration} pauseOnInteraction pauseOnPageIdle>
					<Toast.List />
				</Toast.Region>
			));

			const id = showToast();
			await Promise.resolve();

			fireEvent.blur(window);
			await Promise.resolve();

			toaster.dismiss(id);
			await Promise.resolve();

			expect(queryByRole("status")).toBeNull();

			fireEvent.focus(window);
			await Promise.resolve();

			showToast();
			await Promise.resolve();

			const toast = getByRole("status");

			vi.advanceTimersByTime(duration);
			flush();

			expect(toast).toHaveAttribute("data-closed");
		});

		it.each([
			{ pointerType: "touch", closes: true },
			{ pointerType: "mouse", closes: false },
		])(
			"handles a sticky :hover after a $pointerType press without pointer movement",
			async ({ pointerType, closes }) => {
				const duration = 1000;

				const { getAllByRole, getAllByTestId, getByTestId } = render(() => (
					<Toast.Region duration={duration} pauseOnInteraction>
						<Toast.List data-testid="list" />
					</Toast.Region>
				));

				showToast();
				showToast();
				await Promise.resolve();

				const list = getByTestId("list");

				// jsdom never matches `:hover`.
				const matches = list.matches.bind(list);
				vi.spyOn(list, "matches").mockImplementation(
					(selector) => selector === ":hover" || matches(selector),
				);

				// An earlier mouse move must not make the tap count as a mouse.
				fireEvent(
					list,
					createPointerEvent("pointermove", {
						pointerId: 1,
						pointerType: "mouse",
					}),
				);
				await Promise.resolve();

				const dismissButton = getAllByTestId("manual-dismiss")[0];

				fireEvent(
					dismissButton,
					createPointerEvent("pointerdown", { pointerId: 2, pointerType }),
				);
				dismissButton.focus();
				await Promise.resolve();

				fireEvent.click(dismissButton);
				await Promise.resolve();

				const toasts = getAllByRole("status");

				expect(toasts).toHaveLength(1);

				vi.advanceTimersByTime(duration);
				flush();

				expect(toasts[0].hasAttribute("data-closed")).toBe(closes);
			},
		);

		it("resumes timers when the last toast is dismissed by mouse even if :hover stays set", async () => {
			const duration = 1000;

			const { getByRole, getByTestId } = render(() => (
				<Toast.Region duration={duration} pauseOnInteraction>
					<Toast.List data-testid="list" />
				</Toast.Region>
			));

			showToast();
			await Promise.resolve();

			const list = getByTestId("list");
			const matches = list.matches.bind(list);
			vi.spyOn(list, "matches").mockImplementation(
				(selector) => selector === ":hover" || matches(selector),
			);

			fireEvent(
				list,
				createPointerEvent("pointermove", {
					pointerId: 1,
					pointerType: "mouse",
					clientX: 50,
					clientY: 50,
				}),
			);
			await Promise.resolve();

			fireEvent.click(getByTestId("close-button"));
			await Promise.resolve();
			await Promise.resolve();

			showToast();
			await Promise.resolve();

			const toast = getByRole("status");

			vi.advanceTimersByTime(duration);
			flush();

			expect(toast).toHaveAttribute("data-closed");
		});

		it.each([
			{ clientY: 120, closes: true },
			{ clientY: 40, closes: false },
		])(
			"checks shrunk list bounds on mouse dismiss when :hover is stale (clientY: $clientY)",
			async ({ clientY, closes }) => {
				const duration = 1000;

				const { getAllByRole, getAllByTestId, getByTestId } = render(() => (
					<Toast.Region duration={duration} pauseOnInteraction>
						<Toast.List data-testid="list" />
					</Toast.Region>
				));

				showToast();
				showToast();
				await Promise.resolve();

				const list = getByTestId("list");
				const matches = list.matches.bind(list);
				vi.spyOn(list, "matches").mockImplementation(
					(selector) => selector === ":hover" || matches(selector),
				);
				vi.spyOn(list, "getBoundingClientRect").mockReturnValue({
					x: 0,
					y: 0,
					left: 0,
					top: 0,
					right: 200,
					bottom: 80,
					width: 200,
					height: 80,
					toJSON: () => ({}),
				});

				const closeButton = getAllByTestId("close-button")[1];

				fireEvent(
					closeButton,
					createPointerEvent("pointermove", {
						pointerId: 1,
						pointerType: "mouse",
						clientX: 100,
						clientY,
					}),
				);
				fireEvent(
					closeButton,
					createPointerEvent("pointerdown", {
						pointerId: 1,
						pointerType: "mouse",
						clientX: 100,
						clientY,
					}),
				);
				await Promise.resolve();

				fireEvent.click(closeButton);
				await Promise.resolve();
				await Promise.resolve();

				const toasts = getAllByRole("status");
				expect(toasts).toHaveLength(1);

				vi.advanceTimersByTime(duration);
				flush();

				expect(toasts[0].hasAttribute("data-closed")).toBe(closes);
			},
		);

		it("keeps timers paused on pointerleave while the window is blurred", async () => {
			const duration = 1000;

			const { getByRole, getByTestId } = render(() => (
				<Toast.Region duration={duration} pauseOnInteraction pauseOnPageIdle>
					<Toast.List data-testid="list" />
				</Toast.Region>
			));

			showToast();
			await Promise.resolve();

			const list = getByTestId("list");

			fireEvent(
				list,
				createPointerEvent("pointermove", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			fireEvent.blur(window);
			await Promise.resolve();

			fireEvent(
				list,
				createPointerEvent("pointerleave", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const toast = getByRole("status");

			vi.advanceTimersByTime(duration);
			flush();

			expect(toast).not.toHaveAttribute("data-closed");

			fireEvent.focus(window);
			await Promise.resolve();

			vi.advanceTimersByTime(duration);
			flush();

			expect(toast).toHaveAttribute("data-closed");
		});

		it("focuses the list when pressing the hotkey", async () => {
			render(() => (
				<Portal>
					<Toast.Region>
						<Toast.List data-testid="list" />
					</Toast.Region>
				</Portal>
			));

			await Promise.resolve();

			const list = screen.getByTestId("list");

			expect(list).not.toHaveFocus();

			fireEvent.keyDown(document, { altKey: true, code: "KeyT" });

			expect(list).toHaveFocus();
		});

		it("focuses the list when pressing a custom hotkey", async () => {
			render(() => (
				<Portal>
					<Toast.Region hotkey={["ctrlKey", "KeyN"]}>
						<Toast.List data-testid="list" />
					</Toast.Region>
				</Portal>
			));

			await Promise.resolve();

			const list = screen.getByTestId("list");

			fireEvent.keyDown(document, { altKey: true, code: "KeyT" });

			expect(list).not.toHaveFocus();

			fireEvent.keyDown(document, { ctrlKey: true, code: "KeyN" });

			expect(list).toHaveFocus();
		});
	});

	describe("Timer and progress fill cleanup", () => {
		it("does not double-start close timers on mount and clears them on unmount", async () => {
			const onResume = vi.fn();

			const { unmount } = render(() => (
				<Toast.Region duration={5000}>
					<Toast.List />
				</Toast.Region>
			));

			toaster.show((props) => (
				<Toast.Root toastId={props.toastId} onResume={onResume}>
					<Toast.Title>Hello</Toast.Title>
				</Toast.Root>
			));
			await Promise.resolve();
			flush();

			expect(onResume).not.toHaveBeenCalled();
			expect(vi.getTimerCount()).toBe(1);

			unmount();
			expect(vi.getTimerCount()).toBe(0);
		});

		it("throttles Toast.ProgressFill interval instead of 0ms busy loop and clears on unmount", async () => {
			const { getByTestId, unmount } = render(() => (
				<Toast.Region duration={5000}>
					<Toast.List />
				</Toast.Region>
			));

			toaster.show((props) => (
				<Toast.Root toastId={props.toastId}>
					<Toast.ProgressTrack>
						<Toast.ProgressFill data-testid="fill" />
					</Toast.ProgressTrack>
				</Toast.Root>
			));
			await Promise.resolve();
			flush();

			const fill = getByTestId("fill");
			expect(
				fill.style.getPropertyValue("--kb-toast-progress-fill-width"),
			).toBe("100%");
			// 1 close timeout + 1 progress interval
			expect(vi.getTimerCount()).toBe(2);

			// Interval is Math.max(16, Math.floor(5000 / 100)) = 50ms, not a 0ms busy loop.
			vi.advanceTimersByTime(49);
			flush();
			expect(
				fill.style.getPropertyValue("--kb-toast-progress-fill-width"),
			).toBe("100%");

			vi.advanceTimersByTime(1);
			flush();
			expect(
				fill.style.getPropertyValue("--kb-toast-progress-fill-width"),
			).toBe("99%");

			unmount();
			expect(vi.getTimerCount()).toBe(0);
		});
	});
});

describe("Toast exit animation", () => {
	const animations = installAnimationsMock();

	const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

	beforeEach(() => {
		toaster.clear();
	});

	afterEach(() => {
		toaster.clear();
	});

	it("should keep the toast mounted until its exit animation finishes", async () => {
		const { getByTestId, queryByTestId } = render(() => (
			<Toast.Region>
				<Toast.List />
			</Toast.Region>
		));

		toaster.show((props) => (
			<Toast.Root toastId={props.toastId} persistent data-testid="toast">
				<Toast.Title>Title</Toast.Title>
				<Toast.CloseButton data-testid="close-button" />
			</Toast.Root>
		));
		await wait();

		const finish = animations.animate(getByTestId("toast"));

		fireEvent.click(getByTestId("close-button"));
		await wait();

		expect(queryByTestId("toast")).toBeInTheDocument();

		finish();
		await wait();

		expect(queryByTestId("toast")).not.toBeInTheDocument();
	});
});
