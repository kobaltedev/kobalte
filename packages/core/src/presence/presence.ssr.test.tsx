import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Presence from ".";

describe("Presence (SSR)", () => {
	it("renders its children when present and omits them when not", () => {
		const shown = renderToString(() => (
			<Presence.Root present>
				<div>Visible content</div>
			</Presence.Root>
		));
		const hidden = renderToString(() => (
			<Presence.Root present={false}>
				<div>Hidden content</div>
			</Presence.Root>
		));

		expect(shown).toContain("Visible content");
		expect(hidden).not.toContain("Hidden content");
	});

	it("passes settled initial state to a render function when present", () => {
		const html = renderToString(() => (
			<Presence.Root present transitionDuration={200}>
				{(state) => (
					<div
						data-visible={state.isVisible() ? "" : undefined}
						data-entering={state.isEntering() ? "" : undefined}
						data-exiting={state.isExiting() ? "" : undefined}
					>
						Panel
					</div>
				)}
			</Presence.Root>
		));

		expect(html).toContain("Panel");
		expect(html).toContain('data-visible=""');
		expect(html).not.toContain("data-entering");
		expect(html).not.toContain("data-exiting");
	});

	it("does not invoke the render function when not present", () => {
		let called = false;
		const html = renderToString(() => (
			<Presence.Root present={false} transitionDuration={200}>
				{() => {
					called = true;
					return <div>Panel</div>;
				}}
			</Presence.Root>
		));

		expect(called).toBe(false);
		expect(html).not.toContain("Panel");
	});
});
