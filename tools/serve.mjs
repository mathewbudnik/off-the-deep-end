#!/usr/bin/env node
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PORT = parseInt(process.env.PORT || "8790", 10);

const MIMES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".svg": "image/svg+xml"
};

const COMPRESSIBLE = new Set([
  "text/html; charset=utf-8",
  "text/javascript; charset=utf-8",
  "text/css; charset=utf-8",
  "application/json",
  "application/manifest+json",
  "image/svg+xml"
]);

// In-memory cache for files under 4MB
const fileCache = new Map();

function getCachedFile(filePath) {
  try {
    const stats = fs.statSync(filePath);
    if (!stats.isFile()) return null;

    const cached = fileCache.get(filePath);
    if (cached && cached.mtime === stats.mtimeMs) {
      return cached;
    }

    const data = fs.readFileSync(filePath);
    const etag = `"${crypto.createHash('md5').update(data).digest('hex')}"`;
    
    // Pre-compress compressible files
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIMES[ext] || "application/octet-stream";
    let gzipped = null;
    if (COMPRESSIBLE.has(contentType)) {
      gzipped = zlib.gzipSync(data);
    }

    const entry = {
      data,
      gzipped,
      etag,
      mtime: stats.mtimeMs,
      contentType
    };

    if (stats.size < 4 * 1024 * 1024) {
      fileCache.set(filePath, entry);
    }
    return entry;
  } catch {
    return null;
  }
}

// Dev-only capture sink for tools/capture.html (docs/LOOP-NIGHT.md): POST /__capture?run=<id>&name=<scene> with a PNG data URL
// as the body saves captures/<run>/<scene>.png. Loopback callers only; names are [a-z0-9_-] so nothing escapes captures/.
const CAPTURES = path.join(ROOT, "captures");
const SAFE = /^[a-z0-9_-]{1,64}$/i;
const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
function saveCapture(req, res) {
  const q = new URL(req.url, "http://x").searchParams, run = q.get("run"), name = q.get("name");
  if (!LOOPBACK.has(req.socket.remoteAddress) || !SAFE.test(run || "") || !SAFE.test(name || "")) { res.writeHead(403); res.end("Forbidden"); return; }
  const chunks = [];
  let size = 0;
  req.on("data", (c) => { size += c.length; if (size > 20e6) req.destroy(); else chunks.push(c); });
  req.on("end", () => {
    const body = Buffer.concat(chunks).toString("utf8"), m = /^data:image\/png;base64,(.+)$/s.exec(body);
    if (!m) { res.writeHead(400); res.end("Expected a PNG data URL"); return; }
    fs.mkdirSync(path.join(CAPTURES, run), { recursive: true });
    fs.writeFileSync(path.join(CAPTURES, run, name + ".png"), Buffer.from(m[1], "base64"));
    res.writeHead(200, { "Content-Type": "text/plain" }); res.end("saved");
  });
}

const server = http.createServer((req, res) => {
  if (req.method === "POST" && req.url.startsWith("/__capture")) { saveCapture(req, res); return; }
  const urlPath = req.url.split("?")[0];
  let filePath = path.join(ROOT, urlPath === "/" ? "index.html" : urlPath);

  // Security check: ensure inside ROOT
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  const file = getCachedFile(filePath);
  if (!file) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end(`404 Not Found: ${urlPath}`);
    return;
  }

  // ETag / Conditional validation
  const clientEtag = req.headers["if-none-match"];
  if (clientEtag && clientEtag === file.etag) {
    res.writeHead(304, {
      "Access-Control-Allow-Origin": "*",
      "ETag": file.etag
    });
    res.end();
    return;
  }

  const isStaticAsset = [".png", ".jpg", ".jpeg", ".svg", ".m4a", ".mp3", ".wav"].includes(path.extname(filePath).toLowerCase());
  const cacheControl = isStaticAsset
    ? "public, max-age=86400, stale-while-revalidate=3600"
    : "no-cache";

  const headers = {
    "Content-Type": file.contentType,
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": cacheControl,
    "ETag": file.etag
  };

  const acceptEncoding = req.headers["accept-encoding"] || "";
  if (file.gzipped && acceptEncoding.includes("gzip")) {
    headers["Content-Encoding"] = "gzip";
    headers["Content-Length"] = file.gzipped.length;
    res.writeHead(200, headers);
    res.end(file.gzipped);
  } else {
    headers["Content-Length"] = file.data.length;
    res.writeHead(200, headers);
    res.end(file.data);
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`⚡ Daily Lab High-Performance Server running on http://127.0.0.1:${PORT}/`);
});
