import {
	StatisticDescription as Description,
	type StatisticDescriptionCommonProps,
	type StatisticDescriptionOptions,
	type StatisticDescriptionProps,
	type StatisticDescriptionRenderProps,
} from "./statistic-description.tsx";
import {
	StatisticLabel as Label,
	type StatisticLabelCommonProps,
	type StatisticLabelOptions,
	type StatisticLabelProps,
	type StatisticLabelRenderProps,
} from "./statistic-label.tsx";
import {
	StatisticRoot as Root,
	type StatisticRootCommonProps,
	type StatisticRootOptions,
	type StatisticRootProps,
	type StatisticRootRenderProps,
} from "./statistic-root.tsx";
import {
	type StatisticTrendCommonProps,
	type StatisticTrendOptions,
	type StatisticTrendProps,
	type StatisticTrendRenderProps,
	StatisticTrend as Trend,
} from "./statistic-trend.tsx";
import {
	type StatisticValueCommonProps,
	type StatisticValueOptions,
	type StatisticValueProps,
	type StatisticValueRenderProps,
	StatisticValue as Value,
} from "./statistic-value.tsx";

export type {
	StatisticDescriptionCommonProps,
	StatisticDescriptionOptions,
	StatisticDescriptionProps,
	StatisticDescriptionRenderProps,
	StatisticLabelCommonProps,
	StatisticLabelOptions,
	StatisticLabelProps,
	StatisticLabelRenderProps,
	StatisticRootCommonProps,
	StatisticRootOptions,
	StatisticRootProps,
	StatisticRootRenderProps,
	StatisticTrendCommonProps,
	StatisticTrendOptions,
	StatisticTrendProps,
	StatisticTrendRenderProps,
	StatisticValueCommonProps,
	StatisticValueOptions,
	StatisticValueProps,
	StatisticValueRenderProps,
};

export { Description, Label, Root, Trend, Value };

export const Statistic = Object.assign(Root, {
	Description,
	Label,
	Trend,
	Value,
});

export {
	STATISTIC_INTL_TRANSLATIONS,
	type StatisticIntlTranslations,
} from "./statistic.intl.ts";
export {
	type StatisticContextValue,
	useStatisticContext,
} from "./statistic-context.tsx";
