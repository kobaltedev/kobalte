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

// Reference for any simple polygon: a point on an edge is inside, otherwise
// the winding number decides. This is a different algorithm from the
// crossing count in polygon.ts, and integer coordinates keep it exact.
function isOnSegment(p: Point, a: Point, b: Point) {
	return (
		cross(a, b, p) === 0 &&
		p[0] >= Math.min(a[0], b[0]) &&
		p[0] <= Math.max(a[0], b[0]) &&
		p[1] >= Math.min(a[1], b[1]) &&
		p[1] <= Math.max(a[1], b[1])
	);
}

function isPointInSimplePolygon(p: Point, polygon: Polygon) {
	let winding = 0;
	for (let i = 0; i < polygon.length; i++) {
		const a = polygon[i] as Point;
		const b = polygon[(i + 1) % polygon.length] as Point;
		if (isOnSegment(p, a, b)) return true;
		if (a[1] <= p[1]) {
			if (b[1] > p[1] && cross(a, b, p) > 0) winding++;
		} else if (b[1] <= p[1] && cross(a, b, p) < 0) {
			winding--;
		}
	}
	return winding !== 0;
}

function segmentsIntersect(a: Point, b: Point, c: Point, d: Point) {
	const d1 = cross(c, d, a);
	const d2 = cross(c, d, b);
	const d3 = cross(a, b, c);
	const d4 = cross(a, b, d);
	if (
		((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
		((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
	) {
		return true;
	}
	return (
		(d1 === 0 && isOnSegment(a, c, d)) ||
		(d2 === 0 && isOnSegment(b, c, d)) ||
		(d3 === 0 && isOnSegment(c, a, b)) ||
		(d4 === 0 && isOnSegment(d, a, b))
	);
}

function isSimple(polygon: Polygon) {
	const n = polygon.length;
	for (let i = 0; i < n; i++) {
		for (let j = i + 1; j < n; j++) {
			// Neighbouring edges share a vertex, which is not a crossing.
			if (j === i + 1 || (i === 0 && j === n - 1)) continue;
			if (
				segmentsIntersect(
					polygon[i] as Point,
					polygon[(i + 1) % n] as Point,
					polygon[j] as Point,
					polygon[(j + 1) % n] as Point,
				)
			) {
				return false;
			}
		}
	}
	return true;
}

// Star-shaped polygons, often concave: vertices sorted by angle around the
// origin at random distances. Ones that rounding made self-intersecting, or
// that have a zero-length or folded-back edge, are dropped.
const simplePolygon = fc
	.uniqueArray(fc.integer({ min: 0, max: 359 }), { minLength: 3, maxLength: 8 })
	.chain((angles) =>
		fc.tuple(
			...[...angles]
				.sort((a, b) => a - b)
				.map((angle) =>
					fc.integer({ min: 2, max: 40 }).map((radius): Point => {
						const radians = (angle * Math.PI) / 180;
						return [
							Math.round(radius * Math.cos(radians)),
							Math.round(radius * Math.sin(radians)),
						];
					}),
				),
		),
	)
	.filter((polygon) => {
		for (let i = 0; i < polygon.length; i++) {
			const a = polygon[i] as Point;
			const b = polygon[(i + 1) % polygon.length] as Point;
			const c = polygon[(i + 2) % polygon.length] as Point;
			if (a[0] === b[0] && a[1] === b[1]) return false;
			if (cross(a, b, c) === 0 && isOnSegment(c, a, b)) return false;
			if (cross(b, c, a) === 0 && isOnSegment(a, b, c)) return false;
		}
		return isSimple(polygon);
	}) as fc.Arbitrary<Polygon>;

// A simple polygon and a point, often a vertex or on the line through one,
// where the crossing count has to handle a ray through a vertex.
const simplePolygonAndPoint = simplePolygon.chain((polygon) =>
	fc.tuple(
		fc.constant(polygon),
		fc.oneof(
			fc.tuple(coordinate, coordinate) as fc.Arbitrary<Point>,
			fc.constantFrom(...polygon),
			fc
				.tuple(fc.constantFrom(...polygon), coordinate)
				.map(([[, y], x]): Point => [x, y]),
		),
	),
);

// The grace area a submenu builds: the pointer, then the corners of the
// content on the side it opens to. Its top and bottom edges are horizontal,
// and the pointer often sits on the same line as a corner.
const graceArea = fc
	.tuple(rectangle, coordinate, fc.integer({ min: 1, max: 30 }))
	.map(
		([rect, y, gap]): Polygon => [
			[rect.left - gap, y],
			[rect.left, rect.top],
			[rect.right, rect.top],
			[rect.right, rect.bottom],
			[rect.left, rect.bottom],
		],
	);

const graceAreaAndPoint = graceArea.chain((polygon) => {
	const ys = fc.constantFrom(...polygon.map(([, y]) => y));
	return fc.tuple(
		fc.constant(polygon),
		fc.oneof(point, fc.tuple(coordinate, ys) as fc.Arbitrary<Point>),
	);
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

	it("matches the winding number for simple polygons, concave ones included", () => {
		fc.assert(
			fc.property(simplePolygonAndPoint, ([polygon, p]) => {
				expect(isPointInPolygon(p, polygon)).toBe(
					isPointInSimplePolygon(p, polygon),
				);
			}),
		);
	});

	it("matches the winding number for submenu grace areas", () => {
		fc.assert(
			fc.property(graceAreaAndPoint, ([polygon, p]) => {
				expect(isPointInPolygon(p, polygon)).toBe(
					isPointInSimplePolygon(p, polygon),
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

describe("isPointInPolygon examples", () => {
	it("does not count a point right of the area on the line of its top edge", () => {
		const area: Polygon = [
			[-2, -1],
			[-1, 0],
			[0, 0],
			[0, 1],
			[-1, 1],
		];
		expect(isPointInPolygon([100, 0], area)).toBe(false);
	});

	it("finds a point inside a concave polygon on the line of a horizontal edge", () => {
		const polygon: Polygon = [
			[27, 9],
			[-1, 5],
			[-3, 5],
			[16, -27],
		];
		expect(isPointInPolygon([0, 5], polygon)).toBe(true);
	});
});
