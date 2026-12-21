import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from "expo-audio";
import { getDocumentAsync } from "expo-document-picker";
import * as Haptics from "expo-haptics";
import {
  clamp,
  expired,
  extension,
  label,
  next,
  parsePrefs,
  toggle,
  type Timer,
  type Track,
} from "./model";
import { originals, imported } from "./catalog";
import * as files from "./files";
const KEY = "stillwave:v1";
const haptic = () => {
  if (Platform.OS !== "web") void Haptics.selectionAsync().catch(() => {});
};
// Reject invalid files before adding anything to the persistent collection.
async function inspect(uri: string) {
  const probe = createAudioPlayer(uri);
  try {
    return await new Promise<number>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Timeout")), 10000);
      const check = (length: number, error?: string | null) => {
        if (error) {
          clearTimeout(timeout);
          reject(new Error(error));
        } else if (Number.isFinite(length) && length > 0) {
          clearTimeout(timeout);
          resolve(length);
        }
      };
      probe.addListener("playbackStatusUpdate", (s) =>
        check(s.duration, s.error),
      );
      check(probe.duration);
    });
  } finally {
    probe.remove();
  }
}
export function useDeck() {
  const [tracks, setTracks] = useState(originals),
    [current, setCurrent] = useState(originals[0]);
  const [favorites, setFavorites] = useState<string[]>([]),
    [position, setPosition] = useState(0),
    [playing, setPlaying] = useState(false);
  const [timer, setTimer] = useState<Timer>(null),
    [now, setNow] = useState(Date.now);
  const [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);
  const queue = useRef(originals),
    chosen = useRef(originals[0]),
    hearts = useRef<string[]>([]),
    rollback = useRef(0);
  const player = useRef<AudioPlayer | null>(null),
    detach = useRef(() => {}),
    timerRef = useRef<Timer>(null);
  const canSave = useRef(false);
  const mounted = useRef(false),
    writing = useRef(Promise.resolve()),
    importing = useRef(false);
  function persist() {
    if (!canSave.current) return;
    const raw = JSON.stringify({
      imports: queue.current
        .filter((t) => !t.wave)
        .map(({ id, title, length }) => ({ id, title, length })),
      favorites: hearts.current,
      current: chosen.current.id,
      position: rollback.current,
    });
    writing.current = writing.current
      .then(() => AsyncStorage.setItem(KEY, raw))
      .catch(() =>
        setNotice("Storage unavailable. Changes may not survive a restart."),
      );
  }
  function bookmark(s: number) {
    rollback.current = s;
    setPosition(s);
  }
  function arm(t: Timer) {
    timerRef.current = t;
    setTimer(t);
    setNow(Date.now());
    haptic();
  }
  function due(finished = false) {
    if (!expired(timerRef.current, Date.now(), finished)) return false;
    arm(null);
    player.current?.pause();
    setPlaying(false);
    if (finished) {
      bookmark(0);
      void player.current?.seekTo(0).catch(() => {});
    }
    persist();
    return true;
  }
  function load(track: Track, autoplay: boolean, initial = 0) {
    detach.current();
    chosen.current = track;
    setCurrent(track);
    setBroken(false);
    setPlaying(false);
    bookmark(initial);
    let p: AudioPlayer;
    try {
      p = createAudioPlayer(track.source, { updateInterval: 140 });
    } catch {
      setBroken(true);
      setNotice("Audio unavailable. Choose another track.");
      return;
    }
    player.current = p;
    let restore = initial > 0,
      seeking = false,
      ended = false;
    const sub = p.addListener("playbackStatusUpdate", (s) => {
      if (player.current !== p) return;
      if (s.error) {
        setPlaying(false);
        setBroken(true);
        setNotice("Cannot play this recording. Try again or choose another.");
        return;
      }
      if (s.didJustFinish) {
        if (ended) return;
        ended = true;
        if (!due(true)) step(1, true);
        return;
      }
      if (s.currentTime < track.length - 0.2) ended = false;
      if (restore && s.duration > 0) {
        restore = false;
        seeking = true;
        void p
          .seekTo(clamp(initial, s.duration))
          .catch(() => {})
          .finally(() => {
            seeking = false;
          });
      }
      if (!restore && !seeking) bookmark(clamp(s.currentTime, track.length));
      setPlaying(s.playing);
    });
    detach.current = () => {
      sub.remove();
      player.current = null;
      p.remove();
      detach.current = () => {};
    };
    if (autoplay) p.play();
    persist();
  }
  function step(delta: number, play = player.current?.playing ?? false) {
    const list = queue.current;
    const item = next(list, list.indexOf(chosen.current), delta);
    load(item, play);
    haptic();
  }
  function play() {
    const p = player.current;
    if (!p || broken) {
      load(chosen.current, true);
      return;
    }
    if (p.playing) {
      p.pause();
      persist();
    } else {
      if (due()) return;
      p.play();
    }
  }
  function seek(s: number) {
    const p = player.current;
    if (!p) return;
    const to = clamp(s, chosen.current.length - 0.045);
    bookmark(to);
    void p
      .seekTo(to)
      .then(() => {
        if (player.current === p) persist();
      })
      .catch(() => {
        if (player.current === p) setNotice("Could not seek this track.");
      });
  }
  function favorite(id: string) {
    hearts.current = toggle(hearts.current, id);
    setFavorites(hearts.current);
    persist();
    haptic();
  }
  function list(items: Track[]) {
    queue.current = items;
    setTracks(items);
    hearts.current = hearts.current.filter((id) =>
      items.some((t) => t.id === id),
    );
    setFavorites(hearts.current);
  }
  async function pick() {
    if (!canSave.current) {
      setNotice("Storage unavailable. Reopen to import music.");
      return false;
    }
    if (importing.current) return false;
    importing.current = true;
    setBusy(true);
    setNotice("");
    let uri = "";
    try {
      const result = await getDocumentAsync({
        type: "audio/*",
        copyToCacheDirectory: true,
        multiple: false,
        base64: false,
      });
      if (result.canceled) return false;
      const asset = result.assets[0];
      uri = asset.uri;
      const ext = extension(asset.name, asset.size);
      if (!ext) {
        setNotice("Choose an MP3, WAV, AAC or M4A up to 40 MB.");
        return false;
      }
      const length = await inspect(uri);
      const id = "local-" + Date.now().toString(36) + "." + ext;
      const source = await files.save(id, asset);
      list([
        ...queue.current,
        imported(
          { id, title: label(asset.name, queue.current), length },
          source,
        ),
      ]);
      persist();
      haptic();
      return true;
    } catch {
      setNotice("Could not import that file. Try a playable MP3.");
      return false;
    } finally {
      if (uri) files.release(uri);
      setBusy(false);
      importing.current = false;
    }
  }
  async function remove(t?: Track) {
    if (importing.current || t?.wave) return;
    importing.current = true;
    setBusy(true);
    try {
      if (!t || t.id === chosen.current.id) load(originals[0], false);
      if (!t) {
        hearts.current = [];
        arm(null);
      }
      for (const item of queue.current.filter(
        (x) => !x.wave && (!t || x.id === t.id),
      )) {
        await files.forget(item.id, String(item.source));
        list(queue.current.filter((x) => x.id !== item.id));
      }
      list(queue.current);
      haptic();
    } catch {
      setNotice("Could not remove a local copy. Please retry.");
    } finally {
      persist();
      setBusy(false);
      importing.current = false;
    }
  }
  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    const onState = AppState.addEventListener("change", (state) => {
      if (!mounted.current || !player.current) return;
      if (state === "active") due();
      else {
        player.current.pause();
        persist();
      }
    });
    void (async () => {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: false,
          interruptionMode: "doNotMix",
        }).catch(() => {});
        const prefs = parsePrefs(await AsyncStorage.getItem(KEY));
        const loaded = [...originals];
        for (const m of prefs.imports) {
          const uri = await files.restore(m.id);
          if (uri) loaded.push(imported(m, uri));
        }
        if (cancelled) return;
        if (loaded.length < originals.length + prefs.imports.length)
          setNotice(
            "Missing local audio was removed. Import it again to restore it.",
          );
        canSave.current = true;
        hearts.current = prefs.favorites;
        list(loaded);
        const target = loaded.find((t) => t.id === prefs.current);
        load(
          target ?? originals[0],
          false,
          target ? clamp(prefs.position, target.length - 0.1) : 0,
        );
      } catch {
        if (!cancelled) {
          setNotice("Storage unavailable. Showing built-in tracks.");
          load(originals[0], false);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    const save = setInterval(() => {
      if (player.current?.playing) persist();
    }, 3000);
    return () => {
      cancelled = true;
      mounted.current = false;
      detach.current();
      onState.remove();
      clearInterval(save);
      queue.current
        .filter((x) => !x.wave)
        .forEach((x) => files.release(String(x.source)));
    };
  }, []);
  useEffect(() => {
    if (typeof timer !== "number") return;
    const handle = setInterval(() => {
      setNow(Date.now());
      due();
    }, 250);
    return () => clearInterval(handle);
  }, [timer]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(id);
  }, [notice]);
  return {
    ready,
    tracks,
    current,
    favorites,
    timer,
    now,
    playing,
    position,
    busy,
    notice,
    broken,
    load,
    step,
    play,
    seek,
    favorite,
    pick,
    remove,
    arm,
  };
}
export type Deck = ReturnType<typeof useDeck>;
