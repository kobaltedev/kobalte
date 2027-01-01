/*
 * Portions of this file are based on code from corvu.
 * MIT Licensed, Copyright (c) 2024 Jasmin Noetzli.
 *
 * Credits to the corvu team:
 * https://github.com/corvudev/corvu/tree/main/packages/drawer
 */

import { createControllableSignal } from "@solid-primitives/controlled-signal";
import {
	createEffect,
	createMemo,
	createSignal,
	omit,
	type ParentProps,
	type Setter,
	untrack,
} from "solid-js";
import { DialogRoot, type DialogRootOptions } from "../dialog/dialog-root.tsx";
import { createDisclosureState } from "../primitives/create-disclosure-state/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	DrawerContext,
	type DrawerContextValue,
	DrawerInternalContext,
	type DrawerInternalContextValue,
	type DrawerTransitionState,
} from "./drawer-context.tsx";
import {
	afterPaint,
	type DrawerSide,
	type DrawerSize,
	resolveSnapPoint,
} from "./drawer-lib.ts";

export interface DrawerRootOptions
	extends Omit<DialogRootOptions, "forceMount"> {
	/**
	 * Side of the viewport the drawer appears from.
	 * @defaultValue "bottom"
	 */
	side?: DrawerSide;

	/**
	 * Snap points the drawer can settle at. Each value is either a fraction
	 * of the drawer size (0–1) or a pixel string like `"200px"`.
	 * `0` = fully closed, `1` = fully open.
	 * @defaultValue `[0, 1]`
	 */
	snapPoints?: DrawerSize[];

	/**
	 * Custom break points between snap points. Length must equal
	 * `snapPoints.length - 1`. Pass `null` to keep the default midpoint.
	 */
	breakPoints?: (DrawerSize | null)[];

	/**
	 * Snap point to use when the drawer first opens.
	 * @defaultValue `1`
	 */
	defaultSnapPoint?: DrawerSize;

	/** Controlled active snap point. */
	activeSnapPoint?: DrawerSize;

	/** Fired when the active snap point changes. */
	onActiveSnapPointChange?: (snapPoint: DrawerSize) => void;

	/**
	 * Damping function applied when the user drags past the last snap point.
	 * @defaultValue `(d) => 6 * Math.log(d + 1)`
	 */
	dampFunction?: (distance: number) => number;

	/**
	 * Velocity modifier used to determine the target snap point on release.
	 * @defaultValue velocity = distance / time, clamped to 1 when |v| < 1
	 */
	velocityFunction?: (distance: number, time: number) => number;

	/**
	 * Milliseconds after which the cached drag distance resets for velocity.
	 * @defaultValue `200`
	 */
	velocityCacheReset?: number;

	/**
	 * Whether high-velocity drags can skip intermediate snap points.
	 * @defaultValue `true`
	 */
	allowSkippingSnapPoints?: boolean;

	/**
	 * Whether to prevent drawer drag from conflicting with scrollable children.
	 * @defaultValue `true`
	 */
	handleScrollableElements?: boolean;
}

export interface DrawerRootProps extends ParentProps<DrawerRootOptions> {}

/**
 * A panel that slides in from the edge of the screen with drag-to-dismiss
 * and snap-point support. All `Dialog.Root` props are also accepted.
 *
 * **Credit:** Snap-point architecture and drag math are adapted from
 * [corvu/drawer](https://github.com/corvudev/corvu/tree/main/packages/drawer)
 * by Jasmin Noetzli (MIT).
 */
export function DrawerRoot(props: DrawerRootProps) {
	const mergedProps = mergeDefaults(
		{
			side: "bottom" as DrawerSide,
			snapPoints: [0, 1] as DrawerSize[],
			breakPoints: [null] as (DrawerSize | null)[],
			defaultSnapPoint: 1 as DrawerSize,
			dampFunction: (d: number) => 6 * Math.log(d + 1),
			velocityFunction: (d: number, t: number) => {
				const v = d / t;
				return v < 1 && v > -1 ? 1 : v;
			},
			velocityCacheReset: 200,
			allowSkippingSnapPoints: true,
			handleScrollableElements: true,
			modal: true,
		},
		props as DrawerRootOptions & { children: any },
	);

	// Logical open state — what the user controls via props / trigger clicks.
	const disclosure = createDisclosureState({
		open: () => mergedProps.open,
		defaultOpen: () => mergedProps.defaultOpen,
		onOpenChange: (isOpen) => mergedProps.onOpenChange?.(isOpen),
	});

	// Stays `true` during the closing animation so the content remains mounted
	// until the slide-out finishes. The dialog itself closes right away, so the
	// page is interactive again while the drawer slides out.
	const initiallyOpen = untrack(() => disclosure.isOpen());
	const [transitionAwareOpen, setTransitionAwareOpen] =
		createSignal(initiallyOpen);

	// Derived so the dialog's closed state, the "closing" state and the target
	// position all change in the same flush.
	const isClosing = () => transitionAwareOpen() && !disclosure.isOpen();

	// Active snap point — controllable, default = fully open (1) if initially open.
	const [activeSnapPoint, _setActiveSnapPointRaw] =
		createControllableSignal<DrawerSize>({
			value: () => mergedProps.activeSnapPoint,
			defaultValue: () =>
				initiallyOpen ? (mergedProps.defaultSnapPoint ?? 1) : 0,
			onChange: (snapPoint) => mergedProps.onActiveSnapPointChange?.(snapPoint),
		});

	const setActiveSnapPoint = (sp: DrawerSize) =>
		_setActiveSnapPointRaw(sp as any);

	const [isDragging, setIsDragging] = createSignal(false);
	const [baseTransitionState, setTransitionState] =
		createSignal<DrawerTransitionState>(null);
	const transitionState = (): DrawerTransitionState =>
		isClosing() ? "closing" : baseTransitionState();

	// translateDrag: non-null only while user is dragging. Overrides activeSnapPoint.
	const [translateDrag, setTranslateDrag] = createSignal<number | null>(null);

	// Drawer's measured size in px (set by DrawerContent via ResizeObserver).
	const [drawerSize, setDrawerSize] = createSignal(0);

	const resolvedSnapPoints = createMemo(() =>
		mergedProps.snapPoints.map((sp, i) =>
			resolveSnapPoint(sp, drawerSize(), i, mergedProps.breakPoints),
		),
	);

	const resolvedActive = createMemo(() =>
		resolveSnapPoint(isClosing() ? 0 : (activeSnapPoint() ?? 0), drawerSize()),
	);

	// During drag: translateDrag wins. Otherwise tracks activeSnapPoint.
	const translate = createMemo(
		() => translateDrag() ?? resolvedActive().offset,
	);

	const openPercentage = createMemo(() => {
		const size = drawerSize();
		return size === 0 ? 0 : (size - translate()) / size;
	});

	// Called by DrawerContent's onTransitionEnd when the closing animation finishes.
	const closeDrawer = () => {
		setTransitionAwareOpen(false);
		setTransitionState(null);
	};

	// State machine: react to logical open-state changes.
	// Skip the very first apply (we already set the correct initial state above).
	let isFirstApply = true;
	createEffect(
		() => disclosure.isOpen(),
		(isOpen) => {
			if (isFirstApply) {
				isFirstApply = false;
				return;
			}
			if (isOpen) {
				// Still mounted when reopened while sliding out: the drawer then turns
				// around from its current position.
				if (!untrack(transitionAwareOpen)) {
					setActiveSnapPoint(0); // position off-screen before mounting
					setTransitionAwareOpen(true);
				}
				afterPaint(() => {
					if (!disclosure.isOpen()) return;
					setTransitionState("opening");
					setActiveSnapPoint(mergedProps.defaultSnapPoint ?? 1);
				});
			} else {
				// Animate out, then unmount via closeDrawer() in onTransitionEnd.
				// `isClosing` hides this state until the drawer is reopened, so its CSS
				// transition stays enabled when it turns around.
				// After a drag to dismiss the drawer is already unmounting, so it slides
				// the rest of the way in the actual closing state.
				setTransitionState(
					untrack(transitionAwareOpen) ? "opening" : "closing",
				);
				setActiveSnapPoint(0);
			}
		},
	);

	// The dialog's onOpenChange (escape, click-outside, trigger, close-button)
	// feeds back into our logical disclosure state.
	const handleDialogOpenChange = (isOpen: boolean) => {
		if (isOpen) disclosure.open();
		else disclosure.close();
	};

	const dialogProps = omit(
		mergedProps,
		"side",
		"snapPoints",
		"breakPoints",
		"defaultSnapPoint",
		"activeSnapPoint",
		"onActiveSnapPointChange",
		"dampFunction",
		"velocityFunction",
		"velocityCacheReset",
		"allowSkippingSnapPoints",
		"handleScrollableElements",
	) as DialogRootOptions & { children: any };

	// Public-facing setActiveSnapPoint: when the drawer is settled (transitionState=null),
	// automatically enter "snapping" so the CSS transition is re-enabled. Without this,
	// programmatic snapping from user code (e.g. useContext().setActiveSnapPoint(0.4))
	// would jump instead of animate because the neutral state suppresses CSS transitions
	// to prevent the initial drawerSize measurement from firing spurious animations.
	const publicSetActiveSnapPoint = (sp: DrawerSize) => {
		if (transitionState() === null) setTransitionState("snapping");
		setActiveSnapPoint(sp);
	};

	const ctxValue: DrawerContextValue = {
		side: () => mergedProps.side,
		snapPoints: () => mergedProps.snapPoints,
		breakPoints: () => mergedProps.breakPoints,
		defaultSnapPoint: () => mergedProps.defaultSnapPoint,
		activeSnapPoint: () => activeSnapPoint() ?? 0,
		setActiveSnapPoint: publicSetActiveSnapPoint,
		isDragging,
		isTransitioning: () => transitionState() !== null,
		transitionState,
		openPercentage,
		translate,
		allowSkippingSnapPoints: () => mergedProps.allowSkippingSnapPoints,
		handleScrollableElements: () => mergedProps.handleScrollableElements,
		velocityCacheReset: () => mergedProps.velocityCacheReset,
	};

	const internalCtxValue: DrawerInternalContextValue = {
		...ctxValue,
		// Internal callers (state machine, DrawerContent drag) use the raw setter —
		// they manage transitionState themselves.
		setActiveSnapPoint,
		setIsDragging,
		setTranslateDrag: setTranslateDrag as Setter<number | null>,
		setTransitionState,
		drawerSize,
		setDrawerSize,
		dampFunction: (distance) => mergedProps.dampFunction(distance),
		velocityFunction: (distance, time) =>
			mergedProps.velocityFunction(distance, time),
		resolvedSnapPoints,
		closeDrawer,
	};

	return (
		<DialogRoot
			{...dialogProps}
			open={transitionAwareOpen() && disclosure.isOpen()}
			_isTransitioningOut={transitionAwareOpen()}
			onOpenChange={handleDialogOpenChange}
		>
			<DrawerInternalContext value={internalCtxValue}>
				<DrawerContext value={ctxValue}>{dialogProps.children}</DrawerContext>
			</DrawerInternalContext>
		</DialogRoot>
	);
}
