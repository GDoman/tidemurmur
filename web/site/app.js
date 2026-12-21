"use strict";

const get = (s) => document.querySelector(s);
const all = (s) => [...document.querySelectorAll(s)];
const unit = (v) => Math.min(1, Math.max(0, v));
const format = (seconds) => {
  const whole = Math.max(0, Math.floor(Number(seconds) || 0));
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
};
const audio = get("#audio");
const seek = get("#seek");
const mute = get("#mute");
const wave = get(".waveform");
const toggles = all("[data-toggle]");
const trackButtons = all("[data-track]");
const songs = [
  ["lunar", "Lunar Tide", "Nora Vale", 72],
  ["water", "Still Water", "Eli Marlow", 80],
  ["pine", "Pine Island", "North Cove", 96],
];
let current = 0,
  selected = false,
  pending = false,
  request = 0,
  bars = [],
  barCount = 0;
const icon = (button, name) =>
  button.querySelector("use").setAttribute("href", "#" + name);
const duration = () =>
  Number.isFinite(audio.duration) && audio.duration > 0
    ? audio.duration
    : songs[current][3];

function updatePosition() {
  const length = duration();
  const elapsed = Math.min(audio.currentTime, length);
  const completed = Math.floor(unit(elapsed / length) * bars.length);
  seek.max = length;
  seek.value = elapsed;
  seek.setAttribute(
    "aria-valuetext",
    format(elapsed) + " of " + format(length),
  );
  get("#elapsed").textContent = format(elapsed);
  get("#duration").textContent = format(Math.round(length));
  for (
    let i = Math.min(completed, barCount);
    i < Math.max(completed, barCount);
    i++
  ) {
    bars[i].classList.toggle("active", i < completed);
  }
  barCount = completed;
}
function updateButtons() {
  const song = songs[current];
  const playing = !audio.paused && !audio.ended;
  const action = pending ? "Cancel loading" : playing ? "Pause" : "Play";
  for (const button of toggles) {
    icon(button, pending || playing ? "pause" : "play");
    button.setAttribute("aria-label", action + " " + song[1]);
  }
  get("[data-hero-label]").textContent = pending
    ? "Loading " + song[1] + "…"
    : playing
      ? "Pause " + song[1]
      : current
        ? "Play " + song[1]
        : "Play soundscape";
  trackButtons.forEach((button, i) => {
    const active = i === current && (pending || playing);
    button.closest(".track").classList.toggle("is-playing", active);
    icon(button, active ? "pause" : "play");
    button.setAttribute(
      "aria-label",
      (active ? action : "Play") + " " + songs[i][1],
    );
  });
}
function error(text) {
  const message = get("#audio-error");
  message.textContent = text;
  message.hidden = !text;
  const heroMessage = get("#hero-error");
  heroMessage.textContent = text;
  heroMessage.hidden = !text;
}
function load(index) {
  request++;
  pending = false;
  audio.pause();
  audio.preload = "none";
  current = index;
  selected = true;
  const [file, title, artist] = songs[index];
  audio.src = "assets/" + file + ".mp3";
  get("#record-art").src = "assets/" + file + ".webp";
  get("#record-title").textContent = title;
  get("#record-artist").textContent = artist;
  bars = (typeof envelopes === "undefined" ? [] : envelopes[file]).map((v) => {
    const item = document.createElement("i");
    item.style.height = Math.max(6, v) + "%";
    return item;
  });
  wave.replaceChildren(...bars);
  barCount = 0;
  error("");
  updatePosition();
  updateButtons();
}
async function play() {
  if (!selected || audio.error) load(current);
  const token = ++request;
  pending = true;
  error("");
  updateButtons();
  try {
    await audio.play();
  } catch (reason) {
    if (token === request && reason.name !== "AbortError") {
      error("That recording couldn't play. Try again or choose another track.");
    }
  } finally {
    if (token === request) {
      pending = false;
      updateButtons();
    }
  }
}
function step(n) {
  const playing = pending || !audio.paused;
  load((current + n + songs.length) % songs.length);
  if (playing) void play();
}
function toggle() {
  if (pending || (!audio.paused && !audio.ended)) {
    request++;
    pending = false;
    audio.pause();
    updateButtons();
  } else void play();
}
toggles.forEach((button) => button.addEventListener("click", toggle));
trackButtons.forEach((button, i) =>
  button.addEventListener("click", () => {
    if (i !== current) {
      load(i);
      void play();
    } else toggle();
  }),
);
get("#previous").addEventListener("click", () => step(-1));
get("#next-track").addEventListener("click", () => step(1));
mute.addEventListener("click", () => {
  audio.muted = !audio.muted;
  icon(mute, audio.muted ? "muted" : "volume");
  mute.setAttribute("aria-label", audio.muted ? "Unmute" : "Mute");
});
seek.addEventListener("input", () => {
  const position = Number(seek.value);
  const token = request;
  if (audio.readyState) {
    audio.currentTime = position;
    updatePosition();
  } else {
    audio.addEventListener(
      "loadedmetadata",
      () => {
        if (token === request)
          audio.currentTime = Math.min(position, duration());
      },
      { once: true },
    );
    audio.preload = "metadata";
    audio.load();
  }
});
audio.addEventListener("timeupdate", updatePosition);
audio.addEventListener("loadedmetadata", updatePosition);
audio.addEventListener("seeked", updatePosition);
audio.addEventListener("pause", updateButtons);
audio.addEventListener("playing", updateButtons);
audio.addEventListener("ended", () => {
  updatePosition();
  updateButtons();
});
audio.addEventListener("error", () => {
  pending = false;
  updateButtons();
  error("Couldn't load this recording. Try again or choose another track.");
});
load(0);

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const fine = matchMedia("(hover: hover) and (pointer: fine)");
const compact = matchMedia("(max-width: 720px)");
const walkthrough = get(".walkthrough");
const stage = get(".stage");
const hero = get(".hero");
const buttons = all("[data-step]");
const screens = all(".phone-scene .screen");
const panels = [
  [
    "The full-screen player",
    "A landscape fills the display. The waveform follows the music, and the rest fades into the background.",
    "Now playing",
  ],
  [
    "A library of your own",
    "Keep favorites and bring your own tracks. Imported files stay on your device.",
    "Library",
  ],
  [
    "Fall asleep to music",
    "Pick a few minutes or let the current piece finish on its own. The sleep timer takes it from there.",
    "Sleep timer",
  ],
];
let active = -1,
  manual = null,
  frame = 0,
  pX = 0,
  pY = 0,
  targetX = 0,
  targetY = 0,
  focusedOn = null;
const heroDevice = get(".hero-device");
const insideDevice = get(".phone-scene .device");
function show(index) {
  if (index === active) return;
  active = index;
  buttons.forEach((button, n) =>
    button.setAttribute("aria-pressed", String(n === index)),
  );
  screens.forEach((screen, n) => {
    screen.classList.toggle("show", n === index);
    screen.setAttribute("aria-hidden", String(n !== index));
  });
  get("#view-title").textContent = panels[index][0];
  get("#view-copy").textContent = panels[index][1];
  get("#figure-name").textContent = panels[index][2];
  get("#figure-index").textContent = get(".step-index").textContent =
    "0" + (index + 1);
}
buttons.forEach((button, index) => {
  button.addEventListener("click", () => {
    manual = { index, y: window.scrollY };
    show(index);
    queue();
  });
});
function queue() {
  if (!frame) frame = requestAnimationFrame(paint);
}
function input(event, parent) {
  if (reduced.matches || !fine.matches || event.pointerType === "touch") return;
  const box = parent.getBoundingClientRect();
  focusedOn = parent;
  targetX = ((event.clientX - box.left) / box.width - 0.5) * 2;
  targetY = ((event.clientY - box.top) / box.height - 0.5) * 2;
  queue();
}
for (const el of [hero, stage]) {
  el.addEventListener("pointermove", (event) => input(event, el), {
    passive: true,
  });
  el.addEventListener("pointerleave", () => {
    targetX = 0;
    targetY = 0;
    queue();
  });
}
function render(element, x, y, z) {
  const str =
    "rotateX(" +
    x.toFixed(2) +
    "deg) rotateY(" +
    y.toFixed(2) +
    "deg) rotateZ(" +
    z.toFixed(2) +
    "deg)";
  if (element.style.transform !== str) element.style.transform = str;
}
function paint() {
  frame = 0;
  if (reduced.matches) {
    heroDevice.style.removeProperty("transform");
    insideDevice.style.removeProperty("transform");
    return;
  }
  const h = window.innerHeight;
  const {
    top: heroTop,
    height: heroHeight,
    bottom: heroBottom,
  } = hero.getBoundingClientRect();
  const { top, height, bottom } = walkthrough.getBoundingClientRect();
  pX += (targetX - pX) * 0.17;
  pY += (targetY - pY) * 0.17;
  if (heroBottom > 0) {
    const progress = unit(-heroTop / (heroHeight * 0.83));
    const pointerX = focusedOn === hero ? pX : 0;
    const pointerY = focusedOn === hero ? pY : 0;
    const lift = compact.matches ? 0.54 : 1;
    render(
      heroDevice,
      9 - lift * progress * 18 - pointerY * 4.5,
      -27 + lift * progress * 58 + pointerX * 11,
      -9 + lift * progress * 15 + pointerX * 1.8,
    );
  }
  if (top < h && bottom > 0) {
    const section = compact.matches
      ? unit((h * 0.58 - top) / height)
      : unit(-top / Math.max(1, height - stage.offsetHeight));
    const pointerX = focusedOn === stage ? pX : 0;
    const pointerY = focusedOn === stage ? pY : 0;
    if (manual && Math.abs(window.scrollY - manual.y) > 85 && !compact.matches)
      manual = null;
    if (!manual && !compact.matches)
      show(section > 0.77 ? 2 : section > 0.29 ? 1 : 0);
    // Rotate through the back once on wide screens in the middle of the chapter.
    const flip = unit((section - 0.29) / 0.45);
    const eased = flip * flip * (3 - 2 * flip);
    const spin = compact.matches ? 10 * section : 360 * eased;
    render(
      insideDevice,
      7 - section * 11 - 4.5 * pointerY,
      -22 + section * 36 + spin + 11 * pointerX,
      -7 + section * 13 + 1.9 * pointerX,
    );
  }
  if (Math.abs(targetX - pX) + Math.abs(targetY - pY) > 0.004) queue();
}
show(0);
for (const query of [reduced, fine, compact])
  query.addEventListener("change", () => {
    targetX = targetY = pX = pY = 0;
    queue();
  });
window.addEventListener("scroll", queue, { passive: true });
window.addEventListener("resize", queue, { passive: true });
queue();
