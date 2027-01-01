import { toastStore } from "./toast-store.ts";
import type {
	ShowToastOptions,
	ToastComponent,
	ToastPromiseComponent,
} from "./types.ts";

let toastsCounter = 0;

/** Adds a new toast to the visible toasts or queue depending on current state and limit, and return the id of the created toast. */
function show(toastComponent: ToastComponent, options?: ShowToastOptions) {
	const id = toastsCounter++;
	toastStore.add({
		id,
		toastComponent,
		dismiss: false,
		update: false,
		region: options?.region,
	});
	return id;
}

/** Update the toast of the given id with a new rendered component. */
function update(id: number, toastComponent: ToastComponent) {
	const toast = toastStore.get(id);

	// A dismissed toast stays closed, for example when its promise settles later.
	if (!toast || toast.dismiss) return;

	toastStore.update(id, {
		id,
		toastComponent,
		dismiss: false,
		update: true,
		region: toast.region,
	});
}

/** Adds a new promise-based toast to the visible toasts or queue depending on current state and limit, and return the id of the created toast. */
function promise<T, U = any>(
	promise: Promise<T> | (() => Promise<T>),
	toastComponent: ToastPromiseComponent<T, U>,
	options?: ShowToastOptions,
) {
	const id = show((props) => {
		return toastComponent({
			get toastId() {
				return props.toastId;
			},
			state: "pending",
		});
	}, options);

	(typeof promise === "function" ? promise() : promise)
		.then((data) =>
			update(id, (props) => {
				return toastComponent({
					get toastId() {
						return props.toastId;
					},
					state: "fulfilled",
					data,
				});
			}),
		)
		.catch((error) =>
			update(id, (props) => {
				return toastComponent({
					get toastId() {
						return props.toastId;
					},
					state: "rejected",
					error,
				});
			}),
		);

	return id;
}

/** Removes toast with given id from visible toasts and queue. */
function dismiss(id: number) {
	toastStore.dismiss(id);
	return id;
}

/** Removes all toasts from visible toasts and queue. */
function clear() {
	toastStore.clear();
}

// User facing API.
export const toaster = {
	show,
	update,
	promise,
	dismiss,
	clear,
};
