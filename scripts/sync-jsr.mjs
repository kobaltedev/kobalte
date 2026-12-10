// Keeps each JSR package's deno.jsonc "version" in sync with its package.json
// "version" (the source of truth, bumped by Changesets), and regenerates
// @kobalte/core's deno.jsonc "exports" map from its src/ layout so JSR always
// sees the same public subpaths as the tsdown build (packages/core/tsdown.config.ts
// entry glob: src/index.tsx, src/*/index.tsx, src/primitives/*/index.ts).
//
// It also mirrors the `catalog:` block of pnpm-workspace.yaml into the root
// deno.jsonc "catalog". The packages declare dependencies as `"catalog:"`, which
// Deno only resolves from its own catalog, not from pnpm-workspace.yaml.
//
// Usage:
//   node scripts/sync-jsr.mjs          # write the fix
//   node scripts/sync-jsr.mjs --check  # exit 1 if anything is out of sync, don't write
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const check = process.argv.includes("--check");
const rootDir = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);
const packagesDir = path.join(rootDir, "packages");

const JSR_PACKAGES = ["core", "utils", "tailwindcss", "vanilla-extract"];
const rootDenoPath = path.join(rootDir, "deno.jsonc");
const pnpmWorkspacePath = path.join(rootDir, "pnpm-workspace.yaml");

let mismatches = 0;

function readJson(file) {
	return JSON.parse(fs.readFileSync(file, "utf8"));
}

function isDirectory(p) {
	return fs.existsSync(p) && fs.statSync(p).isDirectory();
}

function coreExports() {
	const srcDir = path.join(packagesDir, "core", "src");
	const exports = { ".": "./src/index.tsx" };

	for (const name of fs.readdirSync(srcDir).sort()) {
		const dir = path.join(srcDir, name);
		if (!isDirectory(dir)) continue;

		if (fs.existsSync(path.join(dir, "index.tsx"))) {
			exports[`./${name}`] = `./src/${name}/index.tsx`;
		}

		if (name === "primitives") {
			for (const sub of fs.readdirSync(dir).sort()) {
				const subDir = path.join(dir, sub);
				if (!isDirectory(subDir)) continue;
				if (fs.existsSync(path.join(subDir, "index.ts"))) {
					exports[`./primitives/${sub}`] = `./src/primitives/${sub}/index.ts`;
				}
			}
		}
	}

	return exports;
}

function syncPackage(name, deriveExports) {
	const dir = path.join(packagesDir, name);
	const denoPath = path.join(dir, "deno.jsonc");
	const pkgPath = path.join(dir, "package.json");
	if (!fs.existsSync(denoPath) || !fs.existsSync(pkgPath)) return;

	const pkg = readJson(pkgPath);
	const deno = readJson(denoPath);
	let changed = false;

	if (deno.version !== pkg.version) {
		console.log(`${name}: version ${deno.version} -> ${pkg.version}`);
		deno.version = pkg.version;
		changed = true;
	}

	if (deriveExports) {
		const nextExports = deriveExports();
		if (JSON.stringify(deno.exports) !== JSON.stringify(nextExports)) {
			console.log(`${name}: exports map out of date`);
			deno.exports = nextExports;
			changed = true;
		}
	}

	if (!changed) return;

	mismatches++;
	if (!check) {
		fs.writeFileSync(denoPath, `${JSON.stringify(deno, null, "\t")}\n`);
	}
}

// Minimal reader for the top-level `catalog:` map of pnpm-workspace.yaml
// ("name": version entries, optional quotes and comments).
// Not a YAML parser: named `catalogs:` are ignored and ranges containing spaces
// (e.g. ">=1 <2") throw. That is fine while the catalog stays exact-pinned, and
// it fails loudly rather than syncing a wrong value; swap in a YAML parser if
// either is ever needed.
function pnpmCatalog() {
	const catalog = {};
	let inCatalog = false;

	for (const line of fs.readFileSync(pnpmWorkspacePath, "utf8").split("\n")) {
		if (/^catalog:\s*$/.test(line)) {
			inCatalog = true;
			continue;
		}
		if (!inCatalog) continue;
		if (/^\S/.test(line)) break; // next top-level key
		if (/^\s*(#.*)?$/.test(line)) continue;

		const match = line.match(
			/^\s+["']?([^"':\s]+)["']?:\s*["']?([^"'\s#]+)["']?\s*(?:#.*)?$/,
		);
		if (!match) {
			throw new Error(
				`Unrecognized catalog entry in pnpm-workspace.yaml: ${line}`,
			);
		}
		catalog[match[1]] = match[2];
	}

	return catalog;
}

// Rewrites only the "catalog" block of the root deno.jsonc (inserting it before
// "nodeModulesDir" when missing) so the rest of the file keeps its formatting.
function syncRootCatalog() {
	const next = pnpmCatalog();
	const source = fs.readFileSync(rootDenoPath, "utf8");
	const current = JSON.stringify(readJson(rootDenoPath).catalog ?? {});

	if (current === JSON.stringify(next)) return;

	console.log("root: deno.jsonc catalog out of date with pnpm-workspace.yaml");
	mismatches++;
	if (check) return;

	const body = Object.entries(next)
		.map(
			([name, version]) =>
				`\t\t${JSON.stringify(name)}: ${JSON.stringify(version)}`,
		)
		.join(",\n");
	const block = `"catalog": {\n${body}\n\t}`;
	const existing = /"catalog": \{[^}]*\}/;

	fs.writeFileSync(
		rootDenoPath,
		existing.test(source)
			? source.replace(existing, block)
			: source.replace(
					/(\t)"nodeModulesDir"/,
					`$1${block},\n\t"nodeModulesDir"`,
				),
	);
}

for (const name of JSR_PACKAGES) {
	syncPackage(name, name === "core" ? coreExports : undefined);
}
syncRootCatalog();

if (mismatches === 0) {
	console.log("All deno.jsonc files are in sync.");
} else if (check) {
	console.error(
		`\n${mismatches} package(s) are out of sync (deno.jsonc vs package.json/src/pnpm-workspace.yaml). Run 'pnpm jsr:sync' to fix.`,
	);
	process.exit(1);
}
