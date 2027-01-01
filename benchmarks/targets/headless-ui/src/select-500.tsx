import {
	Listbox,
	ListboxButton,
	ListboxOption,
	ListboxOptions,
} from "@headlessui/react";
import { useState } from "react";
import { SELECT_OPTIONS, type SelectOption } from "../../../shared/data.ts";

export function Select500() {
	const [selected, setSelected] = useState<SelectOption | null>(null);

	return (
		<div data-testid="select-scenario">
			<Listbox value={selected} onChange={setSelected}>
				<ListboxButton
					className="select-trigger"
					aria-label="Choose option"
					data-testid="select-trigger"
				>
					{selected ? selected.label : "Pick an option"}
				</ListboxButton>
				<ListboxOptions
					anchor="bottom start"
					className="select-content select-listbox"
				>
					{SELECT_OPTIONS.map((opt) => (
						<ListboxOption key={opt.value} value={opt} className="select-item">
							{opt.label}
						</ListboxOption>
					))}
				</ListboxOptions>
			</Listbox>
		</div>
	);
}
