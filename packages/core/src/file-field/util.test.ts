import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { formatBytes, getFiles, isFilesWithinMaxRange } from "./util.ts";

const fileSpec = fc.record({
	name: fc.constantFrom("a.png", "B.PNG", "c.jpg", "d.txt", "e"),
	type: fc.constantFrom("image/png", "image/jpeg", "text/plain", ""),
	// Sizes next to the limits used below, where an off-by-one would show.
	size: fc.oneof(
		fc.integer({ min: 0, max: 50 }),
		fc.constantFrom(4, 5, 6, 9, 10, 11, 19, 20, 21, 39, 40, 41),
	),
});

function toFile({
	name,
	type,
	size,
}: {
	name: string;
	type: string;
	size: number;
}) {
	return new File(["x".repeat(size)], name, { type });
}

const accept = fc.constantFrom(
	undefined,
	"image/*",
	".png",
	"image/png,.txt",
	"text/plain",
);

const options = fc.record({
	accept,
	multiple: fc.boolean(),
	maxFiles: fc.integer({ min: 0, max: 6 }),
	minFileSize: fc.constantFrom(0, 5, 20),
	maxFileSize: fc.constantFrom(0, 10, 40),
});

describe("getFiles", () => {
	it("puts every file in exactly one of accepted or rejected", () => {
		fc.assert(
			fc.property(fc.array(fileSpec, { maxLength: 6 }), options, (specs, o) => {
				const files = specs.map(toFile);
				const { acceptedFiles, rejectedFiles } = getFiles(
					files,
					o.accept,
					o.multiple,
					o.maxFiles,
					o.minFileSize,
					o.maxFileSize,
				);
				const seen = [...acceptedFiles, ...rejectedFiles.map((r) => r.file)];
				expect(seen).toHaveLength(files.length);
				expect(new Set(seen)).toEqual(new Set(files));
				for (const rejection of rejectedFiles) {
					expect(rejection.errors.length).toBeGreaterThan(0);
				}
			}),
		);
	});

	it("accepts only files that pass every rule", () => {
		fc.assert(
			fc.property(fc.array(fileSpec, { maxLength: 6 }), options, (specs, o) => {
				const { acceptedFiles } = getFiles(
					specs.map(toFile),
					o.accept,
					o.multiple,
					o.maxFiles,
					o.minFileSize,
					o.maxFileSize,
				);
				expect(
					isFilesWithinMaxRange(acceptedFiles.length, o.multiple, o.maxFiles),
				).toBe(true);
				for (const file of acceptedFiles) {
					if (o.minFileSize)
						expect(file.size).toBeGreaterThanOrEqual(o.minFileSize);
					if (o.maxFileSize)
						expect(file.size).toBeLessThanOrEqual(o.maxFileSize);
				}
			}),
		);
	});

	it("accepts a file when its size is within the set limits", () => {
		fc.assert(
			fc.property(
				fileSpec,
				fc.constantFrom(0, 5, 20),
				fc.constantFrom(0, 10, 40),
				(spec, minFileSize, maxFileSize) => {
					const { acceptedFiles } = getFiles(
						[toFile(spec)],
						undefined,
						true,
						10,
						minFileSize,
						maxFileSize,
					);
					const withinMin = !minFileSize || spec.size >= minFileSize;
					const withinMax = !maxFileSize || spec.size <= maxFileSize;
					expect(acceptedFiles.length === 1).toBe(withinMin && withinMax);
				},
			),
		);
	});

	it("rejects an empty file when a minimum size is set", () => {
		const empty = new File([], "empty.txt", { type: "text/plain" });
		const { acceptedFiles, rejectedFiles } = getFiles(
			[empty],
			undefined,
			true,
			10,
			5,
			0,
		);
		expect(acceptedFiles).toHaveLength(0);
		expect(rejectedFiles).toEqual([
			{ file: empty, errors: ["FILE_TOO_SMALL"] },
		]);
		// With no minimum set, an empty file is still accepted.
		expect(
			getFiles([empty], undefined, true, 10, 0, 0).acceptedFiles,
		).toHaveLength(1);
	});

	it("matches extensions without case and MIME wildcards by base type", () => {
		fc.assert(
			fc.property(fileSpec, (spec) => {
				const file = toFile(spec);
				const byExtension = getFiles([file], ".png", true, 10, 0, 0);
				expect(byExtension.acceptedFiles.length === 1).toBe(
					spec.name.toLowerCase().endsWith(".png"),
				);
				const byWildcard = getFiles([file], "image/*", true, 10, 0, 0);
				expect(byWildcard.acceptedFiles.length === 1).toBe(
					spec.type.startsWith("image/"),
				);
			}),
		);
	});

	it("accepts every file, also without a type, for `*/*`", () => {
		fc.assert(
			fc.property(fileSpec, (spec) => {
				const file = toFile(spec);
				for (const accept of ["*/*", "image/png, */*"]) {
					expect(
						getFiles([file], accept, true, 10, 0, 0).acceptedFiles,
					).toEqual([file]);
				}
			}),
		);
	});

	it("rejects every file as TOO_MANY_FILES once the accepted ones pass the limit", () => {
		fc.assert(
			fc.property(
				fc.array(fileSpec, { minLength: 2, maxLength: 6 }),
				(specs) => {
					const files = specs.map(toFile);
					const { acceptedFiles, rejectedFiles } = getFiles(
						files,
						undefined,
						false,
						10,
						0,
						0,
					);
					expect(acceptedFiles).toHaveLength(0);
					for (const rejection of rejectedFiles) {
						expect(rejection.errors).toEqual(["TOO_MANY_FILES"]);
					}
				},
			),
		);
	});
});

describe("formatBytes", () => {
	const sizes = ["B", "KB", "MB", "GB", "TB"];

	it("formats sizes in the largest unit below 1024", () => {
		expect(formatBytes(0, 2, sizes)).toBe("0 B");
		expect(formatBytes(1023, 2, sizes)).toBe("1023 B");
		expect(formatBytes(1024, 2, sizes)).toBe("1 KB");
		expect(formatBytes(1536, 2, sizes)).toBe("1.5 KB");
		expect(formatBytes(1024 ** 3, 2, sizes)).toBe("1 GB");
	});

	it("moves to the next unit when rounding reaches 1024", () => {
		expect(formatBytes(1024 ** 2 - 1, 2, sizes)).toBe("1 MB");
		expect(formatBytes(1024 ** 3 - 1, 2, sizes)).toBe("1 GB");
		expect(formatBytes(1023.5 * 1024, 0, sizes)).toBe("1 MB");
		expect(formatBytes(1023.4 * 1024, 0, sizes)).toBe("1023 KB");
	});

	it("keeps sizes past the last unit in the last unit", () => {
		expect(formatBytes(1024 ** 5, 2, sizes)).toBe("1024 TB");
		expect(formatBytes(1024 ** 5 - 1, 2, sizes)).toBe("1024 TB");
	});
});
