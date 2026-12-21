import type { Meta, Track } from "./model";
import waves from "../assets/waves.json";
export const originals: Track[] = [
  {
    id: "lunar",
    title: "Lunar Tide",
    artist: "Nora Vale",
    art: require("../assets/lunar.jpg"),
    source: require("../assets/lunar.mp3"),
    wave: waves.lunar,
    length: 72,
  },
  {
    id: "water",
    title: "Still Water",
    artist: "Eli Marlow",
    art: require("../assets/water.jpg"),
    source: require("../assets/water.mp3"),
    wave: waves.water,
    length: 80,
  },
  {
    id: "pine",
    title: "Pine Island",
    artist: "North Cove",
    art: require("../assets/pine.jpg"),
    source: require("../assets/pine.mp3"),
    wave: waves.pine,
    length: 96,
  },
];
export const imported = (m: Meta, source: string): Track => ({
  ...m,
  source,
  artist: "On this device",
  art: originals[0].art,
});
