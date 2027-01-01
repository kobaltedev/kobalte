import { Dialog } from "@kobalte/core/dialog";
import { For } from "solid-js";
import { DIALOG_SIBLINGS } from "../../../shared/data.ts";

export function Dialog1000Siblings() {
	return (
		<div data-testid="dialog-scenario">
			<Dialog modal>
				<Dialog.Trigger class="btn" data-testid="dialog-trigger">
					Open Dialog
				</Dialog.Trigger>
				<Dialog.Portal>
					<Dialog.Overlay class="dialog-overlay" />
					<div class="dialog-positioner">
						<Dialog.Content class="dialog-content" data-testid="dialog-content">
							<Dialog.Title class="dialog-title">Benchmark Dialog</Dialog.Title>
							<Dialog.Description class="dialog-description">
								Confirm benchmark action.
							</Dialog.Description>
							<Dialog.CloseButton class="btn" data-testid="dialog-close">
								Close
							</Dialog.CloseButton>
						</Dialog.Content>
					</div>
				</Dialog.Portal>
			</Dialog>

			<div class="siblings-grid" data-testid="siblings-grid">
				<For each={DIALOG_SIBLINGS}>
					{(label) => <div class="sibling-cell">{label}</div>}
				</For>
			</div>
		</div>
	);
}
