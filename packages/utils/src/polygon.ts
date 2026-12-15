/*
 * Portions of this file are based on code from ariakit.
 * MIT Licensed, Copyright (c) Diego Haz.
 *
 * Credits to the Ariakit team:
 * https://github.com/ariakit/ariakit/blob/84e97943ad637a582c01c9b56d880cd95f595737/packages/ariakit/src/hovercard/__utils/polygon.ts
 * https://github.com/ariakit/ariakit/blob/f2a96973de523d67e41eec983263936c489ef3e2/packages/ariakit/src/hovercard/__utils/debug-polygon.ts
 */

export type Point = [number, number];
export type Polygon = Point[];

/**
 * Whether a point is inside a polygon or on its edge. Counts the edges that
 * cross a ray going right from the point. The half-open test on y counts a
 * vertex on the ray once and never counts a horizontal edge.
 */
export function isPointInPolygon(point: Point, polygon: Polygon) {
	const [x, y] = point;
	let inside = false;
	for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
		const [xi, yi] = polygon[i] as Point;
		const [xj, yj] = polygon[j] as Point;

		// A point on an edge is inside.
		const where = (xj - xi) * (y - yi) - (yj - yi) * (x - xi);
		if (
			where === 0 &&
			x >= Math.min(xi, xj) &&
			x <= Math.max(xi, xj) &&
			y >= Math.min(yi, yj) &&
			y <= Math.max(yi, yj)
		) {
			return true;
		}

		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
			inside = !inside;
		}
	}
	return inside;
}

/* -------------------------------------------------------------------------------------------------
 * Debug polygon
 * -----------------------------------------------------------------------------------------------*/

function getPolygon() {
	const id = "debug-polygon";
	const existingPolygon = document.getElementById(id);
	if (existingPolygon) {
		return existingPolygon;
	}
	const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	svg.style.top = "0";
	svg.style.left = "0";
	svg.style.width = "100%";
	svg.style.height = "100%";
	svg.style.fill = "green";
	svg.style.opacity = "0.2";
	svg.style.position = "fixed";
	svg.style.pointerEvents = "none";
	svg.style.zIndex = "999999";
	const polygon = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"polygon",
	);
	polygon.setAttribute("id", id);
	polygon.setAttribute("points", "0,0 0,0");
	svg.appendChild(polygon);
	document.body.appendChild(svg);
	return polygon;
}

export function debugPolygon(polygon: Polygon) {
	const polygonElement = getPolygon();
	const points = polygon.map((point) => point.join(",")).join(" ");
	polygonElement.setAttribute("points", points);
	// Return SVG element
	return polygonElement.parentElement;
}
