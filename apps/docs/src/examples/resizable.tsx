import { Resizable } from "@kobalte/core/resizable";
import style from "./resizable.module.css";

export function BasicExample() {
	return (
		<Resizable class={style.resizable}>
			<Resizable.Panel class={style.resizable__panel}>Left</Resizable.Panel>
			<Resizable.Handle
				class={style.resizable__handle}
				aria-label="Resize panels"
			/>
			<Resizable.Panel class={style.resizable__panel}>Right</Resizable.Panel>
		</Resizable>
	);
}

export function VerticalExample() {
	return (
		<Resizable orientation="vertical" class={style.resizable}>
			<Resizable.Panel class={style.resizable__panel}>Top</Resizable.Panel>
			<Resizable.Handle
				class={`${style.resizable__handle} ${style["resizable__handle--vertical"]}`}
				aria-label="Resize panels"
			/>
			<Resizable.Panel class={style.resizable__panel}>Bottom</Resizable.Panel>
		</Resizable>
	);
}

export function ThreePanelsExample() {
	return (
		<Resizable class={style.resizable}>
			<Resizable.Panel class={style.resizable__panel}>Left</Resizable.Panel>
			<Resizable.Handle
				aria-label="Resize left-center"
				class={style.resizable__handle}
			/>
			<Resizable.Panel class={style.resizable__panel}>Center</Resizable.Panel>
			<Resizable.Handle
				aria-label="Resize center-right"
				class={style.resizable__handle}
			/>
			<Resizable.Panel class={style.resizable__panel}>Right</Resizable.Panel>
		</Resizable>
	);
}

export function CollapsibleExample() {
	return (
		<Resizable class={style.resizable}>
			<Resizable.Panel
				collapsible
				collapsedSize={0}
				collapseThreshold={0.1}
				minSize={0.15}
				class={style.resizable__panel}
			>
				{(panel) => <span>{panel.collapsed ? "—" : "Sidebar"}</span>}
			</Resizable.Panel>
			<Resizable.Handle
				class={style.resizable__handle}
				aria-label="Resize sidebar"
			/>
			<Resizable.Panel class={style.resizable__panel}>Content</Resizable.Panel>
		</Resizable>
	);
}

export function MinMaxExample() {
	return (
		<Resizable class={style.resizable}>
			<Resizable.Panel
				minSize={0.2}
				maxSize={0.5}
				class={style.resizable__panel}
			>
				{() => "20% – 50%"}
			</Resizable.Panel>
			<Resizable.Handle
				class={style.resizable__handle}
				aria-label="Resize panels"
			/>
			<Resizable.Panel class={style.resizable__panel}>Flexible</Resizable.Panel>
		</Resizable>
	);
}

export function PixelSizesExample() {
	return (
		<Resizable class={style.resizable}>
			<Resizable.Panel
				initialSize="200px"
				minSize="120px"
				class={style.resizable__panel}
			>
				200px start
			</Resizable.Panel>
			<Resizable.Handle
				class={style.resizable__handle}
				aria-label="Resize panels"
			/>
			<Resizable.Panel initialSize="400px" class={style.resizable__panel}>
				400px start
			</Resizable.Panel>
		</Resizable>
	);
}

function Controls() {
	const ctx = Resizable.useContext();

	return (
		<div class={style.resizable__controls}>
			<button
				type="button"
				class={style.resizable__button}
				onClick={() => ctx.collapse(0)}
			>
				Collapse sidebar
			</button>
			<button
				type="button"
				class={style.resizable__button}
				onClick={() => ctx.expand(0)}
			>
				Expand sidebar
			</button>
			<button
				type="button"
				class={style.resizable__button}
				onClick={() => ctx.resize(0, 0.5)}
			>
				Equal split
			</button>
		</div>
	);
}

export function ContextExample() {
	return (
		<Resizable class={style.resizable}>
			<Resizable.Panel
				collapsible
				minSize={0.15}
				collapsedSize={0}
				collapseThreshold={0.05}
				class={style.resizable__panel}
			>
				Sidebar
			</Resizable.Panel>
			<Resizable.Handle class={style.resizable__handle} aria-label="Resize" />
			<Resizable.Panel class={style.resizable__panel}>
				<Controls />
			</Resizable.Panel>
		</Resizable>
	);
}

export function RenderPropExample() {
	return (
		<Resizable class={style.resizable}>
			{(root) => (
				<>
					<Resizable.Panel class={style.resizable__panel}>Left</Resizable.Panel>
					<Resizable.Handle
						class={style.resizable__handle}
						aria-label="Resize"
					/>
					<Resizable.Panel class={style.resizable__panel}>
						<button
							type="button"
							class={style.resizable__button}
							onClick={() => root.resize(0, 0.3)}
						>
							30 / 70
						</button>
					</Resizable.Panel>
				</>
			)}
		</Resizable>
	);
}

export function NestedExample() {
	return (
		<Resizable class={style.resizable}>
			<Resizable.Panel class={style.resizable__panel}>Left</Resizable.Panel>
			<Resizable.Handle
				class={style.resizable__handle}
				aria-label="Resize left-right"
			/>
			<Resizable.Panel class={style["resizable__panel--nested"]}>
				<Resizable class={style.resizable__nested} orientation="vertical">
					<Resizable.Panel class={style.resizable__panel}>
						Top-right
					</Resizable.Panel>
					<Resizable.Handle
						class={`${style.resizable__handle} ${style["resizable__handle--vertical"]}`}
						aria-label="Resize top-bottom"
					/>
					<Resizable.Panel class={style.resizable__panel}>
						Bottom-right
					</Resizable.Panel>
				</Resizable>
			</Resizable.Panel>
		</Resizable>
	);
}
