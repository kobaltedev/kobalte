export interface SummaryStats {
	n: number;
	median: number;
	mean: number;
	min: number;
	max: number;
	p95: number;
	iqr: number;
	ci95Low: number;
	ci95High: number;
}

function percentile(sorted: number[], p: number): number {
	if (sorted.length === 0) return 0;
	if (sorted.length === 1) return sorted[0];
	const idx = (p / 100) * (sorted.length - 1);
	const lo = Math.floor(idx);
	const hi = Math.ceil(idx);
	if (lo === hi) return sorted[lo];
	return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

/** Deterministic seeded PRNG (Mulberry32) for reproducible bootstrap CIs. */
function mulberry32(seed: number) {
	let a = seed >>> 0;
	return () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function summarize(samples: number[]): SummaryStats {
	if (samples.length === 0) {
		return {
			n: 0,
			median: 0,
			mean: 0,
			min: 0,
			max: 0,
			p95: 0,
			iqr: 0,
			ci95Low: 0,
			ci95High: 0,
		};
	}

	const sorted = [...samples].sort((a, b) => a - b);
	const n = sorted.length;
	const mean = sorted.reduce((acc, v) => acc + v, 0) / n;
	const median = percentile(sorted, 50);
	const q1 = percentile(sorted, 25);
	const q3 = percentile(sorted, 75);
	const p95 = percentile(sorted, 95);

	// 1,000-resample bootstrap 95% CI around the median.
	const rand = mulberry32(42);
	const bootMedians: number[] = [];
	const boot = new Array<number>(n);
	for (let b = 0; b < 1000; b++) {
		for (let i = 0; i < n; i++) {
			boot[i] = sorted[Math.floor(rand() * n)];
		}
		boot.sort((a, b) => a - b);
		bootMedians.push(percentile(boot, 50));
	}
	bootMedians.sort((a, b) => a - b);

	return {
		n,
		median: round(median),
		mean: round(mean),
		min: round(sorted[0]),
		max: round(sorted[n - 1]),
		p95: round(p95),
		iqr: round(q3 - q1),
		ci95Low: round(percentile(bootMedians, 2.5)),
		ci95High: round(percentile(bootMedians, 97.5)),
	};
}

export function round(value: number, digits = 2): number {
	const factor = 10 ** digits;
	return Math.round(value * factor) / factor;
}

export function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	return `${(bytes / 1024).toFixed(2)} KiB`;
}

export function formatRatio(value: number, baseline: number): string {
	if (!baseline || baseline <= 0) return "—";
	return `${(value / baseline).toFixed(2)}×`;
}

/**
 * Ids that can't be told apart from the lowest median: their 95% CI overlaps
 * the leader's. More than one id means a statistical tie, not a win.
 */
export function leaders(
	entries: { id: string; stat: SummaryStats }[],
): Set<string> {
	if (entries.length === 0) return new Set();
	const best = entries.reduce((a, b) =>
		b.stat.median < a.stat.median ? b : a,
	);
	return new Set(
		entries
			.filter((e) => e.stat.ci95Low <= best.stat.ci95High)
			.map((e) => e.id),
	);
}
