import { callHandler } from "@kobalte/utils";
import { isDev, type JSX, type ValidComponent } from "@solidjs/web";
import {
	createEffect,
	flush,
	merge,
	omit,
	onSettled,
	type Ref,
	untrack,
} from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useCommandContext } from "./command-context.tsx";

export interface CommandInputOptions {}

export interface CommandInputCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	onInput: JSX.EventHandlerUnion<T, InputEvent>;
}

export interface CommandInputRenderProps extends CommandInputCommonProps {
	value: string;
	type: "text";
	role: "combobox";
	autocomplete: "off";
	autoCorrect: "off";
	spellcheck: "false";
	"aria-autocomplete": "list";
	"aria-expanded": "true";
	"aria-controls": string;
	"aria-labelledby": string | undefined;
	"aria-activedescendant": string | undefined;
}

export type CommandInputProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CommandInputOptions & Partial<CommandInputCommonProps<ElementOf<T>>>;

/**
 * The search input. Focus stays here while the highlighted item is driven
 * through `aria-activedescendant`.
 */
export function CommandInput<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, CommandInputProps<T>>,
) {
	const context = useCommandContext();

	const mergedProps = merge(
		{ id: context.generateId("input") },
		props as CommandInputProps,
	);

	const others = omit(mergedProps, "id", "ref", "onInput");

	if (isDev) {
		// Checked once mounted, so a label rendered after the input is seen.
		onSettled(() => {
			const p = props as Record<string, unknown>;

			if (
				!untrack(context.label) &&
				!untrack(() => p["aria-label"]) &&
				!untrack(() => p["aria-labelledby"])
			) {
				console.warn(
					"[kobalte]: `Command.Input` has no accessible name. Give `Command` a `label`, or `Command.Input` an `aria-label` or `aria-labelledby`.",
				);
			}
		});
	}

	createEffect(
		() => mergedProps.id,
		(id) => {
			if (id) {
				return context.registerInputId(id);
			}
		},
	);

	const onInput: JSX.EventHandlerUnion<HTMLElement, InputEvent> = (e) => {
		callHandler(e, mergedProps.onInput);

		const el = e.currentTarget as HTMLInputElement;

		context.setSearch(el.value);
		flush();

		// With a controlled `search` the owner may keep the previous value. The
		// signal then never changes, so Solid does not rewrite the DOM value:
		// put the committed value back so the input and the list agree.
		if (el.value !== context.search()) {
			el.value = context.search();
		}
	};

	return (
		<Polymorphic<CommandInputRenderProps>
			as="input"
			ref={untrack(() => mergedProps.ref)}
			id={mergedProps.id}
			value={context.search()}
			type="text"
			role="combobox"
			autocomplete="off"
			autoCorrect="off"
			spellcheck="false"
			aria-autocomplete="list"
			aria-expanded="true"
			aria-controls={context.listId()}
			aria-labelledby={context.label() ? context.labelId() : undefined}
			aria-activedescendant={context.selectedItemId()}
			onInput={onInput}
			{...others}
		/>
	);
}
