import {
	Description,
	Dialog,
	DialogBackdrop,
	DialogPanel,
	DialogTitle,
} from "@headlessui/react";
import { useState } from "react";
import { DIALOG_SIBLINGS } from "../../../shared/data.ts";

// Owns the open state, so toggling it doesn't re-render the 1,000 siblings. The
// other libraries keep that state internally.
function BenchDialog() {
	const [open, setOpen] = useState(false);

	return (
		<>
			<button
				type="button"
				className="btn"
				data-testid="dialog-trigger"
				onClick={() => setOpen(true)}
			>
				Open Dialog
			</button>

			<Dialog open={open} onClose={setOpen} className="dialog-positioner">
				<DialogBackdrop className="dialog-overlay" />
				<DialogPanel className="dialog-content" data-testid="dialog-content">
					<DialogTitle className="dialog-title">Benchmark Dialog</DialogTitle>
					<Description className="dialog-description">
						Confirm benchmark action.
					</Description>
					<button
						type="button"
						className="btn"
						data-testid="dialog-close"
						onClick={() => setOpen(false)}
					>
						Close
					</button>
				</DialogPanel>
			</Dialog>
		</>
	);
}

export function Dialog1000Siblings() {
	return (
		<div data-testid="dialog-scenario">
			<BenchDialog />

			<div className="siblings-grid" data-testid="siblings-grid">
				{DIALOG_SIBLINGS.map((label) => (
					<div key={label} className="sibling-cell">
						{label}
					</div>
				))}
			</div>
		</div>
	);
}
