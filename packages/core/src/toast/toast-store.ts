import { isServer } from "@solidjs/web";

import type { ToastConfig } from "./types.ts";

let toasts: ToastConfig[] = [];
const listeners = new Set<(next: ToastConfig[]) => void>();

function notify() {
	for (const listener of listeners) {
		listener(toasts);
	}
}

function add(toast: ToastConfig) {
	if (isServer) return;
	toasts = [...toasts, toast];
	notify();
}

function get(id: number) {
	if (isServer) return undefined;
	return toasts.find((toast) => toast.id === id);
}

function update(id: number, toast: ToastConfig) {
	if (isServer) return;
	const index = toasts.findIndex((t) => t.id === id);
	if (index !== -1) {
		toasts = toasts.map((t, i) => (i === index ? toast : t));
		notify();
	}
}

function dismiss(id: number) {
	if (isServer) return;
	const index = toasts.findIndex((t) => t.id === id);
	if (index !== -1) {
		const t = toasts[index];
		toasts = toasts.map((item, i) =>
			i === index
				? {
						id: t.id,
						dismiss: true,
						update: t.update,
						toastComponent: t.toastComponent,
						region: t.region,
					}
				: item,
		);
		notify();
	}
}

function remove(id: number) {
	if (isServer) return;
	toasts = toasts.filter((t) => t.id !== id);
	notify();
}

function clear() {
	if (isServer) return;
	toasts = [];
	notify();
}

function snapshot(): ToastConfig[] {
	return isServer ? [] : toasts;
}

function subscribe(listener: (next: ToastConfig[]) => void) {
	if (isServer) return () => {};
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export const toastStore = {
	toasts: snapshot,
	snapshot,
	subscribe,
	add,
	get,
	update,
	dismiss,
	remove,
	clear,
};
