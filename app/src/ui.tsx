import React, {
  useMemo,
  useEffect,
  useRef,
  useState,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Heart, Music2, Pause, Play } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { originals } from "./catalog";
import { clock, clamp, type Track } from "./model";
import type { Deck } from "./useDeck";
export const dark = "#072831",
  ink = "#143a40",
  accent = "#176c70",
  muted = "#526e71",
  paper = "#f6faf9",
  ice = "#c7dfe0";
export const row: ViewStyle = { flexDirection: "row", alignItems: "center" };
export const spread: ViewStyle = { ...row, justifyContent: "space-between" };
export const center: ViewStyle = {
  alignItems: "center",
  justifyContent: "center",
};
export const absolute = StyleSheet.absoluteFill;
export const Reduced = createContext(true);
export function useMotion() {
  const [reduce, set] = useState(true);
  useEffect(() => {
    if (Platform.OS === "web") {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      const update = () => set(mq.matches);
      update();
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }
    void AccessibilityInfo.isReduceMotionEnabled().then(set);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", set);
    return () => sub.remove();
  }, []);
  return reduce;
}
export function T({
  children,
  size = 16,
  color = ink,
  weight = "medium",
  style,
  lines,
}: {
  children: ReactNode;
  size?: number;
  color?: string;
  weight?: "medium" | "regular" | "bold" | "light" | "semibold";
  style?: TextStyle;
  lines?: number;
}) {
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      numberOfLines={lines}
      style={{
        color,
        fontFamily: weight,
        fontSize: size,
        letterSpacing: -size * 0.022,
        ...style,
      }}
    >
      {children}
    </Text>
  );
}
export function Button({
  children,
  label,
  action,
  style,
  disabled,
  selected,
}: {
  children: ReactNode;
  label: string;
  action: () => void;
  style?: ViewStyle;
  disabled?: boolean;
  selected?: boolean;
}) {
  const reduced = useContext(Reduced);
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={action}
      style={({ pressed }) => ({
        ...center,
        minWidth: 48,
        minHeight: 48,
        ...style,
        opacity: disabled ? 0.55 : pressed ? 0.72 : 1,
        transform: pressed && !reduced ? [{ scale: 0.97 }] : undefined,
      })}
    >
      {children}
    </Pressable>
  );
}
export function Cover({ item, size = 52 }: { item: Track; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.22,
        overflow: "hidden",
        backgroundColor: dark,
        ...center,
      }}
    >
      {item.wave ? (
        <Image
          source={item.art}
          style={{
            width: size,
            height: size * 2.15,
            position: "absolute",
            top: -size * 0.31,
          }}
        />
      ) : (
        <Music2 color={ice} size={size * 0.48} />
      )}
    </View>
  );
}
export function Favorite({
  d,
  item,
  light = false,
}: {
  d: Deck;
  item: Track;
  light?: boolean;
}) {
  const saved = d.favorites.includes(item.id);
  const c = light ? "white" : saved ? accent : muted;
  return (
    <Button
      label={(saved ? "Unfavorite " : "Favorite ") + item.title}
      action={() => d.favorite(item.id)}
      selected={saved}
    >
      <Heart
        strokeWidth={1.65}
        size={light ? 27 : 21}
        color={c}
        fill={saved ? c : "transparent"}
      />
    </Button>
  );
}
export function PlayButton({
  d,
  mini = false,
  compact = false,
}: {
  d: Deck;
  mini?: boolean;
  compact?: boolean;
}) {
  const dim = mini ? 48 : compact ? 68 : 82,
    color = mini ? "white" : dark;
  const Icon = d.playing ? Pause : Play;
  return (
    <Button
      label={d.playing ? "Pause" : "Play"}
      action={d.play}
      style={{
        borderRadius: dim / 2,
        width: dim,
        height: dim,
        backgroundColor: mini ? dark : "white",
      }}
    >
      <View style={{ marginLeft: d.playing ? 0 : dim * 0.048 }}>
        <Icon size={dim * 0.425} strokeWidth={2} fill={color} color={color} />
      </View>
    </Button>
  );
}
export function Scenery({ track }: { track: Track }) {
  const reduced = useContext(Reduced);
  const values = useRef(
    originals.map((t) => new Animated.Value(t.art === track.art ? 1 : 0)),
  ).current;
  useEffect(() => {
    const anim = Animated.parallel(
      values.map((v, i) =>
        Animated.timing(v, {
          toValue: originals[i].art === track.art ? 1 : 0,
          duration: reduced ? 0 : 460,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ),
    );
    anim.start();
    return () => anim.stop();
  }, [track.art, reduced]);
  return (
    <View style={absolute} pointerEvents="none">
      {originals.map((t, i) => (
        <Animated.Image
          key={t.id}
          style={[
            absolute,
            { width: "100%", height: "100%", opacity: values[i] },
          ]}
          resizeMode="cover"
          source={t.art}
        />
      ))}
      <LinearGradient
        style={absolute}
        colors={[
          "rgba(2,27,36,.73)",
          "rgba(5,32,39,.02)",
          "rgba(2,23,33,.03)",
          "rgba(2,26,34,.68)",
          "rgba(2,25,33,.88)",
          "#031c24",
        ]}
        locations={[0, 0.18, 0.36, 0.57, 0.76, 1]}
      />
    </View>
  );
}
export function Seek({ d, compact }: { d: Deck; compact: boolean }) {
  const [width, setWidth] = useState(1),
    [preview, setPreview] = useState<number | null>(null);
  const { position, current: t } = d;
  const value = preview ?? position,
    ratio = clamp(value / t.length, 1);
  const height = compact ? 43 : 53;
  const startX = useRef(0);
  const dist = (dx: number) =>
    clamp((startX.current + dx) / width, 1) * t.length;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          startX.current = e.nativeEvent.locationX;
          setPreview(dist(0));
        },
        onPanResponderMove: (_, g) => setPreview(dist(g.dx)),
        onPanResponderRelease: (_, g) => {
          d.seek(dist(g.dx));
          setPreview(null);
        },
        onPanResponderTerminate: () => setPreview(null),
      }),
    [width, t.id],
  );
  const key =
    Platform.OS === "web"
      ? {
          onKeyDown: (e: any) => {
            if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
              e.preventDefault();
              d.seek(value + (e.key === "ArrowRight" ? 5 : -5));
            }
          },
          tabIndex: 0 as const,
          style: { touchAction: "none" as const },
        }
      : {};
  return (
    <View>
      <View
        {...pan.panHandlers}
        {...key}
        accessibilityRole="adjustable"
        accessibilityLabel="Seek"
        accessible
        accessibilityValue={{
          min: 0,
          max: Math.round(t.length),
          now: Math.round(value),
          text: clock(value) + " of " + clock(t.length),
        }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) =>
          d.seek(value + (e.nativeEvent.actionName === "increment" ? 5 : -5))
        }
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[
          key.style as any,
          { height: height + 10, justifyContent: "center" },
        ]}
      >
        <View style={{ ...spread, height }} pointerEvents="none">
          {t.wave ? (
            t.wave.map((v, i, w) => (
              <View
                key={i}
                style={{
                  width: Math.max(1.7, width / 149),
                  height: Math.max(4, (height * v) / 100),
                  borderRadius: 3,
                  backgroundColor:
                    i / (w.length - 1) <= ratio
                      ? "#fff"
                      : "rgba(205,235,237,.53)",
                }}
              />
            ))
          ) : (
            <View
              style={{ width: "100%", height: 4, backgroundColor: "#657f82" }}
            >
              <View
                style={{
                  width: (100 * ratio + "%") as any,
                  height: 4,
                  backgroundColor: "white",
                }}
              />
            </View>
          )}
          <View
            style={{
              position: "absolute",
              left: (ratio * 100 + "%") as any,
              height: t.wave ? height + 5 : 14,
              width: t.wave ? 2.5 : 14,
              borderRadius: 8,
              backgroundColor: "white",
              marginLeft: t.wave ? -1.25 : -7,
            }}
          />
        </View>
      </View>
      <View style={spread}>
        {[clock(value), clock(t.length)].map((s, i) => (
          <T
            key={i}
            size={13}
            style={{ fontVariant: ["tabular-nums"] }}
            color={ice}
          >
            {s}
          </T>
        ))}
      </View>
    </View>
  );
}
export function Notice({ message }: { message: string }) {
  const { top } = useSafeAreaInsets();
  if (!message) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: top + 10,
        left: 16,
        right: 16,
        alignItems: "center",
      }}
    >
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={{
          borderRadius: 18,
          backgroundColor: dark,
          padding: 15,
          borderWidth: 1,
          borderColor: ice,
        }}
      >
        <T color="white" size={14}>
          {message}
        </T>
      </View>
    </View>
  );
}
export function Sheet({
  close,
  children,
  notice,
}: {
  close: () => void;
  children: (dismiss: () => void) => ReactNode;
  notice: string;
}) {
  const reduced = useContext(Reduced);
  const { height } = useWindowDimensions(),
    { top, bottom } = useSafeAreaInsets();
  const y = useRef(new Animated.Value(reduced ? 0 : height)).current;
  const [visible, show] = useState(true);
  const start = useRef(0);
  function to(target: number) {
    if (reduced) {
      y.setValue(target);
      if (target) {
        show(false);
        close();
      }
      return;
    }
    Animated.timing(y, {
      toValue: target,
      duration: target ? 205 : 305,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && target) {
        show(false);
        close();
      }
    });
  }
  useEffect(() => {
    to(0);
    return () => y.stopAnimation();
  }, []);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 5,
        onPanResponderGrant: () => {
          y.stopAnimation((v) => (start.current = v));
        },
        onPanResponderMove: (_, g) => {
          if (!reduced) y.setValue(clamp(start.current + g.dy, height));
        },
        onPanResponderRelease: (_, g) =>
          to(g.dy > 95 || g.vy > 0.9 ? height : 0),
        onPanResponderTerminate: () => to(0),
      }),
    [height, reduced],
  );
  return (
    <Modal
      transparent
      statusBarTranslucent
      visible={visible}
      animationType="none"
      onRequestClose={() => to(height)}
    >
      <View
        style={{ flex: 1, justifyContent: "flex-end", alignItems: "center" }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss panel"
          onPress={() => to(height)}
          style={absolute}
        >
          <Animated.View
            style={[
              absolute,
              {
                backgroundColor: "#01171f",
                opacity: y.interpolate({
                  inputRange: [0, height],
                  outputRange: [0.58, 0],
                }),
              },
            ]}
          />
        </Pressable>
        <Animated.View
          accessibilityViewIsModal
          style={{
            width: "100%",
            maxWidth: 620,
            maxHeight: height - top - 24,
            paddingBottom: Math.max(14, bottom),
            borderTopLeftRadius: 36,
            borderTopRightRadius: 36,
            backgroundColor: paper,
            overflow: "hidden",
            transform: [{ translateY: y }],
          }}
        >
          <View
            {...pan.panHandlers}
            testID="drag-handle"
            style={{ ...center, height: 34, touchAction: "none" } as any}
          >
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 4,
                backgroundColor: "#b9cbca",
              }}
            />
          </View>
          {children(() => to(height))}
        </Animated.View>
        <Notice message={notice} />
      </View>
    </Modal>
  );
}
