import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const inline = (path, mime = "image/png") =>
  "data:" + mime + ";base64," + readFileSync(path).toString("base64");
const font = inline(
  "node_modules/@expo-google-fonts/dm-sans/500Medium/DMSans_500Medium.ttf",
  "font/ttf",
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const page = await browser.newPage({ viewport: { width: 1780, height: 1090 } });
const views = [
  ["playing", "Lunar Tide"],
  ["water", "Still Water"],
  ["pine", "Pine Island"],
  ["library", "Biblioteka"],
];
await page.setContent(`<!doctype html><meta charset="utf-8"><style>
 @font-face{font-family:DM;src:url(${font})}
 *{box-sizing:border-box}body{margin:0;padding:52px 62px;background:#051b22;color:#e5f1ef;font-family:DM,sans-serif}
 header{display:flex;align-items:center;font-size:47px;letter-spacing:-2px;gap:15px;margin-bottom:37px}
 header img{width:63px;height:63px;border-radius:20px}
 header span{margin-left:auto;font-size:21px;color:#a6c5c6;letter-spacing:-.3px}
 section{display:flex;gap:32px}
 article{width:390px}
 article img{border-radius:29px;display:block;width:390px;height:844px;outline:1px solid #afdbda2e}
 footer{margin:22px 4px;display:flex;align-items:center;gap:19px;font-size:23px}
 small{color:#75b9bc;font-size:17px}
</style><header><img src="${inline("assets/icon.png")}">Tidemurmur<span>React Native &nbsp; / &nbsp; Expo Web &nbsp; · &nbsp; 390 × 844</span></header>
<section>${views.map(([s, label], i) => '<article><img src="' + inline("screens/390-" + s + ".png") + '"><footer><small>0' + (i + 1) + "</small>" + label + "</footer></article>").join("")}</section>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "docs/Tidemurmur.png" });
await browser.close();
