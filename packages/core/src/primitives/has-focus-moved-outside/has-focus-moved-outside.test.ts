import { hasFocusMovedOutside } from "./has-focus-moved-outside.ts";

describe("hasFocusMovedOutside", () => {
	afterEach(() => {
		document.body.innerHTML = "";
	});

	it("finds focus inside a connected nested shadow-DOM container when content is gone", () => {
		const host = document.createElement("div");
		document.body.append(host);
		const shadow = host.attachShadow({ mode: "open" });

		const submenu = document.createElement("div");
		const item = document.createElement("button");
		submenu.append(item);
		shadow.append(submenu);
		item.focus();

		expect(hasFocusMovedOutside(undefined, [submenu])).toBe(false);

		const outside = document.createElement("button");
		shadow.append(outside);
		outside.focus();

		expect(hasFocusMovedOutside(undefined, [submenu])).toBe(true);
	});
});
