import {
	getDeepActiveElement,
	getFocusReturnTarget,
	setFocusReturnTarget,
} from "./focus-return-target.ts";

describe("focusReturnTarget", () => {
	afterEach(() => {
		document.body.innerHTML = "";
	});

	it("crosses shadow root boundaries when looking up a return target", () => {
		const trigger = document.createElement("button");
		const menu = document.createElement("div");
		const customItem = document.createElement("div");
		const shadow = customItem.attachShadow({ mode: "open" });
		const innerButton = document.createElement("button");

		shadow.append(innerButton);
		menu.append(customItem);
		document.body.append(trigger, menu);

		setFocusReturnTarget(menu, () => trigger);
		innerButton.focus();

		const active = getDeepActiveElement(document);
		expect(active).toBe(innerButton);
		expect(getFocusReturnTarget(active)).toBe(trigger);
	});
});
