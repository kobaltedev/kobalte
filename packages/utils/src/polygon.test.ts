import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { isPointInPolygon, type Point, type Polygon } from "./polygon.ts";

// Integer coordinates keep the reference checks below exact.
const coordinate = fc.integer({ min: -50, max: 50 });
const point = fc.tuple(coordinate, coordinate) as fc.Arbitrary<Point>;

const rectangle = fc
	.tuple(coordinate, coordinate, coordinate, coordinate)
	.filter(([x0, y0, x1, y1]) => x0 !== x1 && y0 !== y1)
	.map(([x0, y0, x1, y1]) => ({
		left: Math.min(x0, x1),
		right: Math.max(x0, x1),
		top: Math.min(y0, y1),
		bottom: Math.max(y0, y1),
	}));

function toPolygon(rect: {
	left: number;
	right: number;
	top: number;
	bottom: number;
}): Polygon {
	return [
		[rect.left, rect.top],
		[rect.right, rect.top],
		[rect.right, rect.bottom],
		[rect.left, rect.bottom],
	];
}

function cross(o: Point, a: Point, b: Point) {
	return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

// A triangle with a non-zero area.
const triangle = fc
	.tuple(point, point, point)
	.filter(([a, b, c]) => cross(a, b, c) !== 0) as fc.Arbitrary<Polygon>;

// Reference: a point is in a triangle, edges included, when it is on the same
// side of all three edges.
function isPointInTriangle(p: Point, [a, b, c]: Polygon) {
	const d1 = cross(a as Point, b as Point, p);
	const d2 = cross(b as Point, c as Point, p);
	const d3 = cross(c as Point, a as Point, p);
	const hasNegative = d1 < 0 || d2 < 0 || d3 < 0;
	const hasPositive = d1 > 0 || d2 > 0 || d3 > 0;
	return !(hasNegative && hasPositive);
}

function rotate(polygon: Polygon, by: number): Polygon {
	const offset = by % polygon.length;
	return [...polygon.slice(offset), ...polygon.slice(0, offset)];
}

// A rectangle and a point, often on its edges or corners, where the edge cases
// of the crossing count live.
const rectangleAndPoint = rectangle.chain((rect) => {
	const xs = fc.constantFrom(rect.left, rect.right);
	const ys = fc.constantFrom(rect.top, rect.bottom);
	const onEdge = fc.oneof(
		fc.tuple(xs, ys),
		fc.tuple(xs, coordinate),
		fc.tuple(coordinate, ys),
	) as fc.Arbitrary<Point>;
	return fc.tuple(fc.constant(rect), fc.oneof(point, onEdge));
});

describe("isPointInPolygon", () => {
	it("matches the bounds check for axis-aligned rectangles, edges included", () => {
		fc.assert(
			fc.property(rectangleAndPoint, ([rect, [x, y]]) => {
				const expected =
					x >= rect.left &&
					x <= rect.right &&
					y >= rect.top &&
					y <= rect.bottom;
				expect(isPointInPolygon([x, y], toPolygon(rect))).toBe(expected);
			}),
		);
	});

	it("matches the same-side check for triangles, edges included", () => {
		fc.assert(
			fc.property(triangle, point, (polygon, p) => {
				expect(isPointInPolygon(p, polygon)).toBe(
					isPointInTriangle(p, polygon),
				);
			}),
		);
	});

	it("does not depend on the winding direction or the first vertex", () => {
		fc.assert(
			fc.property(triangle, point, fc.nat(), (polygon, p, offset) => {
				const expected = isPointInPolygon(p, polygon);
				const reversed = [...polygon].reverse();
				expect(isPointInPolygon(p, reversed)).toBe(expected);
				expect(isPointInPolygon(p, rotate(polygon, offset))).toBe(expected);
			}),
		);
	});

	it("contains every vertex", () => {
		fc.assert(
			fc.property(triangle, fc.nat({ max: 2 }), (polygon, index) => {
				expect(isPointInPolygon(polygon[index] as Point, polygon)).toBe(true);
			}),
		);
	});
});
