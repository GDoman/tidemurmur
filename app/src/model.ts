export type Meta = { id: string; title: string; length: number };
export type Track = Meta & {
  art: number;
  source: number | string;
  artist: string;
  wave?: number[];
};
export type Timer = number | "end" | null;
export function expired(timer: Timer, now: number, finished = false) {
  return typeof timer === "number" ? now >= timer : timer === "end" && finished;
}
export function clamp(value: number, limit: number) {
  return Number.isFinite(value) && Number.isFinite(limit)
    ? Math.max(0, Math.min(limit, value))
    : 0;
}
export function clock(seconds: number) {
  const s = Math.floor(clamp(seconds, 360000));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
export function next<T>(list: T[], index: number, delta: number) {
  return list[(((index + delta) % list.length) + list.length) % list.length];
}
export function toggle(favorites: string[], id: string) {
  return favorites.includes(id)
    ? favorites.filter((x) => x !== id)
    : favorites.concat(id);
}
export function label(filename: string, tracks: Meta[]) {
  const stem =
    filename
      .replace(/\.[^.]+$/, "")
      .replace(/[_\s]+/g, " ")
      .trim()
      .slice(0, 110) || "Untitled";
  const used = new Set(tracks.map((x) => x.title.toLowerCase()));
  let name = stem;
  for (let i = 2; used.has(name.toLowerCase()); i++)
    name = stem + " (" + i + ")";
  return name;
}
export function extension(filename: string, size = 1) {
  const ext = filename.split(".").pop()?.toLowerCase();
  if (
    !ext ||
    !["mp3", "m4a", "aac", "wav"].includes(ext) ||
    size <= 0 ||
    size > 40 * 1024 * 1024
  )
    return null;
  return ext;
}
export function parsePrefs(raw: string | null) {
  const empty = {
    imports: [] as Meta[],
    favorites: [] as string[],
    current: "lunar",
    position: 0,
  };
  if (!raw) return empty;
  try {
    const obj = JSON.parse(raw);
    if (!Array.isArray(obj?.imports) || !Array.isArray(obj?.favorites))
      return empty;
    const seen = new Set<string>();
    const imports: Meta[] = obj.imports.filter(
      (m: Meta) =>
        m &&
        typeof m.id === "string" &&
        /^local-[a-z0-9]+\.(?:mp3|wav|m4a|aac)$/.test(m.id) &&
        typeof m.title === "string" &&
        m.title.length <= 130 &&
        Number.isFinite(m.length) &&
        m.length > 0 &&
        !seen.has(m.id) &&
        seen.add(m.id),
    );
    return {
      imports,
      favorites: obj.favorites.filter(
        (x: unknown) => typeof x === "string",
      ) as string[],
      current: typeof obj.current === "string" ? obj.current : "lunar",
      position: clamp(obj.position, 360000),
    };
  } catch {
    return empty;
  }
}
