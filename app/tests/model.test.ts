import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clamp,
  clock,
  next,
  toggle,
  expired,
  parsePrefs,
  label,
  extension,
} from "../src/model";
import waves from "../assets/waves.json";
const demo = { id: "local-x12.mp3", title: "Night", length: 32 };
test("Wrap backwards through queue", () =>
  assert.equal(next(["a", "b", "c"], 0, -1), "c"));
test("Repeated skips and single track", () => {
  assert.equal(next(["a", "b", "c"], 1, 14), "a");
  assert.equal(next(["a"], 0, -3), "a");
});
test("Clamp seeks to valid range", () => {
  assert.equal(clamp(-2, 72), 0);
  assert.equal(clamp(33.456, 72), 33.456);
  assert.equal(clamp(90, 72), 72);
  assert.equal(clamp(NaN, 72), 0);
});
test("Time labels at boundaries", () =>
  assert.deepEqual([0, 5.9, 59.9, 60, 3599, 3600].map(clock), [
    "0:00",
    "0:05",
    "0:59",
    "1:00",
    "59:59",
    "60:00",
  ]));
test("Favorites reversible without mutation", () => {
  const old = ["a"];
  const newList = toggle(old, "b");
  assert.deepEqual(old, ["a"]);
  assert.deepEqual(newList, ["a", "b"]);
  assert.deepEqual(toggle(newList, "b"), old);
});
test("Deadline handles early ticks, exactly on deadline and delayed background return", () => {
  assert.equal(expired(60000, 59999), false);
  assert.equal(expired(60000, 60000), true);
  assert.equal(expired(60000, 87000), true);
});
test("End of track only stops on completion", () => {
  assert.equal(expired("end", 1e9), false);
  assert.equal(expired("end", 100, true), true);
  assert.equal(expired(null, 100, true), false);
  assert.equal(expired(200, 100, true), false);
});
test("Reject empty, corrupt or unrecognized preferences", () => {
  for (const bad of ["{", "[3]", "{}", "null", null])
    assert.deepEqual(parsePrefs(bad), {
      current: "lunar",
      favorites: [],
      imports: [],
      position: 0,
    });
});
test("Sanitize saved metadata: no path traversal or invalid durations", () => {
  const imports = [
    demo,
    demo,
    { ...demo, id: "../private.mp3" },
    { ...demo, id: "local-fff.mp3", length: -1 },
    null,
  ];
  const state = parsePrefs(
    JSON.stringify({
      imports,
      favorites: ["a", 42],
      current: demo.id,
      position: 23.1,
    }),
  );
  assert.deepEqual(state, {
    imports: [demo],
    favorites: ["a"],
    current: demo.id,
    position: 23.1,
  });
});
test("Uniquely label duplicates, case insensitive", () => {
  assert.equal(
    label("night.m4a", [demo, { ...demo, title: "Night (2)" }]),
    "night (3)",
  );
  assert.equal(label("  .mp3", []), "Untitled");
});
test("File types and limits", () => {
  assert.equal(extension("A.MP3", 40 * 1024 * 1024), "mp3");
  assert.equal(extension("A.wav", 40 * 1024 * 1024 + 1), null);
  assert.equal(extension("A.wav", 0), null);
  assert.equal(extension("A.csv"), null);
});
test("Each original waveform is distinct, normalized and finite", () => {
  assert.equal(new Set(Object.values(waves).map((v) => v.join(","))).size, 3);
  for (const v of Object.values(waves)) {
    assert.equal(v.length, 86);
    assert.ok(v.every((n) => Number.isFinite(n) && n >= 0 && n <= 100));
    assert.equal(Math.max(...v), 100);
  }
});
