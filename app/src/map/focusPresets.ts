export type FocusPresetKey =
  | "attica"
  | "athens_core"
  | "piraeus"
  | "laurion"
  | "marathon"
  | "greek_mainland"
  | "aegean";

export type FocusPreset = {
  center: [number, number];
  zoom: number;
  /** Optional bbox [west, south, east, north] for fitBounds-style navigation. */
  bbox?: [number, number, number, number];
  label: string;
};

export const FOCUS_PRESETS: Record<FocusPresetKey, FocusPreset> = {
  attica: { center: [23.725, 37.975], zoom: 9.5, label: "Attica" },
  athens_core: { center: [23.723, 37.9745], zoom: 14.2, label: "Athens Core" },
  piraeus: { center: [23.645, 37.938], zoom: 13.0, label: "Piraeus" },
  laurion: { center: [24.030, 37.715], zoom: 12.5, label: "Laurion" },
  marathon: { center: [23.964, 38.153], zoom: 12.0, label: "Marathon" },
  greek_mainland: {
    center: [24.0, 38.0],
    zoom: 6.5,
    bbox: [20, 35, 28, 41],
    label: "Greek Mainland"
  },
  aegean: {
    center: [26.0, 37.5],
    zoom: 6.0,
    bbox: [22, 34, 30, 41],
    label: "Aegean"
  }
};
