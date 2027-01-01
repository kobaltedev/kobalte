import { existsSync, readdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { type Browser, chromium } from "playwright";

/**
 * Resolves the Playwright Chromium binary, falling back to the newest cached
 * `chromium-*` installation in the local Playwright cache when exact revision
 * hasn't been downloaded yet.
 */
export function resolveChromiumExecutable(): string | undefined {
	const expected = chromium.executablePath();
	if (existsSync(expected)) return expected;

	const cacheDir =
		process.env.PLAYWRIGHT_BROWSERS_PATH ||
		(process.platform === "darwin"
			? path.join(os.homedir(), "Library/Caches/ms-playwright")
			: path.join(os.homedir(), ".cache/ms-playwright"));

	if (!existsSync(cacheDir)) return undefined;

	const candidates = readdirSync(cacheDir)
		.filter((name) => /^chromium-\d+$/.test(name))
		.sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]));

	for (const dir of candidates) {
		const sub = path.join(cacheDir, dir);
		const possible = [
			path.join(
				sub,
				"chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
			),
			path.join(sub, "chrome-mac/Chromium.app/Contents/MacOS/Chromium"),
			path.join(sub, "chrome-linux/chrome"),
		];
		for (const bin of possible) {
			if (existsSync(bin)) return bin;
		}
	}

	return undefined;
}

export async function launchBenchBrowser(): Promise<Browser> {
	const executablePath = resolveChromiumExecutable();
	if (executablePath !== chromium.executablePath()) {
		console.warn(
			`[browser] Playwright's pinned Chromium is not installed; using ${executablePath ?? "default"}. Run "pnpm exec playwright install chromium" to match the pin.`,
		);
	}
	return chromium.launch({
		headless: true,
		executablePath,
		args: [
			"--js-flags=--expose-gc",
			"--disable-background-timer-throttling",
			"--disable-backgrounding-occluded-windows",
			"--disable-renderer-backgrounding",
			"--disable-extensions",
		],
	});
}
