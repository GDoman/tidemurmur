import React, { useState } from "react";
import {
  ActivityIndicator,
  PanResponder,
  Platform,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import {
  AudioLines,
  ChevronDown,
  ChevronUp,
  Heart,
  Import,
  ListMusic,
  MoonStar,
  Music2,
  Plus,
  RotateCcw,
  SkipBack,
  SkipForward,
  Trash2,
  Waves,
  X,
  Check,
} from "lucide-react-native";
import { useDeck, type Deck } from "./useDeck";
import { next, clock, type Track } from "./model";
import {
  T,
  Button,
  Cover,
  Favorite,
  PlayButton,
  Scenery,
  Seek,
  Notice,
  Sheet,
  Reduced,
  useMotion,
  dark,
  ink,
  muted,
  accent,
  ice,
  center,
  row,
  spread,
} from "./ui";
const tabs = ["All tracks", "Favorites", "Imports"] as const;
const fonts = {
  regular: require("../assets/fonts/DMSans_400Regular.ttf"),
  medium: require("../assets/fonts/DMSans_500Medium.ttf"),
  semibold: require("../assets/fonts/DMSans_600SemiBold.ttf"),
  bold: require("../assets/fonts/DMSans_700Bold.ttf"),
  light: require("../assets/fonts/DMSans_300Light.ttf"),
};
type Panel = "library" | "timer" | null;
type Props = { d: Deck; close: () => void };
const timeLabel = (d: Deck) =>
  d.timer === "end"
    ? "Track end"
    : typeof d.timer === "number"
      ? clock(Math.ceil((d.timer - d.now) / 1000))
      : "";
function Library({ d, close }: Props) {
  const { width, height, fontScale } = useWindowDimensions(),
    small = width < 360 || fontScale > 1.16;
  const [tab, select] = useState<(typeof tabs)[number]>("All tracks");
  const [confirm, ask] = useState<Track | "reset" | null>(null);
  const list = d.tracks.filter(
    (t) =>
      tab === "All tracks" ||
      (tab === "Favorites" ? d.favorites.includes(t.id) : !t.wave),
  );
  const pick = async () => {
    if (await d.pick()) select("Imports");
  };
  const confirmText =
    confirm === "reset" ? "Reset library?" : "Remove this track?";
  if (confirm)
    return (
      <ScrollView style={{ paddingHorizontal: 24 }}>
        <T size={27} weight="semibold">
          {confirmText}
        </T>
        <T size={16} color={muted} style={{ paddingVertical: 16 }}>
          {confirm === "reset"
            ? "Clear favorites, playback position and imported copies? Your original files will stay on this device."
            : "Remove the copy of “" +
              confirm.title +
              "” from Tidemurmur? The original file will not change."}
        </T>
        <View style={spread}>
          <Button action={() => ask(null)} label="Keep library">
            <T>Cancel</T>
          </Button>
          <Button
            action={async () => {
              await d.remove(confirm === "reset" ? undefined : confirm);
              ask(null);
              select("All tracks");
            }}
            label="Confirm removal"
            disabled={d.busy}
          >
            <T color="#993d36" weight="bold">
              {confirm === "reset" ? "Reset" : "Remove"}
            </T>
          </Button>
        </View>
      </ScrollView>
    );
  const gap = small ? 16 : 23;
  return (
    <View style={{ height: Math.min(height * 0.7, 595), flexShrink: 1 }}>
      <View style={{ ...spread, paddingHorizontal: gap }}>
        <T
          size={small ? 28 : 32}
          weight="semibold"
          style={{ letterSpacing: -1.3, flexShrink: 1 }}
        >
          Library
        </T>
        <View style={row}>
          <Button
            label="Import audio"
            action={pick}
            disabled={d.busy}
            style={{ ...row, gap: 5, paddingHorizontal: small ? 5 : 12 }}
          >
            {d.busy ? (
              <ActivityIndicator color={accent} />
            ) : (
              <Plus size={19} color={accent} />
            )}
            <T weight="semibold" size={15} color={accent}>
              Import
            </T>
          </Button>
          <Button
            label="Close library"
            action={close}
            style={{ marginRight: -10 }}
          >
            <X size={21} color={muted} />
          </Button>
        </View>
      </View>
      <View
        style={{
          ...row,
          paddingHorizontal: gap,
          borderBottomWidth: 1,
          borderColor: "#d9e3e3",
          gap: small ? 14 : 24,
          marginTop: 8,
        }}
      >
        {tabs.map((name) => (
          <Button
            label={name}
            key={name}
            selected={name === tab}
            action={() => select(name)}
            style={{
              borderBottomWidth: 2,
              borderColor: tab === name ? accent : "transparent",
              flexShrink: 1,
            }}
          >
            <T
              size={small ? 14 : 15}
              weight="semibold"
              color={tab === name ? accent : muted}
            >
              {name}
            </T>
          </Button>
        ))}
      </View>
      <ScrollView
        key={tab}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: gap,
          paddingVertical: 14,
          flexGrow: 1,
        }}
      >
        {list.map((t) => (
          <View
            key={t.id}
            style={{ ...row, paddingVertical: 10, marginRight: -10 }}
          >
            <Button
              label={"Play " + t.title}
              action={() => {
                d.load(t, true);
                close();
              }}
              style={{
                ...row,
                justifyContent: "flex-start",
                gap: small ? 9 : 14,
                flex: 1,
              }}
            >
              <Cover item={t} size={small ? 44 : 54} />
              <View style={{ flex: 1, gap: 3 }}>
                <T
                  lines={1}
                  size={small ? 16 : 17}
                  color={t.id === d.current.id ? accent : ink}
                  weight="semibold"
                >
                  {t.title}
                </T>
                <T lines={1} size={13} color={muted}>
                  {t.artist} · {clock(t.length)}
                </T>
              </View>
              {d.current.id === t.id && !small && (
                <AudioLines color={accent} size={22} />
              )}
            </Button>
            <Favorite item={t} d={d} />
            {tab === "Imports" && (
              <Button label={"Remove " + t.title} action={() => ask(t)}>
                <Trash2 size={18} color={muted} />
              </Button>
            )}
          </View>
        ))}
        {!list.length && (
          <View style={{ ...center, flex: 1, gap: 10, paddingVertical: 20 }}>
            {tab === "Favorites" ? (
              <Heart color={muted} size={26} />
            ) : (
              <Import color={muted} size={25} />
            )}
            <T size={19}>
              {tab === "Favorites"
                ? "No favorites yet"
                : "Bring your own music"}
            </T>
            <T color={muted} size={14} style={{ textAlign: "center" }}>
              {tab === "Favorites"
                ? "Tap the heart beside a track to save it."
                : "MP3, WAV, AAC or M4A up to 40 MB.\nOnly a local copy is saved."}
            </T>
          </View>
        )}
        {tab === "All tracks" && (
          <View
            style={{ marginTop: "auto", alignItems: "center", paddingTop: 14 }}
          >
            <Button
              label="Reset library"
              action={() => ask("reset")}
              style={{ ...row, gap: 6 }}
            >
              <RotateCcw size={14} color={muted} />
              <T size={13} color={muted}>
                Reset library
              </T>
            </Button>
          </View>
        )}
      </ScrollView>
      <View
        style={{
          ...row,
          backgroundColor: "#e2efee",
          marginHorizontal: gap - 4,
          padding: 10,
          borderRadius: 24,
        }}
      >
        <Button
          label="Expand player"
          action={close}
          style={{ ...row, justifyContent: "flex-start", flex: 1, gap: 10 }}
        >
          <Cover item={d.current} size={46} />
          <View style={{ flex: 1, gap: 2 }}>
            <T lines={1} weight="semibold" size={16}>
              {d.current.title}
            </T>
            <T lines={1} color={muted} size={13}>
              {clock(d.position)} / {clock(d.current.length)}
            </T>
          </View>
        </Button>
        <PlayButton d={d} mini />
        <Button label="Next in mini player" action={() => d.step(1)}>
          <SkipForward size={20} color={dark} fill={dark} />
        </Button>
      </View>
    </View>
  );
}
function Timer({ d, close }: Props) {
  const opts = [1, 5, 10, 15, 30, 60];
  return (
    <ScrollView style={{ paddingHorizontal: 24 }}>
      <View style={spread}>
        <T size={28} weight="semibold" style={{ flexShrink: 1 }}>
          Sleep timer
        </T>
        <Button label="Close timer" action={close}>
          <X size={21} color={muted} />
        </Button>
      </View>
      <T color={muted} size={15} style={{ marginBottom: 22 }}>
        {d.timer
          ? "Pausing at " +
            (d.timer === "end"
              ? "the end of this track."
              : "the end of the countdown: " + timeLabel(d))
          : "When should the music pause?"}
      </T>
      <View
        style={{
          ...row,
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        {opts.map((m) => (
          <Button
            key={m}
            label={m + " min"}
            action={() => {
              d.arm(Date.now() + m * 60000);
              close();
            }}
            style={{
              borderRadius: 18,
              backgroundColor: "#e3eeed",
              width: "30%",
              paddingVertical: 14,
            }}
          >
            <T size={16}>{m} min</T>
          </Button>
        ))}
      </View>
      <Button
        label="End of track"
        action={() => {
          d.arm("end");
          close();
        }}
        style={{
          ...row,
          gap: 9,
          marginTop: 15,
          marginBottom: 8,
          backgroundColor: dark,
          borderRadius: 18,
          padding: 15,
        }}
      >
        {d.timer === "end" ? (
          <Check size={18} color="white" />
        ) : (
          <Music2 size={18} color="white" />
        )}
        <T color="white">End of track</T>
      </Button>
      {d.timer && (
        <Button
          label="Cancel timer"
          action={() => {
            d.arm(null);
            close();
          }}
        >
          <T color={accent}>Cancel timer</T>
        </Button>
      )}
    </ScrollView>
  );
}
function Player() {
  const d = useDeck(),
    reduced = useMotion();
  const { height, width, fontScale } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const small = height - top - bottom < 705 || width < 355 || fontScale > 1.18;
  const gap = small ? 18 : 26;
  const [panel, set] = useState<Panel>(null);
  const library = () => set("library"),
    close = () => set(null);
  const drag = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) =>
      g.dy < -8 && Math.abs(g.dx) < Math.abs(g.dy),
    onPanResponderRelease: (_, g) => {
      if (g.dy < -34) library();
    },
  });
  const up = next(d.tracks, d.tracks.indexOf(d.current), 1);
  const [loaded, fontError] = useFonts(fonts);
  if (!d.ready || (!loaded && !fontError))
    return (
      <View style={{ ...center, flex: 1, backgroundColor: dark }}>
        <ActivityIndicator color="white" />
      </View>
    );
  return (
    <Reduced.Provider value={reduced}>
      <View style={{ flex: 1, backgroundColor: dark }}>
        <StatusBar style="light" />
        <Scenery track={d.current} />
        <ScrollView
          aria-hidden={panel !== null}
          accessibilityElementsHidden={panel !== null}
          importantForAccessibility={panel ? "no-hide-descendants" : "auto"}
          bounces={false}
          contentContainerStyle={{ flexGrow: 1, alignItems: "center" }}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={{
              flexGrow: 1,
              width: "100%",
              maxWidth: 540,
              paddingTop: top + (small ? 7 : 13),
              paddingBottom: Math.max(bottom + 7, small ? 12 : 21),
              paddingHorizontal: gap,
            }}
          >
            <View style={{ ...spread, marginHorizontal: -10 }}>
              <Button label="Minimize player" action={library}>
                <ChevronDown color="white" size={25} />
              </Button>
              <View style={{ ...row, gap: 7 }}>
                <Waves size={23} strokeWidth={2} color="white" />
                <T size={18} color="white" weight="semibold">
                  Tidemurmur
                </T>
              </View>
              <Button label="Sleep timer" action={() => set("timer")}>
                <MoonStar
                  color={d.timer ? "#a1f4dd" : "white"}
                  strokeWidth={1.7}
                  size={23}
                />
                {d.timer && (
                  <View
                    style={{
                      position: "absolute",
                      top: 40,
                      alignItems: "center",
                      minWidth: 80,
                      right: -10,
                    }}
                  >
                    <T
                      color="white"
                      style={{ textShadowColor: dark, textShadowRadius: 5 }}
                      size={13}
                    >
                      {timeLabel(d)}
                    </T>
                  </View>
                )}
              </Button>
            </View>
            <View style={{ flex: 1, minHeight: small ? 126 : 190 }} />
            <View style={{ ...spread, marginRight: -8 }}>
              <View style={{ flex: 1 }}>
                <T
                  size={small ? 36 : 43}
                  lines={2}
                  color="white"
                  weight="semibold"
                  style={{
                    letterSpacing: -1.85,
                    lineHeight: small ? 41 : 51,
                    textShadowColor: "#021d25",
                    textShadowRadius: 14,
                  }}
                >
                  {d.current.title}
                </T>
                <T
                  size={small ? 16 : 18}
                  color="#e1eeef"
                  weight="regular"
                  style={{
                    marginTop: 3,
                    textShadowColor: dark,
                    textShadowRadius: 9,
                  }}
                >
                  {d.broken ? "Audio unavailable" : d.current.artist}
                </T>
              </View>
              <Favorite item={d.current} light d={d} />
            </View>
            <View style={{ marginTop: small ? 14 : 25 }}>
              <Seek d={d} compact={small} />
            </View>
            <View
              style={{
                ...row,
                justifyContent: "space-evenly",
                marginTop: small ? 12 : 21,
                marginBottom: small ? 20 : 33,
              }}
            >
              <Button label="Previous track" action={() => d.step(-1)}>
                <SkipBack color="white" fill="white" size={26} />
              </Button>
              <PlayButton d={d} compact={small} />
              <Button label="Next track" action={() => d.step(1)}>
                <SkipForward color="white" fill="white" size={26} />
              </Button>
            </View>
            <View
              {...drag.panHandlers}
              style={{
                ...row,
                backgroundColor: "rgba(202,235,237,.115)",
                borderRadius: 21,
                borderWidth: 1,
                borderColor: "rgba(223,245,247,.16)",
                paddingLeft: 10,
                paddingRight: 9,
                paddingVertical: small ? 4 : 7,
              }}
            >
              <Button
                label={"Play next: " + up.title}
                action={() => d.step(1, true)}
                style={{
                  ...row,
                  justifyContent: "flex-start",
                  flex: 1,
                  gap: 10,
                }}
              >
                <Cover item={up} size={40} />
                <View style={{ flex: 1 }}>
                  <T size={12} color={ice}>
                    Up next
                  </T>
                  <T lines={1} size={15} color="white">
                    {up.title}
                  </T>
                </View>
              </Button>
              <Button
                label="Library"
                action={library}
                style={{ ...row, paddingHorizontal: 6, gap: 7 }}
              >
                <ListMusic color="white" size={19} />
                <T weight="medium" color="white" size={14}>
                  Library
                </T>
                <ChevronUp size={15} color="white" />
              </Button>
            </View>
          </View>
        </ScrollView>
        {panel ? (
          <Sheet close={close} notice={d.notice}>
            {(dismiss) =>
              panel === "library" ? (
                <Library d={d} close={dismiss} />
              ) : (
                <Timer d={d} close={dismiss} />
              )
            }
          </Sheet>
        ) : (
          <Notice message={d.notice} />
        )}
      </View>
    </Reduced.Provider>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <Player />
    </SafeAreaProvider>
  );
}
