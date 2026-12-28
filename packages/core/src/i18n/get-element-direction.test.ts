import { describe, expect, it } from "vitest";
import { getElementDirection } from "./get-element-direction.ts";

describe("getElementDirection", () => {
	const tree = (html: string) => {
		const root = document.createElement("div");
		root.innerHTML = html;
		return root.querySelector("#target")!;
	};

	it("uses the dir attribute on the element", () => {
		expect(
			getElementDirection(tree('<div id="target" dir="rtl"></div>'), "ltr"),
		).toBe("rtl");
	});

	it("uses the nearest ancestor with a dir attribute", () => {
		const el = tree(
			'<div dir="rtl"><div dir="ltr"><span id="target"></span></div></div>',
		);
		expect(getElementDirection(el, "rtl")).toBe("ltr");
	});

	it("is case-insensitive", () => {
		expect(
			getElementDirection(
				tree('<div dir="RTL"><span id="target"></span></div>'),
				"ltr",
			),
		).toBe("rtl");
	});

	it("falls back without a dir attribute, for dir=auto, or without an element", () => {
		expect(getElementDirection(tree('<span id="target"></span>'), "rtl")).toBe(
			"rtl",
		);
		expect(
			getElementDirection(
				tree('<div dir="auto"><span id="target"></span></div>'),
				"rtl",
			),
		).toBe("rtl");
		expect(getElementDirection(undefined, "ltr")).toBe("ltr");
	});
});
