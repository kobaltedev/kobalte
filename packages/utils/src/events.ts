import type { JSX } from "@solidjs/web";

/** Call a JSX.EventHandlerUnion with the event. */
export function callHandler<T, E extends Event>(
	event: E & { currentTarget: T; target: Element },
	handler: JSX.EventHandlerUnion<T, E> | undefined,
) {
	if (handler) {
		if (typeof handler === "function") {
			handler(event);
		} else {
			handler[0](handler[1], event);
		}
	}

	return event?.defaultPrevented;
}

const noop = () => {};

/** Create a new event handler which calls all given handlers in the order they were chained with the same event. */
export function composeEventHandlers<T>(
	handlers: Array<JSX.EventHandlerUnion<T, any> | undefined>,
): (event: any) => void {
	let singleHandler: JSX.EventHandlerUnion<T, any> | undefined;
	let count = 0;

	for (let i = 0; i < handlers.length; i++) {
		const handler = handlers[i];
		if (handler) {
			singleHandler = handler;
			count++;
		}
	}

	if (count === 0) {
		return noop;
	}

	if (count === 1 && typeof singleHandler === "function") {
		return singleHandler;
	}

	return (event: any) => {
		for (let i = 0; i < handlers.length; i++) {
			callHandler(event, handlers[i]);
		}
	};
}
