import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createEffect, createSignal, omit, untrack } from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useToastContext } from "./toast-context.tsx";
import { useToastRegionContext } from "./toast-region-context.tsx";

export interface ToastProgressFillOptions {}

export interface ToastProgressFillCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	style?: JSX.CSSProperties | string;
}

export interface ToastProgressFillRenderProps
	extends ToastProgressFillCommonProps {}

export type ToastProgressFillProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ToastProgressFillOptions &
	Partial<ToastProgressFillCommonProps<ElementOf<T>>>;

/**
 * The component that visually represents the toast remaining lifetime.
 * Used to visually show the fill of `Toast.ProgressTrack`.
 */
export function ToastProgressFill<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ToastProgressFillProps<T>>,
) {
	const rootContext = useToastRegionContext();
	const context = useToastContext();

	const others = omit(props as ToastProgressFillProps, "style");

	const [lifeTime, setLifeTime] = createSignal(100);
	let totalElapsedTime = 0;

	createEffect(
		() => [rootContext.isPaused(), context.isPersistent()] as const,
		([isPaused, isPersistent]) => {
			if (isPaused || isPersistent) return;

			const initialDuration = untrack(context.duration);
			if (!initialDuration) return;

			const interval = Math.max(16, Math.floor(initialDuration / 100));

			const intervalId = setInterval(() => {
				const duration = untrack(context.duration);
				if (!duration) return;

				const elapsedTime =
					Date.now() - untrack(context.closeTimerStartTime) + totalElapsedTime;

				const life = Math.trunc(100 - (elapsedTime / duration) * 100);
				setLifeTime(Math.max(0, life));
			}, interval);

			return () => {
				totalElapsedTime += Date.now() - untrack(context.closeTimerStartTime);
				clearInterval(intervalId);
			};
		},
	);

	return (
		<Polymorphic<ToastProgressFillRenderProps>
			as="div"
			style={combineStyle(
				{
					"--kb-toast-progress-fill-width": `${lifeTime()}%`,
				},
				props.style,
			)}
			{...others}
		/>
	);
}
