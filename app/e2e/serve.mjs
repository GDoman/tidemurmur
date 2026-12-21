import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
const root = resolve("dist");
createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(
      new URL(req.url, "http://127.0.0.1").pathname,
    );
    const file = resolve(root, "." + (url === "/" ? "/index.html" : url));
    if (!file.startsWith(root + sep)) throw Error();
    const data = await readFile(file);
    const mime = {
      ".html": "text/html;charset=utf-8",
      ".js": "text/javascript",
      ".css": "text/css",
      ".ttf": "font/ttf",
      ".jpg": "image/jpeg",
      ".png": "image/png",
      ".json": "application/json",
      ".mp3": "audio/mpeg",
    };
    const headers = {
      "Content-Type": mime[extname(file)] || "application/octet-stream",
      "Accept-Ranges": "bytes",
    };
    const part = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    if (part) {
      const lo = Number(part[1]),
        hi = part[2] ? Math.min(+part[2], data.length - 1) : data.length - 1;
      res.writeHead(206, {
        ...headers,
        "Content-Range": "bytes " + lo + "-" + hi + "/" + data.length,
        "Content-Length": hi - lo + 1,
      });
      res.end(data.subarray(lo, hi + 1));
    } else {
      res.writeHead(200, { ...headers, "Content-Length": data.length });
      res.end(data);
    }
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(4279, "127.0.0.1");
