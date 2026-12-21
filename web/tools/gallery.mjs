import { readFile } from "node:fs/promises";
import { launch } from "./browser.mjs";
const enc = async (path, mime) =>
  "data:" + mime + ";base64," + (await readFile(path)).toString("base64");
const views = [
  ["hero", "01", "Mglista panorama"],
  ["sound", "02", "Odsłuch"],
  ["inside", "03", "Podgląd aplikacji"],
];
const font = await enc("site/assets/dm-400.woff", "font/woff");
const pictures = await Promise.all(
  views.map(async ([name, num, label]) => [
    num,
    label,
    await enc("captures/1440-" + name + ".png", "image/png"),
    await enc("captures/390-" + name + ".png", "image/png"),
  ]),
);
const b = await launch();
try {
  const p = await b.newPage({ viewport: { width: 1700, height: 2780 } });
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>
 @font-face{font-family:DM;src:url(${font}) format("woff")}*{box-sizing:border-box}
 body{padding:53px 61px;margin:0;font:400 22px DM,sans-serif;background:#ecf2f1;color:#152e3b}
 header{display:flex;align-items:end;justify-content:space-between;margin-bottom:41px;border-bottom:1px solid #778f9b88;padding-bottom:24px}
 header strong{font:400 74px/.95 DM;letter-spacing:-.078em}
 header p{font-size:23px;margin:0;color:#355360}
 section{display:grid;grid-template-columns:1fr 321px;gap:43px;align-items:center;margin-bottom:48px}
 figure{margin:0}figure>img{display:block;width:100%;height:auto;border-radius:20px;outline:1px solid #20364126}
 figure.phone{width:321px;display:grid;justify-items:center;gap:11px}
 figure.phone img{width:321px;border-radius:25px}
 footer{display:flex;align-items:center;gap:13px;margin:15px 3px 0}
 small{color:#356677;font:400 14px ui-monospace,monospace;text-transform:uppercase;letter-spacing:.11em}
 i{width:20px;height:1px;background:#7692a0}
 </style>
 <header><strong>Tidemurmur</strong><p>Strona demonstracyjna &nbsp;·&nbsp; rzeczywiste zrzuty Chromium</p></header>
 ${pictures.map(([num, label, desk, mobile]) => `<section><figure><img src="${desk}"><footer><small>${num} / 03</small><i></i>${label}</footer></figure><figure class="phone"><img src="${mobile}"><small>390 × 844</small></figure></section>`).join("")}`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "docs/Tidemurmur-Web.png" });
} finally {
  await b.close();
}
