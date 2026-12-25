import type { HogwartsHouse } from "@/lib/api/types";

export interface HouseDefinition {
  id: HogwartsHouse;
  name: string;
  motto: string;
  traits: string;
  paletteLabel: string;
  /** Signature Pantone-inspired swatch shown on house cards & badges */
  swatchHex: string;
  swatchTextHex: string;
  /** Deep tone used for sidebar & dark surfaces */
  deepHex: string;
  /** Mid-accent tone used for highlights & focus rings */
  accentHex: string;
  /** Light complementary tint on dark panels */
  softHex: string;
  /** Vanta WebGL fog highlight / midtone / lowlight colors */
  fogColors: {
    highlight: number;
    midtone: number;
    lowlight: number;
    highlightRgba: string;
    midtoneRgba: string;
    lowlightRgba: string;
  };
}

export const HOGWARTS_HOUSES: readonly HouseDefinition[] = [
  {
    id: "gryffindor",
    name: "Gryffindor",
    motto: "Where dwell the brave at heart",
    traits: "Courage · Daring · Initiative",
    paletteLabel: "Deep Burgundy Red",
    swatchHex: "#7A1C28",
    swatchTextHex: "#FFF9EF",
    deepHex: "#380911",
    accentHex: "#942433",
    softHex: "#EBB4AC",
    fogColors: {
      highlight: 0x4d0f18,
      midtone: 0x8a1c2b,
      lowlight: 0xb99145,
      highlightRgba: "rgba(77, 15, 24, 0.24)",
      midtoneRgba: "rgba(138, 28, 43, 0.24)",
      lowlightRgba: "rgba(185, 145, 69, 0.22)",
    },
  },
  {
    id: "slytherin",
    name: "Slytherin",
    motto: "Ambition paired with resourcefulness",
    traits: "Strategy · Precision · Drive",
    paletteLabel: "Deep Emerald Green",
    swatchHex: "#175438",
    swatchTextHex: "#FFF9EF",
    deepHex: "#082217",
    accentHex: "#1F6E49",
    softHex: "#A4D6BA",
    fogColors: {
      highlight: 0x0b2c1d,
      midtone: 0x1d5c3f,
      lowlight: 0x9b8648,
      highlightRgba: "rgba(11, 44, 29, 0.24)",
      midtoneRgba: "rgba(29, 92, 63, 0.24)",
      lowlightRgba: "rgba(155, 134, 72, 0.2)",
    },
  },
  {
    id: "hufflepuff",
    name: "Hufflepuff",
    motto: "Those patient folk are true",
    traits: "Dedication · Craft · Steadfastness",
    paletteLabel: "Warm Golden Yellow",
    swatchHex: "#E2AF26",
    swatchTextHex: "#2B1D02",
    deepHex: "#3A2804",
    accentHex: "#8B6207",
    softHex: "#F5D04C",
    fogColors: {
      highlight: 0x4d3606,
      midtone: 0xb88614,
      lowlight: 0xe2af26,
      highlightRgba: "rgba(77, 54, 6, 0.2)",
      midtoneRgba: "rgba(184, 134, 20, 0.24)",
      lowlightRgba: "rgba(226, 175, 38, 0.24)",
    },
  },
  {
    id: "ravenclaw",
    name: "Ravenclaw",
    motto: "Wit beyond measure is treasure",
    traits: "Curiosity · Clarity · Mastery",
    paletteLabel: "Deep Navy Blue",
    swatchHex: "#16356B",
    swatchTextHex: "#FFF9EF",
    deepHex: "#0A1833",
    accentHex: "#214A8E",
    softHex: "#A2BFE8",
    fogColors: {
      highlight: 0x0d1e3d,
      midtone: 0x1f4587,
      lowlight: 0xb99145,
      highlightRgba: "rgba(13, 30, 61, 0.24)",
      midtoneRgba: "rgba(31, 69, 135, 0.24)",
      lowlightRgba: "rgba(185, 145, 69, 0.2)",
    },
  },
] as const;

export function isHogwartsHouse(value: unknown): value is HogwartsHouse {
  return (
    value === "gryffindor" ||
    value === "slytherin" ||
    value === "hufflepuff" ||
    value === "ravenclaw"
  );
}

export function getHouseDefinition(house?: HogwartsHouse | string | null): HouseDefinition | null {
  if (!isHogwartsHouse(house)) return null;
  return HOGWARTS_HOUSES.find((h) => h.id === house) ?? null;
}

/**
 * Applies or clears the active Hogwarts House theme on document.documentElement.
 * Components consume semantic tokens via CSS custom properties defined in styles.css.
 */
export function applyHouseTheme(house?: HogwartsHouse | string | null): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (isHogwartsHouse(house)) {
    root.dataset["house"] = house;
  } else {
    delete root.dataset["house"];
  }
}
