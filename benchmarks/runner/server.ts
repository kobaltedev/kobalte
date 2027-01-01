import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { DIST_DIR } from "./config.ts";

const MIME_TYPES: Record<string, string> = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".mjs": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".json": "application/json; charset=utf-8",
	".svg": "image/svg+xml",
};

export interface StaticServer {
	url: string;
	close: () => Promise<void>;
}

export async function startStaticServer(
	root = DIST_DIR,
): Promise<StaticServer> {
	const server = http.createServer((req, res) => {
		const urlPath = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
		if (urlPath === "/favicon.ico") {
			res.writeHead(204);
			res.end();
			return;
		}
		let filePath = path.join(root, decodeURIComponent(urlPath));

		if (existsSync(filePath) && statSync(filePath).isDirectory()) {
			filePath = path.join(filePath, "index.html");
		}

		if (!existsSync(filePath) || !statSync(filePath).isFile()) {
			res.writeHead(404);
			res.end("Not Found");
			return;
		}

		const ext = path.extname(filePath);
		res.writeHead(200, {
			"Content-Type": MIME_TYPES[ext] ?? "application/octet-stream",
			"Cache-Control": "no-store",
		});
		createReadStream(filePath).pipe(res);
	});

	await new Promise<void>((resolve) => {
		server.listen(0, "127.0.0.1", () => resolve());
	});

	const addr = server.address();
	const port = typeof addr === "object" && addr ? addr.port : 0;

	return {
		url: `http://127.0.0.1:${port}`,
		close: () =>
			new Promise<void>((resolve, reject) => {
				server.close((err) => (err ? reject(err) : resolve()));
			}),
	};
}
