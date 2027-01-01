import { Dialog } from "radix-ui";
import { DIALOG_SIBLINGS } from "../../../shared/data.ts";

export function Dialog1000Siblings() {
	return (
		<div data-testid="dialog-scenario">
			<Dialog.Root modal>
				<Dialog.Trigger className="btn" data-testid="dialog-trigger">
					Open Dialog
				</Dialog.Trigger>
				<Dialog.Portal>
					<Dialog.Overlay className="dialog-overlay" />
					<Dialog.Content
						className="dialog-content"
						data-testid="dialog-content"
					>
						<Dialog.Title className="dialog-title">
							Benchmark Dialog
						</Dialog.Title>
						<Dialog.Description className="dialog-description">
							Confirm benchmark action.
						</Dialog.Description>
						<Dialog.Close className="btn" data-testid="dialog-close">
							Close
						</Dialog.Close>
					</Dialog.Content>
				</Dialog.Portal>
			</Dialog.Root>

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
