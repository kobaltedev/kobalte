import { Progress } from "@kobalte/core/progress";
import style from "./progress.module.css";

export function BasicExample() {
	return (
		<Progress value={80} class={style.progress}>
			<div class={style["progress__label-container"]}>
				<Progress.Label class={style.progress__label}>
					Loading...
				</Progress.Label>
				<Progress.ValueLabel class={style["progress__value-label"]} />
			</div>
			<Progress.Track class={style.progress__track}>
				<Progress.Fill class={style.progress__fill} />
			</Progress.Track>
		</Progress>
	);
}

export function CustomValueScaleExample() {
	return (
		<Progress value={100} minValue={50} maxValue={150} class={style.progress}>
			<div class={style["progress__label-container"]}>
				<Progress.Label class={style.progress__label}>
					Loading...
				</Progress.Label>
				<Progress.ValueLabel class={style["progress__value-label"]} />
			</div>
			<Progress.Track class={style.progress__track}>
				<Progress.Fill class={style.progress__fill} />
			</Progress.Track>
		</Progress>
	);
}

export function CustomValueLabelExample() {
	return (
		<Progress
			value={3}
			minValue={0}
			maxValue={10}
			getValueLabel={({ value, max }) => `${value} of ${max} tasks completed`}
			class={style.progress}
		>
			<div class={style["progress__label-container"]}>
				<Progress.Label class={style.progress__label}>
					Processing...
				</Progress.Label>
				<Progress.ValueLabel class={style["progress__value-label"]} />
			</div>
			<Progress.Track class={style.progress__track}>
				<Progress.Fill class={style.progress__fill} />
			</Progress.Track>
		</Progress>
	);
}

export function CircleExample() {
	return (
		<Progress value={65} class={style["progress-circle"]}>
			<Progress.Circle size={64} thickness={6}>
				<Progress.CircleTrack class={style["progress-circle__track"]} />
				<Progress.CircleRange class={style["progress-circle__range"]} />
			</Progress.Circle>
			<Progress.ValueLabel class={style["progress-circle__value-label"]} />
			<Progress.Label class={style["progress-circle__label"]}>
				Uploading
			</Progress.Label>
		</Progress>
	);
}

export function IndeterminateCircleExample() {
	return (
		<Progress indeterminate class={style["progress-circle"]}>
			<Progress.Circle
				size={40}
				thickness={4}
				class={style["progress-circle__svg"]}
			>
				<Progress.CircleTrack class={style["progress-circle__track"]} />
				<Progress.CircleRange class={style["progress-circle__range"]} />
			</Progress.Circle>
			<Progress.Label class={style["progress-circle__label"]}>
				Loading...
			</Progress.Label>
		</Progress>
	);
}
