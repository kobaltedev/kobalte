import type { JSX, ValidComponent } from "@solidjs/web";
import {
	children,
	createEffect,
	createUniqueId,
	merge,
	omit,
	type Ref,
	Show,
	untrack,
} from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	CommandGroupContext,
	type CommandGroupContextValue,
	useCommandContext,
} from "./command-context.tsx";

export interface CommandGroupOptions {
	/** The heading of the group, used as its accessible label. */
	heading?: JSX.Element;

	/** A value for the group, exposed as `data-value`. */
	value?: string;

	/** Whether the group and its items are always rendered, regardless of filtering. */
	forceMount?: boolean;
}

export interface CommandGroupCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	children: JSX.Element;
}

export interface CommandGroupRenderProps extends CommandGroupCommonProps {
	role: "presentation";
	hidden: boolean | undefined;
	"data-value": string | undefined;
	"data-kb-command-group": "";
}

export type CommandGroupProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CommandGroupOptions & Partial<CommandGroupCommonProps<ElementOf<T>>>;

/**
 * Groups items under an optional heading. The group is hidden (with the
 * `hidden` attribute) while none of its items match the search.
 */
export function CommandGroup<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CommandGroupProps<T>>,
) {
	const context = useCommandContext();

	const defaultId = context.generateId(`group-${createUniqueId()}`);

	const mergedProps = merge({ id: defaultId }, props as CommandGroupProps);

	const others = omit(
		mergedProps,
		"id",
		"ref",
		"heading",
		"value",
		"forceMount",
		"children",
	);

	const id = () => mergedProps.id ?? defaultId;
	const heading = children(() => mergedProps.heading);
	const hasHeading = () => heading.toArray().length > 0;
	const headingId = () => `${id()}-heading`;

	createEffect(id, (id) => context.registerGroup(id));

	const isVisible = () =>
		(mergedProps.forceMount ?? false) ||
		!context.isFiltering() ||
		!context.isMounted() ||
		context.isGroupVisible(id());

	const groupContext: CommandGroupContextValue = {
		id,
		forceMount: () => mergedProps.forceMount ?? false,
	};

	return (
		<Polymorphic<CommandGroupRenderProps>
			as="div"
			ref={untrack(() => mergedProps.ref)}
			id={id()}
			role="presentation"
			hidden={isVisible() ? undefined : true}
			data-value={mergedProps.value}
			data-kb-command-group=""
			{...others}
		>
			<Show when={hasHeading()}>
				<div
					aria-hidden="true"
					id={headingId()}
					data-kb-command-group-heading=""
				>
					{heading()}
				</div>
			</Show>
			{/* biome-ignore lint/a11y/useSemanticElements: listbox option group */}
			<div
				role="group"
				aria-labelledby={hasHeading() ? headingId() : undefined}
				data-kb-command-group-items=""
			>
				<CommandGroupContext value={groupContext}>
					{mergedProps.children}
				</CommandGroupContext>
			</div>
		</Polymorphic>
	);
}
