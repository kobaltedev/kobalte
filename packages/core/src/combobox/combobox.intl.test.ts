import { COMBOBOX_INTL_TRANSLATIONS } from "./combobox.intl";

describe("COMBOBOX_INTL_TRANSLATIONS", () => {
	describe("countAnnouncement", () => {
		it("announces a single option", () => {
			expect(COMBOBOX_INTL_TRANSLATIONS.countAnnouncement(1)).toBe(
				"one option available",
			);
		});

		it.each([0, 2, 3, 12])("announces %i options", (count) => {
			expect(COMBOBOX_INTL_TRANSLATIONS.countAnnouncement(count)).toBe(
				`${count} options available`,
			);
		});
	});
});
