import { test, expect, type Page } from "@playwright/test";
import { resolve } from "node:path";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const tap = (p: Page, n: string) => button(p, n).tap();
const shot = async (p: Page, n: string) => {
  await p.waitForTimeout(580);
  await p.screenshot({ path: "screens/" + n + ".png" });
};
const seek = async (p: Page, f: number) => {
  await expect(p.getByRole("dialog")).toHaveCount(0);
  const rect = await p.getByLabel("Seek", { exact: true }).boundingBox();
  if (!rect) throw Error("Missing slider");
  await p.touchscreen.tap(rect.x + rect.width * f, rect.y + rect.height * 0.5);
};
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (err) => console.error("Uncaught", err.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 250));
  });
});
for (const [width, height] of [
  [320, 640],
  [390, 844],
  [430, 932],
]) {
  test("Playback, timer, queue and library " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height });
    if (width === 320) await p.emulateMedia({ reducedMotion: "reduce" });
    await p.goto("/");
    await expect(button(p, "Play")).toBeVisible();
    await shot(p, width + "-home");
    await tap(p, "Play");
    await expect(button(p, "Pause")).toBeVisible();
    await expect(p.getByText("0:01", { exact: true })).toBeVisible();
    await seek(p, 0.38);
    await shot(p, width + "-playing");
    await tap(p, "Pause");
    await expect(p.getByText(/^0:2[6789]$/)).toBeVisible();
    await tap(p, "Favorite Lunar Tide");
    await tap(p, "Next track");
    await expect(
      p.getByLabel("Favorite Still Water", { exact: true }),
    ).toBeVisible();
    await shot(p, width + "-water");
    await tap(p, "Previous track");
    await tap(p, "Library");
    await expect(button(p, "Play Lunar Tide")).toBeVisible();
    await shot(p, width + "-library");
    await tap(p, "Favorites");
    await expect(button(p, "Play Lunar Tide")).toBeVisible();
    await tap(p, "Unfavorite Lunar Tide");
    await expect(p.getByText("No favorites yet")).toBeVisible();
    await shot(p, width + "-empty");
    await tap(p, "All tracks");
    await tap(p, "Play Pine Island");
    await expect(button(p, "Pause")).toBeVisible();
    await shot(p, width + "-pine");
    await tap(p, "Minimize player");
    await tap(p, "Pause");
    await tap(p, "Next in mini player");
    await tap(p, "Expand player");
    await expect(button(p, "Favorite Lunar Tide")).toBeVisible();
    await tap(p, "Sleep timer");
    await shot(p, width + "-timer");
    await tap(p, "5 min");
    await tap(p, "Sleep timer");
    await tap(p, "Cancel timer");
    await expect(p.getByText("5:00")).toHaveCount(0);
  });
}
test("Import, duplicates, restart, removal, reset and missing file", async ({
  page: p,
}) => {
  await p.goto("/");
  await tap(p, "Library");
  await tap(p, "Imports");
  await expect(p.getByText("Bring your own music")).toBeVisible();
  const choose = async () => {
    const picking = p.waitForEvent("filechooser");
    await tap(p, "Import audio");
    return picking;
  };
  for (let i = 0; i < 2; i++) {
    const dialog = await choose();
    await dialog.setFiles(resolve("assets/water.mp3"));
    await expect(button(p, i ? "Play water (2)" : "Play water")).toBeVisible();
  }
  await shot(p, "390-import");
  await tap(p, "Favorite water (2)");
  await tap(p, "Play water (2)");
  await expect(button(p, "Pause")).toBeVisible();
  await seek(p, 0.5);
  await tap(p, "Pause");
  await expect(p.getByText(/^0:(39|40|41)$/)).toBeVisible();
  await p.waitForTimeout(300);
  await p.reload();
  await expect(button(p, "Unfavorite water (2)")).toBeVisible();
  await expect(button(p, "Play")).toBeVisible();
  await expect(p.getByText(/^0:(39|40|41)$/)).toBeVisible();
  await tap(p, "Library");
  await tap(p, "Imports");
  await tap(p, "Remove water (2)");
  await tap(p, "Keep library");
  await tap(p, "Remove water (2)");
  await tap(p, "Confirm removal");
  await expect(button(p, "Play water (2)")).toHaveCount(0);
  await p.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const conn = indexedDB.deleteDatabase("stillwave-audio");
        conn.onsuccess = () => resolve();
        conn.onerror = () => reject(conn.error);
      }),
  );
  await p.reload();
  await expect(p.getByText(/Missing local audio/)).toBeVisible();
  await tap(p, "Favorite Lunar Tide");
  await tap(p, "Library");
  await tap(p, "Reset library");
  await tap(p, "Confirm removal");
  await tap(p, "Expand player");
  await expect(button(p, "Favorite Lunar Tide")).toBeVisible();
});
test("Import cancellation, invalid and long duplicate-safe names", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 640 });
  await p.goto("/");
  await tap(p, "Library");
  await tap(p, "Imports");
  const choose = async () => {
    const chooser = p.waitForEvent("filechooser");
    await tap(p, "Import audio");
    return chooser;
  };
  await choose();
  await p.locator("input[type=file]").dispatchEvent("cancel");
  await expect(button(p, "Import audio")).toBeEnabled();
  await (
    await choose()
  ).setFiles({
    name: "invalid.mp3",
    mimeType: "audio/mpeg",
    buffer: Buffer.from("bad file"),
  });
  await expect(p.getByText(/Could not import/)).toBeVisible({ timeout: 11500 });
  await expect(p.getByText("Bring your own music")).toBeVisible();
  const name =
    "Ocean waves at midnight in the bay of a small island off the coast of Vancouver";
  await (
    await choose()
  ).setFiles({
    name: name + ".mp3",
    mimeType: "audio/mpeg",
    buffer: await (
      await import("node:fs/promises")
    ).readFile("assets/pine.mp3"),
  });
  await tap(p, "Play " + name);
  await expect(button(p, "Pause")).toBeVisible();
  await expect(button(p, "Library")).toBeInViewport();
  await shot(p, "320-long");
});
test("Decoded Web Audio output for each track, quick skips, seek boundaries", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      (window as any).track = this;
      return play.call(this);
    };
  });
  await p.goto("/");
  await tap(p, "Play");
  for (const title of ["Lunar Tide", "Still Water", "Pine Island"]) {
    await expect(button(p, "Favorite " + title)).toBeVisible();
    await expect(button(p, "Pause")).toBeVisible();
    const peak = await p.evaluate(async () => {
      const audio = (window as any).track as HTMLAudioElement;
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      const source = context.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(context.destination);
      await context.resume();
      await new Promise((resolve) => setTimeout(resolve, 900));
      const data = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(data);
      await context.close();
      return Math.max(...data.map((x) => Math.abs(x)));
    });
    console.log("Peak PCM " + title, peak);
    expect(peak).toBeGreaterThan(0.005);
    await tap(p, "Next track");
  }
  for (let i = 0; i < 5; i++) await tap(p, "Next track");
  await expect(button(p, "Favorite Pine Island")).toBeVisible();
  await tap(p, "Pause");
  await seek(p, 0.5);
  await p.getByLabel("Seek", { exact: true }).focus();
  await p.keyboard.press("ArrowLeft");
  await expect(p.getByText(/^0:4[23]$/)).toBeVisible();
});
test("End of track, timer stop, real countdown with advanced wall clock, resume", async ({
  page: p,
}) => {
  await p.goto("/");
  await tap(p, "Play");
  await tap(p, "Sleep timer");
  await tap(p, "End of track");
  await expect(p.getByText("Track end")).toBeVisible();
  await seek(p, 0.983);
  await expect(button(p, "Play")).toBeVisible();
  await expect(p.getByText("0:00")).toBeVisible();
  await tap(p, "Play");
  await seek(p, 0.985);
  await expect(button(p, "Favorite Still Water")).toBeVisible();
  await expect(button(p, "Pause")).toBeVisible();
  await tap(p, "Sleep timer");
  await tap(p, "1 min");
  await expect(p.getByText(/^(1:00|0:59)$/)).toBeVisible();
  await p.evaluate(() => {
    const now = Date.now();
    Date.now = () => now + 61000;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(button(p, "Play")).toBeVisible();
  await expect(button(p, "Favorite Still Water")).toBeVisible();
});
test("Sheet dismissal via gesture and Escape, safe width", async ({
  page: p,
}) => {
  await p.goto("/");
  await tap(p, "Library");
  await p.waitForTimeout(500);
  const box = await p.getByTestId("drag-handle").boundingBox();
  if (!box) throw Error("Missing handle");
  const client = await p.context().newCDPSession(p);
  const touch = async (
    type: "touchStart" | "touchMove" | "touchEnd",
    y: number,
  ) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x: box.x + 80, y }],
    });
  await touch("touchStart", box.y + 15);
  for (let i = 1; i <= 12; i++) await touch("touchMove", box.y + 15 + i * 12);
  await touch("touchEnd", 0);
  await expect(button(p, "Library")).toBeVisible();
  await tap(p, "Sleep timer");
  await p.keyboard.press("Escape");
  await expect(button(p, "Sleep timer")).toBeVisible();
  expect(
    await p.evaluate(() => document.body.scrollWidth <= window.innerWidth),
  ).toBe(true);
});
test("Finger scrub, large type and gesture open", async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 640 });
  await p.goto("/");
  await expect(button(p, "Play")).toBeVisible();
  await p.addStyleTag({
    content:
      '[dir="auto"][style*="font-size: 15px"]{font-size:18px !important}[dir="auto"][style*="font-size: 16px"]{font-size:19px !important}[dir="auto"][style*="font-size: 14px"]{font-size:17px !important}[dir="auto"][style*="font-size: 36px"]{font-size:43px !important}',
  });
  const s = await p.getByRole("slider").boundingBox();
  if (!s) throw Error("Missing slider");
  const client = await p.context().newCDPSession(p);
  const drag = async (x: number, y: number, dx: number, dy: number) => {
    const touch = async (
      type: "touchStart" | "touchMove" | "touchEnd",
      i: number,
    ) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          type === "touchEnd"
            ? []
            : [{ x: x + (dx * i) / 12, y: y + (dy * i) / 12 }],
      });
    await touch("touchStart", 0);
    for (let i = 1; i <= 12; i++) await touch("touchMove", i);
    await touch("touchEnd", 12);
  };
  await drag(s.x + s.width * 0.25, s.y + s.height * 0.5, s.width * 0.5, 0);
  await expect(p.getByText(/^0:5[34]$/)).toBeVisible();
  await shot(p, "320-enlarged");
  const rect = await button(p, "Library").boundingBox();
  if (!rect) throw Error("Missing library");
  await drag(rect.x + 15, rect.y + 22, 0, -103);
  await expect(button(p, "Play Lunar Tide")).toBeVisible();
  await shot(p, "320-enlarged-library");
});
test("Background pause and expired countdown on foreground restoration", async ({
  page: p,
}) => {
  await p.goto("/");
  await tap(p, "Play");
  await tap(p, "Sleep timer");
  await tap(p, "1 min");
  await expect(p.getByRole("dialog")).toHaveCount(0);
  await expect(button(p, "Pause")).toBeVisible();
  await p.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(button(p, "Play")).toBeVisible();
  await p.evaluate(() => {
    const now = Date.now();
    Date.now = () => now + 90000;
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(button(p, "Play")).toBeVisible();
  await tap(p, "Sleep timer");
  await expect(p.getByText("When should the music pause?")).toBeVisible();
});
