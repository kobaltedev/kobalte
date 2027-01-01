/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/810579b671791f1593108f62cdc1893de3a220e3/packages/@react-spectrum/radio/test/Radio.test.js
 */

import {
	captureReactivityDiagnostics,
	installAnimationsMock,
	installPointerEvent,
} from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import { I18nProvider } from "../i18n/i18n-provider.tsx";
import * as RadioGroup from ".";

describe("RadioGroup keyboard activation", () => {
	const user = userEvent.setup({ delay: null });

	function Radios(
		props: RadioGroup.RadioGroupRootProps & {
			onKeyDown?: (event: KeyboardEvent) => void;
		},
	) {
		return (
			<RadioGroup.Root defaultValue="dogs" {...props}>
				<RadioGroup.Item value="dogs">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
				<RadioGroup.Item value="cats">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
				<RadioGroup.Item value="dragons">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
			</RadioGroup.Root>
		);
	}

	it.each(["horizontal", "vertical"] as const)(
		"moves focus and wraps with all four arrows in %s orientation",
		async (orientation) => {
			const onChange = vi.fn();
			const { getAllByRole } = render(() => (
				<Radios
					activationMode="manual"
					orientation={orientation}
					onChange={onChange}
				/>
			));
			const [dogs, cats, dragons] = getAllByRole("radio");
			const keyDown = vi.fn<(event: KeyboardEvent) => void>();
			dogs.addEventListener("keydown", keyDown);
			dogs.focus();

			await user.keyboard("{ArrowLeft}");
			expect(dragons).toHaveFocus();
			expect(keyDown.mock.calls[0][0].defaultPrevented).toBe(true);
			await user.keyboard("{ArrowRight}");
			expect(dogs).toHaveFocus();
			await user.keyboard("{ArrowDown}");
			expect(cats).toHaveFocus();
			await user.keyboard("{ArrowUp}");
			expect(dogs).toHaveFocus();
			await user.keyboard("{Shift>}{ArrowDown}{ArrowUp}{/Shift}");
			expect(dogs).toHaveFocus();
			expect(keyDown.mock.lastCall![0].defaultPrevented).toBe(true);
			expect(dogs).toBeChecked();
			expect(cats).not.toBeChecked();
			expect(dragons).not.toBeChecked();
			expect(onChange).not.toHaveBeenCalled();

			await user.keyboard("{ArrowRight} ");
			flush();
			expect(cats).toBeChecked();
			expect(onChange).toHaveBeenCalledExactlyOnceWith("cats");
			await user.click(dragons);
			flush();
			expect(dragons).toBeChecked();
			expect(onChange).toHaveBeenLastCalledWith("dragons");
		},
	);

	it.each([
		["the locale", "ar", undefined],
		["the layout direction", "en", "rtl"],
	] as const)(
		"reverses horizontal arrows when %s is RTL and keeps vertical arrows",
		async (_, locale, dir) => {
			const { getAllByRole } = render(() => (
				<I18nProvider locale={locale}>
					<div dir={dir}>
						<Radios activationMode="manual" />
					</div>
				</I18nProvider>
			));
			const [dogs, cats, dragons] = getAllByRole("radio");
			dogs.focus();

			await user.keyboard("{ArrowRight}");
			expect(dragons).toHaveFocus();
			await user.keyboard("{ArrowLeft}");
			expect(dogs).toHaveFocus();
			await user.keyboard("{ArrowDown}");
			expect(cats).toHaveFocus();
			await user.keyboard("{ArrowUp}");
			expect(dogs).toHaveFocus();
		},
	);

	it("skips disabled and nested radios while keeping read-only selection", async () => {
		const onChange = vi.fn();
		const { getAllByRole } = render(() => (
			<RadioGroup.Root
				activationMode="manual"
				readOnly
				defaultValue="dogs"
				onChange={onChange}
			>
				<RadioGroup.Item value="dogs">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
				<RadioGroup.Item value="cats" disabled>
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
				<Radios />
				<RadioGroup.Item value="dragons">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
			</RadioGroup.Root>
		));
		const [dogs, , nestedDogs, , , dragons] = getAllByRole("radio");
		dogs.focus();

		await user.keyboard("{ArrowDown}");
		expect(dragons).toHaveFocus();
		await user.keyboard(" ");
		flush();
		expect(dogs).toBeChecked();
		expect(dragons).not.toBeChecked();
		expect(onChange).not.toHaveBeenCalled();

		nestedDogs.focus();
		expect(fireEvent.keyDown(nestedDogs, { key: "ArrowRight" })).toBe(true);
		expect(nestedDogs).toHaveFocus();
	});

	it("skips hidden radios and leaves other native radios alone", () => {
		const { getByTestId } = render(() => (
			<RadioGroup.Root
				activationMode="manual"
				name="animal"
				defaultValue="dogs"
			>
				<RadioGroup.Item value="dogs">
					<RadioGroup.ItemInput data-testid="dogs" />
				</RadioGroup.Item>
				<RadioGroup.Item value="cats">
					<RadioGroup.ItemInput
						ref={(el: HTMLInputElement) => {
							// jsdom has no layout, so it would focus a hidden input.
							el.focus = () => {};
						}}
					/>
				</RadioGroup.Item>
				<input type="radio" name="size" data-testid="size" />
				<input type="radio" name="animal" data-testid="same-name" />
				<RadioGroup.Item value="dragons">
					<RadioGroup.ItemInput data-testid="dragons" />
				</RadioGroup.Item>
			</RadioGroup.Root>
		));
		const dogs = getByTestId("dogs");
		dogs.focus();

		fireEvent.keyDown(dogs, { key: "ArrowDown" });
		expect(getByTestId("dragons")).toHaveFocus();
		fireEvent.keyDown(getByTestId("dragons"), { key: "ArrowUp" });
		expect(dogs).toHaveFocus();

		for (const id of ["size", "same-name"]) {
			const radio = getByTestId(id);
			radio.focus();
			expect(fireEvent.keyDown(radio, { key: "ArrowDown" })).toBe(true);
			expect(radio).toHaveFocus();
		}
	});

	it.each(["Control", "Alt", "Meta"])(
		"leaves arrows with %s to the browser",
		async (modifier) => {
			const { getAllByRole } = render(() => <Radios activationMode="manual" />);
			const [dogs] = getAllByRole("radio");
			const keyDown = vi.fn<(event: KeyboardEvent) => void>();
			dogs.addEventListener("keydown", keyDown);
			dogs.focus();

			await user.keyboard(`{${modifier}>}{ArrowRight}{/${modifier}}`);
			expect(keyDown.mock.calls[1][0].defaultPrevented).toBe(false);
		},
	);

	it("respects an onKeyDown on the input that prevents the default", async () => {
		const onKeyDown = vi.fn((event: KeyboardEvent) => event.preventDefault());
		const { getAllByRole } = render(() => (
			<RadioGroup.Root activationMode="manual" defaultValue="dogs">
				<RadioGroup.Item value="dogs">
					<RadioGroup.ItemInput onKeyDown={onKeyDown} />
				</RadioGroup.Item>
				<RadioGroup.Item value="cats">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
			</RadioGroup.Root>
		));
		const [dogs] = getAllByRole("radio");
		dogs.focus();

		await user.keyboard("{ArrowRight}");
		expect(onKeyDown).toHaveBeenCalledOnce();
		expect(dogs).toHaveFocus();
	});

	it("switches between the modes", async () => {
		const [mode, setMode] = createSignal<"automatic" | "manual">("automatic");
		const { getAllByRole } = render(() => <Radios activationMode={mode()} />);
		const [dogs, cats, dragons] = getAllByRole("radio");
		dogs.focus();

		await user.keyboard("{ArrowRight}");
		flush();
		expect(cats).toBeChecked();

		setMode("manual");
		flush();
		await user.keyboard("{ArrowRight}");
		flush();
		expect(dragons).toHaveFocus();
		expect(cats).toBeChecked();
	});

	it.each([undefined, "automatic"] as const)(
		"leaves arrows to the browser with activationMode=%s",
		async (activationMode) => {
			const keyDown = vi.fn<(event: KeyboardEvent) => void>();
			const { getAllByRole } = render(() => (
				<Radios activationMode={activationMode} onKeyDown={keyDown} />
			));
			const [dogs, cats] = getAllByRole("radio");
			dogs.focus();

			await user.keyboard("{ArrowRight}");
			flush();
			expect(keyDown.mock.calls[0][0].defaultPrevented).toBe(false);
			expect(cats).toHaveFocus();
			expect(cats).toBeChecked();
		},
	);
});

describe("RadioGroup", () => {
	installPointerEvent();

	it.each([
		["defaultValue", { defaultValue: "cats" }],
		["value", { value: "cats" }],
	])("keeps the selected radio when its form is reset with %s", (_, props) => {
		let form!: HTMLFormElement;
		const { getAllByRole } = render(() => (
			<form ref={form}>
				<RadioGroup.Root name="pet" {...props}>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
					</RadioGroup.Item>
				</RadioGroup.Root>
			</form>
		));

		form.reset();
		expect(getAllByRole("radio")[1]).toBeChecked();
		expect(new FormData(form).get("pet")).toBe("cats");
	});

	it("goes back to its default when a reset button is clicked", () => {
		let form!: HTMLFormElement;
		const { getAllByRole } = render(() => (
			<form ref={form}>
				<RadioGroup.Root name="pet" defaultValue="cats">
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
					</RadioGroup.Item>
				</RadioGroup.Root>
			</form>
		));
		fireEvent.click(getAllByRole("radio")[0]);
		flush();
		expect(new FormData(form).get("pet")).toBe("dogs");

		// On a real click the browser runs microtasks, so also Solid's updates,
		// between the reset event and the reset of the inputs.
		form.addEventListener("reset", () => flush());
		form.reset();
		expect(getAllByRole("radio")[1]).toBeChecked();
		expect(new FormData(form).get("pet")).toBe("cats");
	});

	it("submits its default right after a reset from a script", () => {
		let form!: HTMLFormElement;
		const { getAllByRole } = render(() => (
			<form ref={form}>
				<RadioGroup.Root name="pet" defaultValue="cats">
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
					</RadioGroup.Item>
				</RadioGroup.Root>
			</form>
		));
		fireEvent.click(getAllByRole("radio")[0]);
		flush();
		expect(new FormData(form).get("pet")).toBe("dogs");

		form.reset();
		expect(new FormData(form).get("pet")).toBe("cats");
	});

	it("handles defaults", async () => {
		const onChangeSpy = vi.fn();

		const { getByRole, getAllByRole, getByLabelText } = render(() => (
			<RadioGroup.Root onChange={onChangeSpy}>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");
		const inputs = getAllByRole("radio") as HTMLInputElement[];

		expect(radioGroup).toBeInTheDocument();
		expect(inputs.length).toBe(3);

		const groupName = inputs[0].getAttribute("name");
		expect(inputs[0]).toHaveAttribute("name", groupName);
		expect(inputs[1]).toHaveAttribute("name", groupName);
		expect(inputs[2]).toHaveAttribute("name", groupName);

		expect(inputs[0].value).toBe("dogs");
		expect(inputs[1].value).toBe("cats");
		expect(inputs[2].value).toBe("dragons");

		expect(inputs[0].checked).toBeFalsy();
		expect(inputs[1].checked).toBeFalsy();
		expect(inputs[2].checked).toBeFalsy();

		const dragons = getByLabelText("Dragons");

		fireEvent.click(dragons);
		await Promise.resolve();

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect(onChangeSpy).toHaveBeenCalledWith("dragons");

		expect(inputs[0].checked).toBeFalsy();
		expect(inputs[1].checked).toBeFalsy();
		expect(inputs[2].checked).toBeTruthy();
	});

	it("can have a default value", async () => {
		const onChangeSpy = vi.fn();

		const { getByRole, getAllByRole, getByLabelText } = render(() => (
			<RadioGroup.Root defaultValue="cats" onChange={onChangeSpy}>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");
		const inputs = getAllByRole("radio") as HTMLInputElement[];

		expect(radioGroup).toBeTruthy();
		expect(inputs.length).toBe(3);
		expect(onChangeSpy).not.toHaveBeenCalled();

		expect(inputs[0].checked).toBeFalsy();
		expect(inputs[1].checked).toBeTruthy();
		expect(inputs[2].checked).toBeFalsy();

		const dragons = getByLabelText("Dragons");

		fireEvent.click(dragons);
		await Promise.resolve();

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect(onChangeSpy).toHaveBeenCalledWith("dragons");

		expect(inputs[0].checked).toBeFalsy();
		expect(inputs[1].checked).toBeFalsy();
		expect(inputs[2].checked).toBeTruthy();
	});

	it("value can be controlled", async () => {
		const onChangeSpy = vi.fn();
		const { getAllByRole, getByLabelText } = render(() => (
			<RadioGroup.Root value="cats" onChange={onChangeSpy}>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const inputs = getAllByRole("radio") as HTMLInputElement[];

		expect(inputs[0].checked).toBeFalsy();
		expect(inputs[1].checked).toBeTruthy();
		expect(inputs[2].checked).toBeFalsy();

		const dragons = getByLabelText("Dragons");

		fireEvent.click(dragons);
		await Promise.resolve();

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect(onChangeSpy).toHaveBeenCalledWith("dragons");

		expect(inputs[0].checked).toBeFalsy();
		expect(inputs[1].checked).toBeTruthy();

		// false because `value` is controlled.
		expect(inputs[2].checked).toBeFalsy();
	});

	it("can select value by clicking on the item control", async () => {
		const onChangeSpy = vi.fn();

		const { getByRole, getAllByRole, getByTestId } = render(() => (
			<RadioGroup.Root onChange={onChangeSpy}>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl data-testid="dragons-control" />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");
		const inputs = getAllByRole("radio") as HTMLInputElement[];

		expect(radioGroup).toBeTruthy();
		expect(inputs.length).toBe(3);
		expect(onChangeSpy).not.toHaveBeenCalled();

		expect(inputs[0].checked).toBeFalsy();
		expect(inputs[1].checked).toBeFalsy();
		expect(inputs[2].checked).toBeFalsy();

		const dragonsControl = getByTestId("dragons-control");

		fireEvent.click(dragonsControl);
		await Promise.resolve();

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect(onChangeSpy).toHaveBeenCalledWith("dragons");

		expect(inputs[0].checked).toBeFalsy();
		expect(inputs[1].checked).toBeFalsy();
		expect(inputs[2].checked).toBeTruthy();
	});

	it("can select value by pressing the Space key on the item control", async () => {
		const onChangeSpy = vi.fn();

		const { getByRole, getAllByRole, getByTestId } = render(() => (
			<RadioGroup.Root onChange={onChangeSpy}>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl data-testid="dragons-control" />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");
		const inputs = getAllByRole("radio") as HTMLInputElement[];

		expect(radioGroup).toBeTruthy();
		expect(inputs.length).toBe(3);
		expect(onChangeSpy).not.toHaveBeenCalled();

		expect(inputs[0].checked).toBeFalsy();
		expect(inputs[1].checked).toBeFalsy();
		expect(inputs[2].checked).toBeFalsy();

		const dragonsControl = getByTestId("dragons-control");

		fireEvent.keyDown(dragonsControl, { key: " " });
		fireEvent.keyUp(dragonsControl, { key: " " });
		await Promise.resolve();

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect(onChangeSpy).toHaveBeenCalledWith("dragons");

		expect(inputs[0].checked).toBeFalsy();
		expect(inputs[1].checked).toBeFalsy();
		expect(inputs[2].checked).toBeTruthy();
	});

	it("name can be controlled", () => {
		const { getAllByRole } = render(() => (
			<RadioGroup.Root name="test-name">
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const inputs = getAllByRole("radio") as HTMLInputElement[];

		expect(inputs[0]).toHaveAttribute("name", "test-name");
		expect(inputs[1]).toHaveAttribute("name", "test-name");
		expect(inputs[2]).toHaveAttribute("name", "test-name");
	});

	it("supports visible label", () => {
		const { getByRole, getByText } = render(() => (
			<RadioGroup.Root>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");
		const label = getByText("Favorite Pet");

		expect(radioGroup).toHaveAttribute("aria-labelledby", label.id);
		expect(label).toBeInstanceOf(HTMLSpanElement);
		expect(label).not.toHaveAttribute("for");
	});

	it("supports 'aria-labelledby'", () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root aria-labelledby="foo">
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("aria-labelledby", "foo");
	});

	it("should combine 'aria-labelledby' if visible label is also provided", () => {
		const { getByRole, getByText } = render(() => (
			<RadioGroup.Root aria-labelledby="foo">
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");
		const label = getByText("Favorite Pet");

		expect(radioGroup).toHaveAttribute("aria-labelledby", `foo ${label.id}`);
	});

	it("supports 'aria-label'", () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root aria-label="My Favorite Pet">
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("aria-label", "My Favorite Pet");
	});

	it("should combine 'aria-labelledby' if visible label and 'aria-label' is also provided", () => {
		const { getByRole, getByText } = render(() => (
			<RadioGroup.Root aria-label="bar" aria-labelledby="foo">
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");
		const label = getByText("Favorite Pet");

		expect(radioGroup).toHaveAttribute(
			"aria-labelledby",
			`foo ${label.id} ${radioGroup.id}`,
		);
	});

	it("supports visible description", () => {
		const { getByRole, getByText } = render(() => (
			<RadioGroup.Root>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
				<RadioGroup.Description>Description</RadioGroup.Description>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");
		const description = getByText("Description");

		expect(description.id).toBeDefined();
		expect(radioGroup.id).toBeDefined();
		expect(radioGroup).toHaveAttribute("aria-describedby", description.id);

		// check that generated ids are unique
		expect(description.id).not.toBe(radioGroup.id);
	});

	it("supports visible description on single radio", () => {
		const { getByRole, getByText } = render(() => (
			<RadioGroup.Root>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
						<RadioGroup.ItemDescription>Description</RadioGroup.ItemDescription>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radio = getByRole("radio");
		const itemDescription = getByText("Description");

		expect(itemDescription.id).toBeDefined();
		expect(radio.id).toBeDefined();
		expect(radio).toHaveAttribute("aria-describedby", itemDescription.id);
	});

	it("supports 'aria-describedby'", () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root aria-describedby="foo">
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("aria-describedby", "foo");
	});

	it("should combine 'aria-describedby' if visible description", () => {
		const { getByRole, getByText } = render(() => (
			<RadioGroup.Root aria-describedby="foo">
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
				<RadioGroup.Description>Description</RadioGroup.Description>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");
		const description = getByText("Description");

		expect(radioGroup).toHaveAttribute(
			"aria-describedby",
			`${description.id} foo`,
		);
	});

	it("supports visible error message when invalid", () => {
		const { getByRole, getByText } = render(() => (
			<RadioGroup.Root validationState="invalid">
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
				<RadioGroup.ErrorMessage>ErrorMessage</RadioGroup.ErrorMessage>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");
		const errorMessage = getByText("ErrorMessage");

		expect(errorMessage.id).toBeDefined();
		expect(radioGroup.id).toBeDefined();
		expect(radioGroup).toHaveAttribute("aria-describedby", errorMessage.id);

		// check that generated ids are unique
		expect(errorMessage.id).not.toBe(radioGroup.id);
	});

	it("should not be described by error message when not invalid", () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
				<RadioGroup.ErrorMessage>ErrorMessage</RadioGroup.ErrorMessage>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).not.toHaveAttribute("aria-describedby");
	});

	it("should combine 'aria-describedby' if visible error message when invalid", () => {
		const { getByRole, getByText } = render(() => (
			<RadioGroup.Root validationState="invalid" aria-describedby="foo">
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
				<RadioGroup.ErrorMessage>ErrorMessage</RadioGroup.ErrorMessage>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");
		const errorMessage = getByText("ErrorMessage");

		expect(radioGroup).toHaveAttribute(
			"aria-describedby",
			`${errorMessage.id} foo`,
		);
	});

	it("should combine 'aria-describedby' if visible description and error message when invalid", () => {
		const { getByRole, getByText } = render(() => (
			<RadioGroup.Root validationState="invalid" aria-describedby="foo">
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
				<RadioGroup.Description>Description</RadioGroup.Description>
				<RadioGroup.ErrorMessage>ErrorMessage</RadioGroup.ErrorMessage>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");
		const description = getByText("Description");
		const errorMessage = getByText("ErrorMessage");

		expect(radioGroup).toHaveAttribute(
			"aria-describedby",
			`${description.id} ${errorMessage.id} foo`,
		);
	});

	it("should not have form control 'data-*' attributes by default", async () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root>
				<RadioGroup.Item value="cats">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).not.toHaveAttribute("data-valid");
		expect(radioGroup).not.toHaveAttribute("data-invalid");
		expect(radioGroup).not.toHaveAttribute("data-required");
		expect(radioGroup).not.toHaveAttribute("data-disabled");
		expect(radioGroup).not.toHaveAttribute("data-readonly");
	});

	it("should have 'data-valid' attribute when valid", async () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root validationState="valid">
				<RadioGroup.Item value="cats">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("data-valid");
	});

	it("should have 'data-invalid' attribute when invalid", async () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root validationState="invalid">
				<RadioGroup.Item value="cats">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("data-invalid");
	});

	it("should have 'data-required' attribute when required", async () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root required>
				<RadioGroup.Item value="cats">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("data-required");
	});

	it("should have 'data-disabled' attribute when disabled", async () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root disabled>
				<RadioGroup.Item value="cats">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("data-disabled");
	});

	it("should have 'data-readonly' attribute when readonly", async () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root readOnly>
				<RadioGroup.Item value="cats">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("data-readonly");
	});

	it("sets 'aria-orientation' by default", () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("aria-orientation", "vertical");
	});

	it("sets 'aria-orientation' based on the 'orientation' prop", () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root orientation="horizontal">
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("aria-orientation", "horizontal");
	});

	it("sets 'aria-invalid' when 'validationState=invalid'", () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root validationState="invalid">
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("aria-invalid", "true");
	});

	it("passes through 'aria-errormessage'", () => {
		const { getByRole } = render(() => (
			<RadioGroup.Root validationState="invalid" aria-errormessage="test">
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("aria-invalid", "true");
		expect(radioGroup).toHaveAttribute("aria-errormessage", "test");
	});

	it("sets 'aria-required' when 'isRequired' is true", () => {
		const { getByRole, getAllByRole } = render(() => (
			<RadioGroup.Root required>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("aria-required", "true");

		const inputs = getAllByRole("radio");

		for (const input of inputs) {
			expect(input).not.toHaveAttribute("aria-required");
		}
	});

	it("sets 'aria-disabled' and makes radios disabled when 'isDisabled' is true", async () => {
		const groupOnChangeSpy = vi.fn();

		const { getByRole, getAllByRole, getByLabelText } = render(() => (
			<RadioGroup.Root disabled onChange={groupOnChangeSpy}>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).toHaveAttribute("aria-disabled", "true");

		const inputs = getAllByRole("radio") as HTMLInputElement[];

		expect(inputs[0]).toHaveAttribute("disabled");
		expect(inputs[1]).toHaveAttribute("disabled");
		expect(inputs[2]).toHaveAttribute("disabled");

		const dragons = getByLabelText("Dragons");

		fireEvent.click(dragons);
		await Promise.resolve();

		expect(groupOnChangeSpy).toHaveBeenCalledTimes(0);
		expect(inputs[2].checked).toBeFalsy();
	});

	it("can have a single disabled radio", async () => {
		const groupOnChangeSpy = vi.fn();

		const { getByText, getAllByRole } = render(() => (
			<RadioGroup.Root onChange={groupOnChangeSpy}>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats" disabled>
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const inputs = getAllByRole("radio") as HTMLInputElement[];

		expect(inputs[0]).not.toHaveAttribute("disabled");
		expect(inputs[1]).toHaveAttribute("disabled");
		expect(inputs[2]).not.toHaveAttribute("disabled");

		const dogsLabel = getByText("Dogs") as HTMLLabelElement;
		const catsLabel = getByText("Cats") as HTMLLabelElement;

		fireEvent.click(catsLabel);
		await Promise.resolve();

		expect(inputs[1].checked).toBeFalsy();

		expect(groupOnChangeSpy).toHaveBeenCalledTimes(0);
		expect(inputs[0].checked).toBeFalsy();
		expect(inputs[1].checked).toBeFalsy();
		expect(inputs[2].checked).toBeFalsy();

		fireEvent.click(dogsLabel);
		await Promise.resolve();

		expect(groupOnChangeSpy).toHaveBeenCalledTimes(1);
		expect(groupOnChangeSpy).toHaveBeenCalledWith("dogs");
		expect(inputs[0].checked).toBeTruthy();
		expect(inputs[1].checked).toBeFalsy();
		expect(inputs[2].checked).toBeFalsy();
	});

	it("doesn't set 'aria-disabled' or make radios disabled by default", () => {
		const { getByRole, getAllByRole } = render(() => (
			<RadioGroup.Root>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).not.toHaveAttribute("aria-disabled");

		const inputs = getAllByRole("radio") as HTMLInputElement[];

		expect(inputs[0]).not.toHaveAttribute("disabled");
		expect(inputs[1]).not.toHaveAttribute("disabled");
		expect(inputs[2]).not.toHaveAttribute("disabled");
	});

	it("doesn't set 'aria-disabled' or make radios disabled when 'isDisabled' is false", () => {
		const { getByRole, getAllByRole } = render(() => (
			<RadioGroup.Root disabled={false}>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		expect(radioGroup).not.toHaveAttribute("aria-disabled");

		const inputs = getAllByRole("radio") as HTMLInputElement[];

		expect(inputs[0]).not.toHaveAttribute("disabled");
		expect(inputs[1]).not.toHaveAttribute("disabled");
		expect(inputs[2]).not.toHaveAttribute("disabled");
	});

	it("sets 'aria-readonly=true' on radio group", async () => {
		const groupOnChangeSpy = vi.fn();
		const { getByRole, getAllByRole, getByLabelText } = render(() => (
			<RadioGroup.Root readOnly onChange={groupOnChangeSpy}>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const radioGroup = getByRole("radiogroup");

		const inputs = getAllByRole("radio") as HTMLInputElement[];

		expect(radioGroup).toHaveAttribute("aria-readonly", "true");
		expect(inputs[2].checked).toBeFalsy();

		const dragons = getByLabelText("Dragons");

		fireEvent.click(dragons);
		await Promise.resolve();

		expect(groupOnChangeSpy).toHaveBeenCalledTimes(0);
		expect(inputs[2].checked).toBeFalsy();
	});

	it("should not update state for readonly radio group", async () => {
		const groupOnChangeSpy = vi.fn();

		const { getAllByRole, getByLabelText } = render(() => (
			<RadioGroup.Root readOnly onChange={groupOnChangeSpy}>
				<RadioGroup.Label>Favorite Pet</RadioGroup.Label>
				<div>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="dragons">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dragons</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</div>
			</RadioGroup.Root>
		));

		const inputs = getAllByRole("radio") as HTMLInputElement[];
		const dragons = getByLabelText("Dragons");

		fireEvent.click(dragons);
		await Promise.resolve();

		expect(groupOnChangeSpy).toHaveBeenCalledTimes(0);
		expect(inputs[2].checked).toBeFalsy();
	});

	it("should keep the selected radio checked when another radio is clicked in readonly radio group", async () => {
		const groupOnChangeSpy = vi.fn();
		let form!: HTMLFormElement;

		const { getAllByRole, getByLabelText } = render(() => (
			<form ref={form}>
				<RadioGroup.Root
					name="pet"
					defaultValue="dogs"
					readOnly
					onChange={groupOnChangeSpy}
				>
					<RadioGroup.Item value="dogs">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Dogs</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</RadioGroup.Root>
			</form>
		));

		const inputs = getAllByRole("radio") as HTMLInputElement[];

		expect([inputs[0].checked, inputs[1].checked]).toEqual([true, false]);

		fireEvent.click(getByLabelText("Cats"));
		await Promise.resolve();

		expect(groupOnChangeSpy).not.toHaveBeenCalled();
		expect([inputs[0].checked, inputs[1].checked]).toEqual([true, false]);
		expect(new FormData(form).get("pet")).toBe("dogs");
	});

	describe("Radio", () => {
		it("should generate default ids", () => {
			const { getByTestId } = render(() => (
				<RadioGroup.Root>
					<RadioGroup.Item data-testid="radio" value="cats">
						<RadioGroup.ItemInput data-testid="input" />
						<RadioGroup.ItemControl data-testid="control" />
						<RadioGroup.ItemLabel data-testid="label">
							Cats
						</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</RadioGroup.Root>
			));

			const radio = getByTestId("radio");
			const input = getByTestId("input");
			const control = getByTestId("control");
			const label = getByTestId("label");

			expect(radio.id).toBeDefined();
			expect(input.id).toBe(`${radio.id}-input`);
			expect(control.id).toBe(`${radio.id}-control`);
			expect(label.id).toBe(`${radio.id}-label`);
		});

		it("should generate ids based on radio id", () => {
			const { getByTestId } = render(() => (
				<RadioGroup.Root>
					<RadioGroup.Item data-testid="radio" value="cats" id="foo">
						<RadioGroup.ItemInput data-testid="input" />
						<RadioGroup.ItemControl data-testid="control" />
						<RadioGroup.ItemLabel data-testid="label">
							Cats
						</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</RadioGroup.Root>
			));

			const radio = getByTestId("radio");
			const input = getByTestId("input");
			const control = getByTestId("control");
			const label = getByTestId("label");

			expect(radio.id).toBe("foo");
			expect(input.id).toBe("foo-input");
			expect(control.id).toBe("foo-control");
			expect(label.id).toBe("foo-label");
		});

		it("supports custom ids", () => {
			const { getByTestId } = render(() => (
				<RadioGroup.Root>
					<RadioGroup.Item
						data-testid="radio"
						value="cats"
						id="custom-radio-id"
					>
						<RadioGroup.ItemInput data-testid="input" id="custom-input-id" />
						<RadioGroup.ItemControl
							data-testid="control"
							id="custom-control-id"
						/>
						<RadioGroup.ItemLabel data-testid="label" id="custom-label-id">
							Cats
						</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</RadioGroup.Root>
			));

			const radio = getByTestId("radio");
			const input = getByTestId("input");
			const control = getByTestId("control");
			const label = getByTestId("label");

			expect(radio.id).toBe("custom-radio-id");
			expect(input.id).toBe("custom-input-id");
			expect(control.id).toBe("custom-control-id");
			expect(label.id).toBe("custom-label-id");
		});

		it("supports 'aria-label'", () => {
			const { getByRole } = render(() => (
				<RadioGroup.Root>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput aria-label="Label" />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</RadioGroup.Root>
			));

			const radio = getByRole("radio");

			expect(radio).toHaveAttribute("aria-label", "Label");
		});

		it("supports 'aria-labelledby'", () => {
			const { getByRole, getByTestId } = render(() => (
				<RadioGroup.Root>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput aria-labelledby="foo" />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel data-testid="radio-label">
							Cats
						</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</RadioGroup.Root>
			));

			const radioLabel = getByTestId("radio-label");
			const radio = getByRole("radio");

			expect(radio).toHaveAttribute("aria-labelledby", `foo ${radioLabel.id}`);
		});

		it("should combine 'aria-label' and 'aria-labelledby'", () => {
			const { getByRole, getByTestId } = render(() => (
				<RadioGroup.Root>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput aria-label="Label" aria-labelledby="foo" />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel data-testid="radio-label">
							Cats
						</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</RadioGroup.Root>
			));

			const radioLabel = getByTestId("radio-label");
			const radio = getByRole("radio");

			expect(radio).toHaveAttribute(
				"aria-labelledby",
				`foo ${radioLabel.id} ${radio.id}`,
			);
		});

		it("supports 'aria-describedby'", () => {
			const { getByRole } = render(() => (
				<RadioGroup.Root>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput aria-describedby="foo" />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</RadioGroup.Root>
			));

			const radio = getByRole("radio");

			expect(radio).toHaveAttribute("aria-describedby", "foo");
		});

		it("should combine 'aria-describedby' from both radio and radio group", () => {
			const { getByRole, getByTestId } = render(() => (
				<RadioGroup.Root>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput aria-describedby="foo" />
						<RadioGroup.ItemControl />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
					<RadioGroup.Description data-testid="description">
						Description
					</RadioGroup.Description>
				</RadioGroup.Root>
			));

			const radio = getByRole("radio");
			const description = getByTestId("description");

			expect(radio).toHaveAttribute(
				"aria-describedby",
				`foo ${description.id}`,
			);
		});

		describe("indicator", () => {
			it("should not display indicator by default", async () => {
				const { queryByTestId } = render(() => (
					<RadioGroup.Root>
						<RadioGroup.Item value="cats">
							<RadioGroup.ItemInput />
							<RadioGroup.ItemControl>
								<RadioGroup.ItemIndicator data-testid="indicator" />
							</RadioGroup.ItemControl>
						</RadioGroup.Item>
					</RadioGroup.Root>
				));

				expect(queryByTestId("indicator")).toBeNull();
			});

			it("should display indicator when 'selected'", async () => {
				const { getByRole, queryByTestId, getByTestId } = render(() => (
					<RadioGroup.Root>
						<RadioGroup.Item value="cats">
							<RadioGroup.ItemInput />
							<RadioGroup.ItemControl>
								<RadioGroup.ItemIndicator data-testid="indicator" />
							</RadioGroup.ItemControl>
						</RadioGroup.Item>
					</RadioGroup.Root>
				));

				const input = getByRole("radio") as HTMLInputElement;

				expect(input.checked).toBeFalsy();
				expect(queryByTestId("indicator")).toBeNull();

				fireEvent.click(input);
				await Promise.resolve();

				expect(input.checked).toBeTruthy();
				expect(getByTestId("indicator")).toBeInTheDocument();
			});

			it("should display indicator when 'forceMount'", async () => {
				const { getByTestId } = render(() => (
					<RadioGroup.Root>
						<RadioGroup.Item value="cats">
							<RadioGroup.ItemInput />
							<RadioGroup.ItemControl>
								<RadioGroup.ItemIndicator data-testid="indicator" forceMount />
							</RadioGroup.ItemControl>
						</RadioGroup.Item>
					</RadioGroup.Root>
				));

				expect(getByTestId("indicator")).toBeInTheDocument();
			});
		});

		describe("data-attributes", () => {
			it("should have 'data-valid' attribute on radio elements when radio group is valid", async () => {
				const { getAllByTestId } = render(() => (
					<RadioGroup.Root validationState="valid" value="cats">
						<RadioGroup.Item data-testid="radio-root" value="cats">
							<RadioGroup.ItemInput />
							<RadioGroup.ItemControl data-testid="radio-control">
								<RadioGroup.ItemIndicator data-testid="radio-indicator" />
							</RadioGroup.ItemControl>
							<RadioGroup.ItemLabel data-testid="radio-label">
								Cats
							</RadioGroup.ItemLabel>
						</RadioGroup.Item>
					</RadioGroup.Root>
				));

				const elements = getAllByTestId(/^radio/);

				for (const el of elements) {
					expect(el).toHaveAttribute("data-valid");
				}
			});

			it("should have 'data-invalid' attribute on radios when radio group is invalid", async () => {
				const { getAllByTestId } = render(() => (
					<RadioGroup.Root validationState="invalid" value="cats">
						<RadioGroup.Item data-testid="radio-root" value="cats">
							<RadioGroup.ItemInput />
							<RadioGroup.ItemControl data-testid="radio-control">
								<RadioGroup.ItemIndicator data-testid="radio-indicator" />
							</RadioGroup.ItemControl>
							<RadioGroup.ItemLabel data-testid="radio-label">
								Cats
							</RadioGroup.ItemLabel>
						</RadioGroup.Item>
					</RadioGroup.Root>
				));

				const elements = getAllByTestId(/^radio/);

				for (const el of elements) {
					expect(el).toHaveAttribute("data-invalid");
				}
			});

			it("should have 'data-required' attribute on radios when radio group is required", async () => {
				const { getAllByTestId } = render(() => (
					<RadioGroup.Root value="cats" required>
						<RadioGroup.Item data-testid="radio-root" value="cats">
							<RadioGroup.ItemInput />
							<RadioGroup.ItemControl data-testid="radio-control">
								<RadioGroup.ItemIndicator data-testid="radio-indicator" />
							</RadioGroup.ItemControl>
							<RadioGroup.ItemLabel data-testid="radio-label">
								Cats
							</RadioGroup.ItemLabel>
						</RadioGroup.Item>
					</RadioGroup.Root>
				));

				const elements = getAllByTestId(/^radio/);

				for (const el of elements) {
					expect(el).toHaveAttribute("data-required");
				}
			});

			it("should have 'data-readonly' attribute on radios when radio group is readonly", async () => {
				const { getAllByTestId } = render(() => (
					<RadioGroup.Root value="cats" readOnly>
						<RadioGroup.Item data-testid="radio-root" value="cats">
							<RadioGroup.ItemInput />
							<RadioGroup.ItemControl data-testid="radio-control">
								<RadioGroup.ItemIndicator data-testid="radio-indicator" />
							</RadioGroup.ItemControl>
							<RadioGroup.ItemLabel data-testid="radio-label">
								Cats
							</RadioGroup.ItemLabel>
						</RadioGroup.Item>
					</RadioGroup.Root>
				));

				const elements = getAllByTestId(/^radio/);

				for (const el of elements) {
					expect(el).toHaveAttribute("data-readonly");
				}
			});

			it("should have 'data-disabled' attribute on radios when radio group is disabled", async () => {
				const { getAllByTestId } = render(() => (
					<RadioGroup.Root disabled value="cats">
						<RadioGroup.Item data-testid="radio-root" value="cats">
							<RadioGroup.ItemInput />
							<RadioGroup.ItemControl data-testid="radio-control">
								<RadioGroup.ItemIndicator data-testid="radio-indicator" />
							</RadioGroup.ItemControl>
							<RadioGroup.ItemLabel data-testid="radio-label">
								Cats
							</RadioGroup.ItemLabel>
						</RadioGroup.Item>
					</RadioGroup.Root>
				));

				const elements = getAllByTestId(/^radio/);

				for (const el of elements) {
					expect(el).toHaveAttribute("data-disabled");
				}
			});

			it("should have 'data-disabled' attribute on single disabled radio", async () => {
				const { getAllByTestId } = render(() => (
					<RadioGroup.Root value="cats">
						<RadioGroup.Item data-testid="radio-root" value="cats" disabled>
							<RadioGroup.ItemInput />
							<RadioGroup.ItemControl data-testid="radio-control">
								<RadioGroup.ItemIndicator data-testid="radio-indicator" />
							</RadioGroup.ItemControl>
							<RadioGroup.ItemLabel data-testid="radio-label">
								Cats
							</RadioGroup.ItemLabel>
						</RadioGroup.Item>
					</RadioGroup.Root>
				));

				const elements = getAllByTestId(/^radio/);

				for (const el of elements) {
					expect(el).toHaveAttribute("data-disabled");
				}
			});

			it("should have 'data-checked' attribute on checked radio", async () => {
				const { getAllByTestId } = render(() => (
					<RadioGroup.Root value="cats">
						<RadioGroup.Item data-testid="radio-root" value="cats">
							<RadioGroup.ItemInput />
							<RadioGroup.ItemControl data-testid="radio-control">
								<RadioGroup.ItemIndicator data-testid="radio-indicator" />
							</RadioGroup.ItemControl>
							<RadioGroup.ItemLabel data-testid="radio-label">
								Cats
							</RadioGroup.ItemLabel>
						</RadioGroup.Item>
					</RadioGroup.Root>
				));

				const elements = getAllByTestId(/^radio/);

				for (const el of elements) {
					expect(el).toHaveAttribute("data-checked");
				}
			});
		});
	});
});

describe("RadioGroup indicator exit animation", () => {
	const animations = installAnimationsMock();

	const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

	it("should keep the indicator mounted until its exit animation finishes", async () => {
		const [value, setValue] = createSignal("cats");

		const { getByTestId, queryByTestId } = render(() => (
			<RadioGroup.Root value={value()}>
				<RadioGroup.Item value="cats">
					<RadioGroup.ItemInput />
					<RadioGroup.ItemControl>
						<RadioGroup.ItemIndicator data-testid="indicator" />
					</RadioGroup.ItemControl>
				</RadioGroup.Item>
				<RadioGroup.Item value="dogs">
					<RadioGroup.ItemInput />
				</RadioGroup.Item>
			</RadioGroup.Root>
		));

		const finish = animations.animate(getByTestId("indicator"));

		setValue("dogs");
		await wait();

		expect(queryByTestId("indicator")).toBeInTheDocument();

		finish();
		await wait();

		expect(queryByTestId("indicator")).not.toBeInTheDocument();
	});
});

describe("RadioGroup reactivity diagnostics", () => {
	it("renders the label as a span without correcting its tag name after mount", () => {
		const diagnostics = captureReactivityDiagnostics();

		try {
			const { getByText } = render(() => (
				<RadioGroup.Root>
					<RadioGroup.Label>Favorite pet</RadioGroup.Label>
					<RadioGroup.Item value="cats">
						<RadioGroup.ItemInput />
						<RadioGroup.ItemLabel>Cats</RadioGroup.ItemLabel>
					</RadioGroup.Item>
				</RadioGroup.Root>
			));
			flush();

			const label = getByText("Favorite pet");
			expect(label.tagName).toBe("SPAN");
			expect(label).not.toHaveAttribute("for");
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});
});

describe("RadioGroup function-spread props", () => {
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<RadioGroup.Root defaultValue="a" validationState="invalid" {...extra}>
					<RadioGroup.Label {...extra}>Label</RadioGroup.Label>
					<RadioGroup.Item value="a" {...extra}>
						<RadioGroup.ItemInput {...extra} />
						<RadioGroup.ItemControl {...extra}>
							<RadioGroup.ItemIndicator {...extra} />
						</RadioGroup.ItemControl>
						<RadioGroup.ItemLabel {...extra}>A</RadioGroup.ItemLabel>
						<RadioGroup.ItemDescription {...extra}>
							Item description
						</RadioGroup.ItemDescription>
					</RadioGroup.Item>
					<RadioGroup.Description {...extra}>
						Description
					</RadioGroup.Description>
					<RadioGroup.ErrorMessage {...extra}>Error</RadioGroup.ErrorMessage>
				</RadioGroup.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(10);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
