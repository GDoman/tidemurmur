import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { mkdir } from "node:fs/promises";
import { launch, devices } from "./browser.mjs";
import { serve } from "./serve.mjs";
const { server, url } = await serve();
const b = await launch();
const errors = [],
  missing = [],
  thirdParties = [];
let passed = 0;
const result = (line) => {
  passed++;
  console.log("PASS", line);
};
async function watch(p) {
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (a) => {
    if (a.type() === "error") errors.push(a.text());
  });
  p.on("response", (r) => {
    if (r.status() >= 400) missing.push(r.url());
  });
  p.on("request", (r) => {
    if (r.url().startsWith("http") && !r.url().startsWith(url))
      thirdParties.push(r.url());
  });
  await p.goto(url);
  await p.evaluate(() => document.fonts.ready);
}
const screenshot = async (p, name) =>
  p.screenshot({ path: "captures/" + name + ".png", animations: "disabled" });
const position = (p, id) =>
  p
    .locator(id)
    .evaluate((node) => window.scrollY + node.getBoundingClientRect().top);
const go = async (p, y) => {
  await p.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), y);
  await p.waitForTimeout(140);
};
const waitLabel = (p, s, label) =>
  p.waitForFunction(
    ([s, label]) =>
      document.querySelector(s)?.getAttribute("aria-label") === label,
    [s, label],
  );
const waitText = (p, s, value) =>
  p.waitForFunction(
    ([s, value]) => document.querySelector(s)?.textContent === value,
    [s, value],
  );
const shapes = [320, 390, 768, 1024, 1440];
try {
  await mkdir("captures", { recursive: true });
  for (const w of shapes) {
    const touch = w < 800;
    const context = await b.newContext({
      ...(touch ? devices["Pixel 7"] : {}),
      viewport: { width: w, height: w < 720 ? 844 : 900 },
      deviceScaleFactor: 1,
    });
    const p = await context.newPage();
    await watch(p);
    assert.ok(await p.evaluate(() => document.querySelector("audio").paused));
    assert.ok(await p.locator("h1").isVisible());
    assert.match(await p.title(), /Tidemurmur/);
    const valid = await p.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
      nav: [...document.querySelectorAll("a[href^='#']")].every(
        (a) => !!document.querySelector(a.getAttribute("href")),
      ),
    }));
    assert.ok(
      valid.width <= valid.viewport + 1,
      JSON.stringify({ w, ...valid }),
    );
    assert.ok(valid.nav);
    const broken = await p
      .locator("img")
      .evaluateAll((images) =>
        images.filter((i) => i.complete && !i.naturalWidth).map((i) => i.src),
      );
    assert.deepEqual(broken, []);
    const introductory = await p.locator(".hero").boundingBox();
    assert.ok(introductory.height < 1200);
    if (w === 390 || w === 1440) await screenshot(p, w + "-hero");
    const act = (selector) =>
      touch ? p.locator(selector).tap() : p.locator(selector).click();
    await act(".hero-primary");
    await waitLabel(p, ".hero-primary", "Pause Lunar Tide");
    await p.waitForFunction(
      () => document.querySelector("audio").currentTime > 0.17,
    );
    await act(".hero-primary");
    await waitLabel(p, ".hero-primary", "Play Lunar Tide");
    await go(p, await position(p, "#sound"));
    await act("[data-track='1']");
    await waitText(p, "#record-title", "Still Water");
    await p.waitForFunction(
      () => document.querySelector("audio").currentTime > 0.16,
    );
    await waitLabel(p, ".transport-play", "Pause Still Water");
    await go(
      p,
      w > 720
        ? await position(p, "#sound")
        : (await position(p, "#listen")) - 496,
    );
    await screenshot(p, w + "-sound");
    await act("#next-track");
    await waitText(p, "#record-title", "Pine Island");
    await p.waitForFunction(
      () => document.querySelector("audio").currentTime > 0.15,
    );
    await act("#mute");
    assert.equal(await p.locator("audio").evaluate((a) => a.muted), true);
    await act("#mute");
    await act(".transport-play");
    await waitLabel(p, ".transport-play", "Play Pine Island");
    await p.locator("#seek").focus();
    await p.keyboard.press("End");
    await p.waitForFunction(
      () => document.querySelector("audio").currentTime > 93,
    );
    assert.equal(await p.locator("audio").count(), 1);
    await go(p, (await position(p, "#player")) + 10);
    await act("[data-step='1']");
    await waitText(p, "#view-title", "A library of your own");
    assert.equal(await p.locator(".phone-scene .screen.show").count(), 1);
    if (w === 390 || w === 1440) await screenshot(p, w + "-inside");
    await act("[data-step='2']");
    await waitText(p, "#view-title", "Fall asleep to music");
    const nav = await p.locator("a[href='#top']").last();
    await nav.focus();
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => scrollY < 2);
    assert.equal(await p.locator("audio").evaluate((a) => a.paused), true);
    result(
      "layout + real media, controls, preview, hash navigation at " + w + " px",
    );
    await context.close();
  }
  {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    await watch(p);
    const getTransform = (selector) =>
      p.locator(selector).evaluate((el) => getComputedStyle(el).transform);
    const origin = await getTransform(".hero-device");
    await p.mouse.move(1050, 360);
    await p.waitForTimeout(190);
    const mouse = await getTransform(".hero-device");
    assert.notEqual(origin, mouse);
    await p.mouse.move(0, 0);
    await go(p, 320);
    const scrolled = await getTransform(".hero-device");
    assert.notEqual(origin, scrolled);
    const y = await position(p, "#player");
    await go(p, y + 20);
    const first = await getTransform(".phone-scene .device");
    await go(p, y + 360);
    const middle = await getTransform(".phone-scene .device");
    assert.notEqual(first, middle);
    await go(p, y + 610);
    await waitText(p, "#view-title", "Fall asleep to music");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.waitForFunction(
      () =>
        getComputedStyle(document.querySelector(".phone-scene .device"))
          .transform === "none",
    );
    await p.locator("[data-step='1']").click();
    await waitText(p, "#view-title", "A library of your own");
    assert.equal(await getTransform(".hero-device"), "none");
    assert.equal(await getTransform(".phone-scene .device"), "none");
    result(
      "hero pointer / scroll, chapter 3D / screen progression, live reduced motion",
    );
    await p.close();
  }
  {
    const ctx = await b.newContext({
      reducedMotion: "reduce",
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const p = await ctx.newPage();
    await watch(p);
    assert.equal(
      await p
        .locator(".hero-device")
        .evaluate((s) => getComputedStyle(s).transform),
      "none",
    );
    await p.keyboard.press("Tab");
    assert.equal(await p.locator(":focus").textContent(), "Skip to content");
    await p.keyboard.press("Enter");
    assert.equal(await p.evaluate(() => location.hash), "#main");
    await p.locator(".hero-secondary").first().tap();
    assert.equal(await p.evaluate(() => location.hash), "#player");
    await p.locator("[data-step='2']").tap();
    await waitText(p, "#view-title", "Fall asleep to music");
    result("touch + keyboard in static alternative from first paint");
    await ctx.close();
  }
  {
    const p = await b.newPage();
    await watch(p);
    await p.locator(".hero-primary").evaluate((btn) => {
      btn.addEventListener(
        "click",
        () => {
          const a = document.querySelector("audio");
          const ctx = new AudioContext();
          const analyser = ctx.createAnalyser();
          ctx.createMediaElementSource(a).connect(analyser);
          analyser.connect(ctx.destination);
          void ctx.resume();
          window.analyser = analyser;
        },
        { once: true },
      );
    });
    await p.locator(".hero-primary").click();
    for (let i = 0; i < 3; i++) {
      if (i) await p.locator("#next-track").click();
      await p.waitForFunction(
        () => document.querySelector("audio").currentTime > 1.3,
      );
      const peak = await p.evaluate(() => {
        const data = new Float32Array(window.analyser.fftSize);
        window.analyser.getFloatTimeDomainData(data);
        return Math.max(...data.map((x) => Math.abs(x)));
      });
      console.log("Decoded PCM peak", i + 1, peak.toFixed(5));
      assert.ok(peak > 0.005);
    }
    result("output samples non-silent for the three recordings");
    await p.close();
  }
  {
    const p = await b.newPage();
    await p.route("**/lunar.mp3", (r) => r.abort());
    await p.goto(url);
    await p.locator(".hero-primary").click();
    await p.locator("#audio-error").waitFor({ state: "visible" });
    assert.match(await p.locator("#audio-error").textContent(), /play|load/);
    await p.locator("[data-track='2']").click();
    await waitLabel(p, ".transport-play", "Pause Pine Island");
    assert.equal(await p.locator("#audio-error").isVisible(), false);
    result("blocked audio gets readable error and next track recovers");
    await p.close();
  }

  {
    const p = await b.newPage({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      isMobile: true,
    });
    const media = [];
    p.on("request", (r) => {
      if (r.url().endsWith(".mp3")) media.push(r.url());
    });
    await p.goto(pathToFileURL(resolve("site/index.html")).href);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    assert.equal(
      media.length,
      0,
      "preload=none must not fetch any recordings before interaction",
    );
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await p.locator(".hero-primary").tap();
    await waitLabel(p, ".hero-primary", "Pause Lunar Tide");
    await p.waitForFunction(
      () => document.querySelector("audio").currentTime > 0.18,
    );
    assert.equal(media.length, 1, "one active local recording");
    await p.locator(".hero-primary").tap();
    await waitLabel(p, ".hero-primary", "Play Lunar Tide");
    result(
      "no autoplay or idle audio download; direct local file opens and plays on a landscape viewport",
    );
    await p.close();
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(missing, []);
  assert.deepEqual(thirdParties, []);
  result("no uncaught errors, missing resources or external requests");
} finally {
  await b.close();
  server.close();
}
console.log(passed + " checks passed.");
