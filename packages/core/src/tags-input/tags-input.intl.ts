export const TAGS_INPUT_INTL_TRANSLATIONS = {
	// Announced to screen readers when a tag is added.
	tagAdded: (value: string) => `Added tag ${value}`,
	// Announced to screen readers when several tags are added at once (paste, delimiter).
	tagsAdded: (values: string[]) =>
		values.length === 1
			? `Added tag ${values[0]}`
			: `Added ${values.length} tags`,
	// Announced to screen readers when a tag enters edit mode.
	tagEdited: (value: string) =>
		`Editing tag ${value}. Press enter to save or escape to cancel.`,
	// Announced to screen readers when an edited tag is saved.
	tagUpdated: (value: string) => `Tag updated to ${value}`,
	// Announced to screen readers when a tag is removed.
	tagDeleted: (value: string) => `Removed tag ${value}`,
	// Announced to screen readers when every tag is removed.
	tagsCleared: "All tags removed",
	// Default `aria-label` of TagsInput.ItemDeleteTrigger.
	deleteTagTriggerLabel: (value: string) => `Delete tag ${value}`,
	// Default `aria-label` of TagsInput.ItemInput, the field editing a tag.
	editTagInputLabel: (value: string) => `Edit tag ${value}`,
	// Default `aria-label` of TagsInput.ClearTrigger.
	clearTriggerLabel: "Clear all tags",
};

export type TagsInputIntlTranslations = typeof TAGS_INPUT_INTL_TRANSLATIONS;
