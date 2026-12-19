import { installPointerEvent } from "@kobalte/tests";
import { render } from "@solidjs/testing-library";
import { createSignal, flush, Show } from "solid-js";

import * as Checkbox from "../checkbox/index.tsx";
import * as Field from "../field/index.tsx";
import * as FileField from "../file-field/index.tsx";
import * as Select from "../select/index.tsx";
import * as TextField from "../text-field/index.tsx";
import * as Fieldset from "./index.tsx";

function NestedControls() {
	return (
		<>
			<TextField.Root data-testid="text-field">
				<TextField.Label>Name</TextField.Label>
				<TextField.Input data-testid="text-field-input" />
			</TextField.Root>
			<Checkbox.Root data-testid="checkbox">
				<Checkbox.Input data-testid="checkbox-input" />
				<Checkbox.Label>Subscribe</Checkbox.Label>
			</Checkbox.Root>
			<Select.Root
				options={["One", "Two"]}
				placeholder="Pick one"
				itemComponent={(props) => (
					<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
				)}
			>
				<Select.Label>Number</Select.Label>
				<Select.Trigger data-testid="select-trigger">
					<Select.Value<string>>
						{(state) => state.selectedOption()}
					</Select.Value>
				</Select.Trigger>
			</Select.Root>
			<Field.Root data-testid="field">
				<Field.Label>Native</Field.Label>
				<Field.Control data-testid="field-control" />
			</Field.Root>
		</>
	);
}

describe("Fieldset", () => {
	installPointerEvent();

	it("renders a native fieldset with a legend", () => {
		const { getByRole, getByText } = render(() => (
			<Fieldset.Root>
				<Fieldset.Legend>Shipping</Fieldset.Legend>
			</Fieldset.Root>
		));

		const fieldset = getByRole("group");
		const legend = getByText("Shipping");

		expect(fieldset.tagName).toBe("FIELDSET");
		expect(fieldset).not.toHaveAttribute("role");
		expect(fieldset).not.toHaveAttribute("aria-labelledby");
		expect(legend.tagName).toBe("LEGEND");
		expect(legend.id).toBe(`${fieldset.id}-legend`);
		expect(getByRole("group", { name: "Shipping" })).toBe(fieldset);
	});

	it("uses a custom id", () => {
		const { getByRole } = render(() => (
			<Fieldset.Root id="shipping">
				<Fieldset.Legend>Shipping</Fieldset.Legend>
			</Fieldset.Root>
		));

		expect(getByRole("group").id).toBe("shipping");
	});

	it("is disabled when the disabled prop is set", () => {
		const { getByRole, getByText } = render(() => (
			<Fieldset.Root disabled>
				<Fieldset.Legend>Shipping</Fieldset.Legend>
			</Fieldset.Root>
		));

		const fieldset = getByRole("group");

		expect(fieldset).toBeDisabled();
		expect(fieldset).toHaveAttribute("data-disabled");
		expect(getByText("Shipping")).toHaveAttribute("data-disabled");
	});

	it("propagates disabled to nested TextField, Checkbox, Select and Field", () => {
		const { getByTestId } = render(() => (
			<Fieldset.Root disabled>
				<Fieldset.Legend>Profile</Fieldset.Legend>
				<NestedControls />
			</Fieldset.Root>
		));

		expect(getByTestId("text-field")).toHaveAttribute("data-disabled");
		expect(getByTestId("text-field-input")).toHaveAttribute("disabled");
		expect(getByTestId("text-field-input")).toHaveAttribute(
			"aria-disabled",
			"true",
		);

		expect(getByTestId("checkbox")).toHaveAttribute("data-disabled");
		expect(getByTestId("checkbox-input")).toHaveAttribute("disabled");

		expect(getByTestId("select-trigger")).toHaveAttribute("disabled");
		expect(getByTestId("select-trigger")).toHaveAttribute("data-disabled");

		expect(getByTestId("field")).toHaveAttribute("data-disabled");
		expect(getByTestId("field-control")).toHaveAttribute("disabled");
	});

	it("leaves nested controls enabled when the fieldset is enabled", () => {
		const { getByTestId } = render(() => (
			<Fieldset.Root>
				<NestedControls />
			</Fieldset.Root>
		));

		expect(getByTestId("text-field")).not.toHaveAttribute("data-disabled");
		expect(getByTestId("text-field-input")).not.toHaveAttribute("disabled");
		expect(getByTestId("checkbox")).not.toHaveAttribute("data-disabled");
		expect(getByTestId("checkbox-input")).not.toHaveAttribute("disabled");
		expect(getByTestId("select-trigger")).not.toHaveAttribute("disabled");
		expect(getByTestId("field-control")).not.toHaveAttribute("disabled");
	});

	it("keeps a control's own disabled prop inside an enabled fieldset", () => {
		const { getByTestId } = render(() => (
			<Fieldset.Root>
				<TextField.Root disabled>
					<TextField.Input data-testid="input" />
				</TextField.Root>
			</Fieldset.Root>
		));

		expect(getByTestId("input")).toHaveAttribute("disabled");
	});

	it("updates nested controls when disabled changes", () => {
		const [disabled, setDisabled] = createSignal(false);

		const { getByTestId } = render(() => (
			<Fieldset.Root disabled={disabled()} data-testid="fieldset">
				<NestedControls />
			</Fieldset.Root>
		));

		const fieldset = getByTestId("fieldset");

		expect(fieldset).not.toBeDisabled();
		expect(getByTestId("text-field-input")).not.toHaveAttribute("disabled");
		expect(getByTestId("checkbox-input")).not.toHaveAttribute("disabled");
		expect(getByTestId("select-trigger")).not.toHaveAttribute("disabled");

		setDisabled(true);
		flush();

		expect(fieldset).toBeDisabled();
		expect(getByTestId("text-field-input")).toHaveAttribute("disabled");
		expect(getByTestId("checkbox-input")).toHaveAttribute("disabled");
		expect(getByTestId("select-trigger")).toHaveAttribute("disabled");

		setDisabled(false);
		flush();

		expect(fieldset).not.toBeDisabled();
		expect(getByTestId("text-field-input")).not.toHaveAttribute("disabled");
		expect(getByTestId("checkbox-input")).not.toHaveAttribute("disabled");
		expect(getByTestId("select-trigger")).not.toHaveAttribute("disabled");
	});

	it("disables a nested FileField", () => {
		const { getByTestId } = render(() => (
			<Fieldset.Root disabled>
				<FileField.Root data-testid="root">
					<FileField.Dropzone data-testid="dropzone">
						<FileField.Trigger data-testid="trigger">Choose</FileField.Trigger>
					</FileField.Dropzone>
					<FileField.HiddenInput />
				</FileField.Root>
				<FileField.Root>
					<FileField.Dropzone
						data-testid="button-dropzone"
						role="button"
						tabindex="0"
						aria-label="Upload files"
					/>
					<FileField.HiddenInput />
				</FileField.Root>
			</Fieldset.Root>
		));

		expect(getByTestId("root")).toHaveAttribute("data-disabled");
		expect(getByTestId("trigger")).toHaveAttribute("disabled");
		// A plain drop region has no role, so it carries no aria-disabled (#809).
		expect(getByTestId("dropzone")).not.toHaveAttribute("aria-disabled");
		// A dropzone that opts into role="button" reports the inherited state.
		expect(getByTestId("button-dropzone")).toHaveAttribute(
			"aria-disabled",
			"true",
		);
	});

	describe("nested fieldsets", () => {
		it("disables an inner fieldset and its controls when the outer one is disabled", () => {
			const { getByTestId } = render(() => (
				<Fieldset.Root disabled data-testid="outer">
					<Fieldset.Root data-testid="inner">
						<TextField.Root>
							<TextField.Input data-testid="input" />
						</TextField.Root>
					</Fieldset.Root>
				</Fieldset.Root>
			));

			expect(getByTestId("outer")).toBeDisabled();
			expect(getByTestId("inner")).toHaveAttribute("disabled");
			expect(getByTestId("inner")).toHaveAttribute("data-disabled");
			expect(getByTestId("input")).toHaveAttribute("disabled");
		});

		it("disables only the inner subtree when the inner fieldset is disabled", () => {
			const { getByTestId } = render(() => (
				<Fieldset.Root data-testid="outer">
					<TextField.Root>
						<TextField.Input data-testid="outer-input" />
					</TextField.Root>
					<Fieldset.Root disabled data-testid="inner">
						<TextField.Root>
							<TextField.Input data-testid="inner-input" />
						</TextField.Root>
					</Fieldset.Root>
				</Fieldset.Root>
			));

			expect(getByTestId("outer")).not.toHaveAttribute("disabled");
			expect(getByTestId("outer")).not.toHaveAttribute("data-disabled");
			expect(getByTestId("outer-input")).not.toHaveAttribute("disabled");
			expect(getByTestId("inner")).toHaveAttribute("disabled");
			expect(getByTestId("inner-input")).toHaveAttribute("disabled");
		});

		it("ORs the outer and inner disabled states reactively", () => {
			const [outer, setOuter] = createSignal(false);
			const [inner, setInner] = createSignal(false);

			const { getByTestId } = render(() => (
				<Fieldset.Root disabled={outer()}>
					<Fieldset.Root disabled={inner()} data-testid="inner">
						<Checkbox.Root>
							<Checkbox.Input data-testid="input" />
						</Checkbox.Root>
					</Fieldset.Root>
				</Fieldset.Root>
			));

			const input = getByTestId("input");

			expect(input).not.toHaveAttribute("disabled");

			setOuter(true);
			flush();
			expect(input).toHaveAttribute("disabled");
			expect(getByTestId("inner")).toHaveAttribute("data-disabled");

			setInner(true);
			flush();
			expect(input).toHaveAttribute("disabled");

			setOuter(false);
			flush();
			expect(input).toHaveAttribute("disabled");

			setInner(false);
			flush();
			expect(input).not.toHaveAttribute("disabled");
			expect(getByTestId("inner")).not.toHaveAttribute("data-disabled");
		});
	});

	it("describes the fieldset with its description and error message", () => {
		const { getByRole, getByText } = render(() => (
			<Fieldset.Root validationState="invalid">
				<Fieldset.Legend>Shipping</Fieldset.Legend>
				<Fieldset.Description>Where should we send it?</Fieldset.Description>
				<Fieldset.ErrorMessage>An address is required.</Fieldset.ErrorMessage>
			</Fieldset.Root>
		));

		const fieldset = getByRole("group");
		const description = getByText("Where should we send it?");
		const errorMessage = getByText("An address is required.");

		expect(fieldset).toHaveAttribute("data-invalid");
		expect(fieldset).toHaveAttribute(
			"aria-describedby",
			`${description.id} ${errorMessage.id}`,
		);
	});

	it("does not render the error message when valid", () => {
		const { getByRole, queryByText } = render(() => (
			<Fieldset.Root>
				<Fieldset.Description>Where should we send it?</Fieldset.Description>
				<Fieldset.ErrorMessage>An address is required.</Fieldset.ErrorMessage>
			</Fieldset.Root>
		));

		expect(queryByText("An address is required.")).toBeNull();
		expect(getByRole("group").getAttribute("aria-describedby")).not.toContain(
			"error-message",
		);
	});

	it("uses role group and aria-disabled when rendered as another element", () => {
		const { getByTestId } = render(() => (
			<Fieldset.Root as="div" disabled data-testid="fieldset">
				<TextField.Root>
					<TextField.Input data-testid="input" />
				</TextField.Root>
			</Fieldset.Root>
		));

		const fieldset = getByTestId("fieldset");

		expect(fieldset.tagName).toBe("DIV");
		expect(fieldset).toHaveAttribute("role", "group");
		expect(fieldset).toHaveAttribute("aria-disabled", "true");
		expect(fieldset).not.toHaveAttribute("disabled");
		expect(fieldset).not.toHaveAttribute("aria-labelledby");
		expect(getByTestId("input")).toHaveAttribute("disabled");
	});

	describe("non-native element legend association", () => {
		it("links Fieldset.Legend via aria-labelledby when rendered as a non-native element", () => {
			const { getByRole, getByText } = render(() => (
				<Fieldset.Root as="div" id="shipping">
					<Fieldset.Legend as="div">Shipping</Fieldset.Legend>
				</Fieldset.Root>
			));

			const group = getByRole("group", { name: "Shipping" });
			const legend = getByText("Shipping");

			expect(group.tagName).toBe("DIV");
			expect(group).toHaveAttribute("aria-labelledby", legend.id);
			expect(legend.id).toBe("shipping-legend");
		});

		it("tracks custom and changing legend ids", () => {
			const [legendId, setLegendId] = createSignal("custom-legend");

			const { getByRole } = render(() => (
				<Fieldset.Root as="div">
					<Fieldset.Legend id={legendId()}>Shipping</Fieldset.Legend>
				</Fieldset.Root>
			));
			flush();

			const group = getByRole("group");
			expect(group).toHaveAttribute("aria-labelledby", "custom-legend");

			setLegendId("updated-legend");
			flush();

			expect(group).toHaveAttribute("aria-labelledby", "updated-legend");
		});

		it("clears aria-labelledby when Fieldset.Legend unmounts and restores on remount", () => {
			const [showLegend, setShowLegend] = createSignal(true);

			const { getByRole } = render(() => (
				<Fieldset.Root as="div" id="shipping">
					<Show when={showLegend()}>
						<Fieldset.Legend>Shipping</Fieldset.Legend>
					</Show>
				</Fieldset.Root>
			));
			flush();

			const group = getByRole("group");
			expect(group).toHaveAttribute("aria-labelledby", "shipping-legend");

			setShowLegend(false);
			flush();

			expect(group).not.toHaveAttribute("aria-labelledby");

			setShowLegend(true);
			flush();

			expect(group).toHaveAttribute("aria-labelledby", "shipping-legend");
		});

		it("combines user aria-labelledby with Fieldset.Legend", () => {
			const { getByRole, getByText } = render(() => (
				<Fieldset.Root as="div" aria-labelledby="extra">
					<Fieldset.Legend>Shipping</Fieldset.Legend>
				</Fieldset.Root>
			));
			flush();

			const group = getByRole("group");
			const legend = getByText("Shipping");

			expect(group).toHaveAttribute("aria-labelledby", `extra ${legend.id}`);
		});

		it("respects aria-label without Fieldset.Legend and combines when both are present", () => {
			const [showLegend, setShowLegend] = createSignal(false);

			const { getByRole } = render(() => (
				<Fieldset.Root as="div" id="shipping" aria-label="Shipping details">
					<Show when={showLegend()}>
						<Fieldset.Legend>Shipping</Fieldset.Legend>
					</Show>
				</Fieldset.Root>
			));
			flush();

			const group = getByRole("group", { name: "Shipping details" });
			expect(group).toHaveAttribute("aria-label", "Shipping details");
			expect(group).not.toHaveAttribute("aria-labelledby");

			setShowLegend(true);
			flush();

			expect(group).toHaveAttribute(
				"aria-labelledby",
				"shipping-legend shipping",
			);
		});

		it("keeps nested non-native fieldset legends scoped to their own root", () => {
			const { getByTestId } = render(() => (
				<Fieldset.Root as="div" id="outer" data-testid="outer">
					<Fieldset.Legend>Outer</Fieldset.Legend>
					<Fieldset.Root as="div" id="inner" data-testid="inner">
						<Fieldset.Legend>Inner</Fieldset.Legend>
					</Fieldset.Root>
				</Fieldset.Root>
			));
			flush();

			expect(getByTestId("outer")).toHaveAttribute(
				"aria-labelledby",
				"outer-legend",
			);
			expect(getByTestId("inner")).toHaveAttribute(
				"aria-labelledby",
				"inner-legend",
			);
		});
	});
});
