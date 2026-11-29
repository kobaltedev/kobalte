import { VisuallyHidden } from "@kobalte/core/visually-hidden";

import style from "./visually-hidden.module.css";

export function BasicExample() {
	return (
		<button type="button" class={style.button}>
			<svg
				aria-hidden="true"
				width="16"
				height="16"
				viewBox="0 0 15 15"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
			>
				<path
					d="M7.5 0C7.77614 0 8 0.223858 8 0.5V7H14.5C14.7761 7 15 7.22386 15 7.5C15 7.77614 14.7761 8 14.5 8H8V14.5C8 14.7761 7.77614 15 7.5 15C7.22386 15 7 14.7761 7 14.5V8H0.5C0.223858 8 0 7.77614 0 7.5C0 7.22386 0.223858 7 0.5 7H7V0.5C7 0.223858 7.22386 0 7.5 0Z"
					fill="currentColor"
				/>
			</svg>
			<VisuallyHidden>Add item</VisuallyHidden>
		</button>
	);
}
