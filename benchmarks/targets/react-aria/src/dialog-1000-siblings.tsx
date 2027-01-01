import {
	Button,
	Dialog,
	DialogTrigger,
	Heading,
	Modal,
	ModalOverlay,
} from "react-aria-components";
import { DIALOG_SIBLINGS } from "../../../shared/data.ts";

export function Dialog1000Siblings() {
	return (
		<div data-testid="dialog-scenario">
			<DialogTrigger>
				<Button className="btn" data-testid="dialog-trigger">
					Open Dialog
				</Button>
				<ModalOverlay
					isDismissable
					className="dialog-overlay dialog-positioner"
				>
					<Modal className="dialog-content">
						<Dialog
							data-testid="dialog-content"
							aria-describedby="dialog-description"
						>
							{({ close }) => (
								<>
									<Heading slot="title" className="dialog-title">
										Benchmark Dialog
									</Heading>
									<p id="dialog-description" className="dialog-description">
										Confirm benchmark action.
									</p>
									<Button
										className="btn"
										data-testid="dialog-close"
										onPress={close}
									>
										Close
									</Button>
								</>
							)}
						</Dialog>
					</Modal>
				</ModalOverlay>
			</DialogTrigger>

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
