import { installPointerEvent } from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as PasswordInput from "./index.tsx";

function renderPasswordInput(props: PasswordInput.PasswordInputRootProps = {}) {
	return render(() => (
		<PasswordInput.Root {...props}>
			<PasswordInput.Label>Password</PasswordInput.Label>
			<PasswordInput.Input data-testid="input" />
			<PasswordInput.VisibilityTrigger data-testid="trigger">
				<PasswordInput.Indicator
					data-testid="indicator"
					fallback={<span>hidden</span>}
				>
					<span>shown</span>
				</PasswordInput.Indicator>
			</PasswordInput.VisibilityTrigger>
		</PasswordInput.Root>
	));
}

describe("PasswordInput", () => {
	installPointerEvent();

	it("renders a password input by default", () => {
		const { getByTestId, getByLabelText } = renderPasswordInput();

		const input = getByTestId("input") as HTMLInputElement;

		expect(input).toHaveAttribute("type", "password");
		expect(input).toHaveAttribute("autocomplete", "current-password");
		expect(input).toHaveAttribute("spellcheck", "false");
		expect(input).toHaveAttribute("autocapitalize", "off");
		expect(input).not.toHaveAttribute("data-visible");
		expect(getByLabelText("Password")).toBe(input);
	});

	it("allows overriding autocomplete", () => {
		const { getByTestId } = render(() => (
			<PasswordInput.Root>
				<PasswordInput.Input data-testid="input" autocomplete="new-password" />
			</PasswordInput.Root>
		));

		expect(getByTestId("input")).toHaveAttribute(
			"autocomplete",
			"new-password",
		);
	});

	it("keeps the defaults when the attributes are explicitly undefined", () => {
		const { getByTestId } = render(() => (
			<PasswordInput.Root>
				<PasswordInput.Input
					data-testid="input"
					autocomplete={undefined}
					autocapitalize={undefined}
					spellcheck={undefined}
				/>
			</PasswordInput.Root>
		));

		const input = getByTestId("input");

		expect(input).toHaveAttribute("autocomplete", "current-password");
		expect(input).toHaveAttribute("autocapitalize", "off");
		expect(input).toHaveAttribute("spellcheck", "false");
	});

	it("allows overriding spellcheck and autocapitalize", () => {
		const { getByTestId } = render(() => (
			<PasswordInput.Root>
				<PasswordInput.Input
					data-testid="input"
					autocapitalize="on"
					spellcheck="true"
				/>
			</PasswordInput.Root>
		));

		const input = getByTestId("input");

		expect(input).toHaveAttribute("autocapitalize", "on");
		expect(input).toHaveAttribute("spellcheck", "true");
	});

	it("toggles the input type when the trigger is clicked", async () => {
		const onVisibleChange = vi.fn();
		const { getByTestId, getByRole } = renderPasswordInput({ onVisibleChange });

		const input = getByTestId("input");
		const trigger = getByTestId("trigger");
		const root = getByRole("group");

		await userEvent.click(trigger);
		flush();

		expect(onVisibleChange).toHaveBeenLastCalledWith(true);
		expect(input).toHaveAttribute("type", "text");
		expect(input).toHaveAttribute("data-visible");
		expect(root).toHaveAttribute("data-visible");
		expect(trigger).toHaveAttribute("aria-pressed", "true");

		await userEvent.click(trigger);
		flush();

		expect(onVisibleChange).toHaveBeenLastCalledWith(false);
		expect(input).toHaveAttribute("type", "password");
		expect(root).not.toHaveAttribute("data-visible");
		expect(trigger).toHaveAttribute("aria-pressed", "false");
	});

	it("supports defaultVisible", () => {
		const { getByTestId } = renderPasswordInput({ defaultVisible: true });

		expect(getByTestId("input")).toHaveAttribute("type", "text");
		expect(getByTestId("trigger")).toHaveAttribute("aria-pressed", "true");
	});

	it("can be controlled", async () => {
		const onVisibleChange = vi.fn();
		const [visible, setVisible] = createSignal(false);

		const { getByTestId } = render(() => (
			<PasswordInput.Root visible={visible()} onVisibleChange={onVisibleChange}>
				<PasswordInput.Input data-testid="input" />
				<PasswordInput.VisibilityTrigger data-testid="trigger" />
			</PasswordInput.Root>
		));

		const input = getByTestId("input");
		const trigger = getByTestId("trigger");

		await userEvent.click(trigger);
		flush();

		// Controlled: the change is requested but not applied.
		expect(onVisibleChange).toHaveBeenCalledWith(true);
		expect(input).toHaveAttribute("type", "password");

		setVisible(true);
		flush();

		expect(input).toHaveAttribute("type", "text");
		expect(trigger).toHaveAttribute("aria-pressed", "true");
	});

	it("wires aria-controls and a static aria-label on the trigger", async () => {
		const { getByTestId } = renderPasswordInput();

		const input = getByTestId("input");
		const trigger = getByTestId("trigger");

		expect(trigger.tagName).toBe("BUTTON");
		expect(trigger).toHaveAttribute("type", "button");
		expect(trigger).toHaveAttribute("aria-controls", input.id);
		expect(trigger).toHaveAttribute("aria-label", "Show password");

		await userEvent.click(trigger);
		flush();

		// The label does not change; `aria-pressed` carries the state.
		expect(trigger).toHaveAttribute("aria-label", "Show password");
	});

	it("points aria-controls at a custom input id", () => {
		const { getByTestId } = render(() => (
			<PasswordInput.Root>
				<PasswordInput.Input id="my-password" />
				<PasswordInput.VisibilityTrigger data-testid="trigger" />
			</PasswordInput.Root>
		));

		flush();

		expect(getByTestId("trigger")).toHaveAttribute(
			"aria-controls",
			"my-password",
		);
	});

	it("supports translations and an explicit aria-label", () => {
		const { getAllByRole } = render(() => (
			<>
				<PasswordInput.Root
					translations={{ visibilityTrigger: "Mot de passe visible" }}
				>
					<PasswordInput.Input />
					<PasswordInput.VisibilityTrigger />
				</PasswordInput.Root>
				<PasswordInput.Root>
					<PasswordInput.Input />
					<PasswordInput.VisibilityTrigger aria-label="Reveal" />
				</PasswordInput.Root>
			</>
		));

		const [first, second] = getAllByRole("button");

		expect(first).toHaveAttribute("aria-label", "Mot de passe visible");
		expect(second).toHaveAttribute("aria-label", "Reveal");
	});

	it("keeps focus in the input when the trigger is pressed", async () => {
		const { getByTestId } = renderPasswordInput();

		const input = getByTestId("input") as HTMLInputElement;
		const trigger = getByTestId("trigger");

		input.focus();
		expect(document.activeElement).toBe(input);

		await userEvent.click(trigger);
		flush();

		expect(input).toHaveAttribute("type", "text");
		expect(document.activeElement).toBe(input);
	});

	it("prevents the default pointerdown action for the primary button only", () => {
		const { getByTestId } = renderPasswordInput();

		const trigger = getByTestId("trigger");

		const primary = new PointerEvent("pointerdown", {
			bubbles: true,
			cancelable: true,
			button: 0,
		});
		trigger.dispatchEvent(primary);
		expect(primary.defaultPrevented).toBe(true);

		const secondary = new PointerEvent("pointerdown", {
			bubbles: true,
			cancelable: true,
			button: 2,
		});
		trigger.dispatchEvent(secondary);
		expect(secondary.defaultPrevented).toBe(false);
	});

	it("renders the indicator children or fallback", async () => {
		const { getByTestId } = renderPasswordInput();

		const indicator = getByTestId("indicator");

		expect(indicator).toHaveAttribute("aria-hidden", "true");
		expect(indicator).toHaveTextContent("hidden");
		expect(indicator).not.toHaveAttribute("data-visible");

		await userEvent.click(getByTestId("trigger"));
		flush();

		expect(indicator).toHaveTextContent("shown");
		expect(indicator).toHaveAttribute("data-visible");
	});

	it("disables the trigger when the field is disabled", async () => {
		const onVisibleChange = vi.fn();
		const { getByTestId } = renderPasswordInput({
			disabled: true,
			onVisibleChange,
		});

		const trigger = getByTestId("trigger");

		expect(trigger).toBeDisabled();
		expect(getByTestId("input")).toBeDisabled();

		fireEvent.click(trigger);
		flush();

		expect(onVisibleChange).not.toHaveBeenCalled();
		expect(getByTestId("input")).toHaveAttribute("type", "password");
	});

	it("ignores clicks on a non-button trigger when the field is disabled", () => {
		const onVisibleChange = vi.fn();
		const { getByTestId } = render(() => (
			<PasswordInput.Root disabled onVisibleChange={onVisibleChange}>
				<PasswordInput.Input data-testid="input" />
				<PasswordInput.VisibilityTrigger as="span" data-testid="trigger" />
			</PasswordInput.Root>
		));

		const trigger = getByTestId("trigger");

		expect(trigger).not.toHaveAttribute("disabled");
		expect(trigger).toHaveAttribute("aria-disabled", "true");

		fireEvent.click(trigger);
		flush();

		expect(onVisibleChange).not.toHaveBeenCalled();
		expect(getByTestId("input")).toHaveAttribute("type", "password");
	});

	it("keeps the text field value behavior", async () => {
		const onChange = vi.fn();
		const { getByTestId } = renderPasswordInput({
			defaultValue: "abc",
			onChange,
			name: "password",
		});

		const input = getByTestId("input") as HTMLInputElement;

		expect(input.value).toBe("abc");
		expect(input).toHaveAttribute("name", "password");

		await userEvent.type(input, "d");

		expect(onChange).toHaveBeenCalledWith("abcd");
		expect(input.value).toBe("abcd");

		await userEvent.click(getByTestId("trigger"));
		flush();

		// Toggling visibility keeps the value.
		expect(input.value).toBe("abcd");
	});

	it("submits the value with the form regardless of visibility", async () => {
		let formData: FormData | undefined;

		const { getByTestId } = render(() => (
			<form
				data-testid="form"
				onSubmit={(e) => {
					e.preventDefault();
					formData = new FormData(e.currentTarget);
				}}
			>
				<PasswordInput.Root name="password" defaultValue="secret">
					<PasswordInput.Input />
					<PasswordInput.VisibilityTrigger data-testid="trigger" />
				</PasswordInput.Root>
			</form>
		));

		await userEvent.click(getByTestId("trigger"));
		flush();

		fireEvent.submit(getByTestId("form"));

		expect(formData?.get("password")).toBe("secret");
	});

	it("applies the invalid state to the input", () => {
		const { getByTestId } = renderPasswordInput({ validationState: "invalid" });

		expect(getByTestId("input")).toHaveAttribute("aria-invalid", "true");
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<PasswordInput.Root validationState="invalid" {...extra}>
					<PasswordInput.Label {...extra}>Password</PasswordInput.Label>
					<PasswordInput.Input {...extra} />
					<PasswordInput.VisibilityTrigger {...extra}>
						<PasswordInput.Indicator {...extra} />
					</PasswordInput.VisibilityTrigger>
					<PasswordInput.Description {...extra}>
						Description
					</PasswordInput.Description>
					<PasswordInput.ErrorMessage {...extra}>
						Error
					</PasswordInput.ErrorMessage>
				</PasswordInput.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(7);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	it("points aria-controls at the root id when no Input is mounted, and follows it", () => {
		const [id, setId] = createSignal("first");

		const { getByTestId } = render(() => (
			<PasswordInput.Root id={id()}>
				<PasswordInput.VisibilityTrigger data-testid="trigger" />
			</PasswordInput.Root>
		));

		expect(getByTestId("trigger")).toHaveAttribute(
			"aria-controls",
			"first-input",
		);

		setId("second");
		flush();

		expect(getByTestId("trigger")).toHaveAttribute(
			"aria-controls",
			"second-input",
		);
	});
});
