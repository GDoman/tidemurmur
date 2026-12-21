import { mkdir } from "node:fs/promises";
import { launch } from "./browser.mjs";
import { serve } from "./serve.mjs";
const { server, url } = await serve();
const b = await launch();
let frame = 0;
const smooth = (t) => t * t * (3 - 2 * t);
await mkdir("captures/video", { recursive: true });
try {
  const p = await b.newPage({ viewport: { width: 1152, height: 720 } });
  await p.goto(url);
  await p.evaluate(() => document.fonts.ready);
  await p.locator(".hero-picture img").evaluate((image) => image.decode());
  const capture = async () => {
    await p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    await p.screenshot({
      path: "captures/video/frame-" + String(frame++).padStart(3, "0") + ".jpg",
      type: "jpeg",
      quality: 86,
    });
  };
  const top = (sel) =>
    p.locator(sel).evaluate((el) => scrollY + el.getBoundingClientRect().top);
  const scroll = (y) =>
    p.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
  const sound = await top("#sound"),
    player = await top("#player");
  for (let i = 0; i < 42; i++) {
    const t = i / 41;
    await p.mouse.move(640 + 440 * smooth(t), 410 - 128 * smooth(t));
    if (i > 10) await scroll(smooth((i - 10) / 31) * (sound * 0.32));
    await capture();
  }
  await scroll(sound);
  await p.locator("[data-track='0']").click();
  await p.waitForFunction(
    () => document.querySelector("audio").currentTime > 0.18,
  );
  for (let i = 0; i < 39; i++) await capture();
  await scroll(player);
  await p.waitForTimeout(140);
  await p.mouse.move(840, 430);
  for (let i = 0; i < 82; i++) {
    const t = i / 81;
    const past = Math.max(0, (t - 0.15) / 0.85);
    await scroll(player + Math.round(smooth(past) * (720 * 0.77)));
    await p.mouse.move(840 + 210 * smooth(t), 430 - 130 * t);
    await capture();
  }
} finally {
  await b.close();
  server.close();
}
console.log(frame + " browser frames captured.");
