export type ThemeKey =
  | "Glacier"
  | "Aqua"
  | "Olive"
  | "Volt"
  | "Sandstone"
  | "Ember"
  | "Coral"
  | "Rose"
  | "Burgundy"
  | "Lavender"
  | "Navy"
  | "Panda";

export interface ThemePalette {
  bgA: string;
  bgB: string;
  bgDeep: string;
  glow: string;
  ink: string;
  sub: string;
  esp: string;
  gold: string;
  burnt: string;
  tip: string;
  pale: string;
  sh: string;
  disc: string;
  keyInk: string;
  hexS: string;
}

export const THEME_KEYS: ThemeKey[] = [
  "Glacier",
  "Aqua",
  "Olive",
  "Volt",
  "Sandstone",
  "Ember",
  "Coral",
  "Rose",
  "Burgundy",
  "Lavender",
  "Navy",
  "Panda",
];

export const THEMES: Record<ThemeKey, ThemePalette> = {
  Glacier: {
    bgA: "#9AA8BD", bgB: "#E2E8F1", bgDeep: "#6F7F99", glow: "#F2F6FB",
    ink: "#1E2A44", sub: "#3E4E6A", esp: "#1E2A44", gold: "#A9C3E6",
    burnt: "#5E7690", tip: "#7FA6D6", pale: "#EEF2F8", sh: "#1E2A44",
    disc: "#EAF0F7", keyInk: "#1E2A44", hexS: "#1E2A44",
  },
  Aqua: {
    bgA: "#7DB4D6", bgB: "#DDEFF8", bgDeep: "#4C8DB8", glow: "#F0FAFF",
    ink: "#12304A", sub: "#2D5470", esp: "#12304A", gold: "#6FE0DE",
    burnt: "#1E6E74", tip: "#3CC1C0", pale: "#EAF6FC", sh: "#12304A",
    disc: "#E6F4FA", keyInk: "#12304A", hexS: "#12304A",
  },
  Olive: {
    bgA: "#BFAF78", bgB: "#EFE6C6", bgDeep: "#9A8A50", glow: "#FBF6E2",
    ink: "#33300F", sub: "#57532A", esp: "#33300F", gold: "#D9D08A",
    burnt: "#5F6A2E", tip: "#A3B04E", pale: "#F8F3DE", sh: "#3D3510",
    disc: "#F3EEDB", keyInk: "#33300F", hexS: "#33300F",
  },
  Volt: {
    bgA: "#2B2D2A", bgB: "#4A4D47", bgDeep: "#1A1B19", glow: "#5E625A",
    ink: "#F1F0E6", sub: "#B9BBAE", esp: "#1E1E1E", gold: "#C8F04A",
    burnt: "#C8F04A", tip: "#C8F04A", pale: "#E4F5A8", sh: "#000000",
    disc: "#ECEDE6", keyInk: "#1E1E1E", hexS: "#C8F04A",
  },
  Sandstone: {
    bgA: "#D2A47A", bgB: "#F4DEC4", bgDeep: "#B07E52", glow: "#FFF0DE",
    ink: "#3B2416", sub: "#6A4630", esp: "#3B2416", gold: "#E8BE8C",
    burnt: "#7A4A2A", tip: "#C98A55", pale: "#FBEBDA", sh: "#5A3418",
    disc: "#F6ECE2", keyInk: "#3B2416", hexS: "#3B2416",
  },
  Ember: {
    bgA: "#EC8961", bgB: "#FBCDAA", bgDeep: "#CD5C34", glow: "#FFE2C8",
    ink: "#2A1A14", sub: "#5A3426", esp: "#3A1D0E", gold: "#F6A35C",
    burnt: "#C2461A", tip: "#FF8A3C", pale: "#FCE4D4", sh: "#78280E",
    disc: "#F4E9E2", keyInk: "#2A1A14", hexS: "#3A1D0E",
  },
  Coral: {
    bgA: "#E9705F", bgB: "#FCCBC0", bgDeep: "#C94A3C", glow: "#FFE4DC",
    ink: "#4A1410", sub: "#7A2C24", esp: "#4A1410", gold: "#FF9C88",
    burnt: "#B8322A", tip: "#FF6F5B", pale: "#FDE3DC", sh: "#7A1E14",
    disc: "#FAEAE6", keyInk: "#4A1410", hexS: "#4A1410",
  },
  Rose: {
    bgA: "#E99CB1", bgB: "#FBDDE6", bgDeep: "#CC6F8A", glow: "#FFF0F4",
    ink: "#4A1626", sub: "#7A3A4E", esp: "#4A1626", gold: "#F7A9BE",
    burnt: "#D0607A", tip: "#E57D98", pale: "#FDEAF0", sh: "#6E2238",
    disc: "#FBEFF3", keyInk: "#4A1626", hexS: "#4A1626",
  },
  Burgundy: {
    bgA: "#B5586B", bgB: "#EDB5C0", bgDeep: "#8E3446", glow: "#F8DDE3",
    ink: "#3A0E18", sub: "#5E2232", esp: "#3A0E18", gold: "#F3C3C8",
    burnt: "#6E1F2E", tip: "#D9707F", pale: "#F6DCE1", sh: "#4A0E1C",
    disc: "#F6E8EB", keyInk: "#3A0E18", hexS: "#3A0E18",
  },
  Lavender: {
    bgA: "#AA97DD", bgB: "#E8DFF8", bgDeep: "#8670C4", glow: "#F6F1FF",
    ink: "#2A1E52", sub: "#4C3E7A", esp: "#2A1E52", gold: "#C9B8F2",
    burnt: "#6A4FB8", tip: "#9A80E0", pale: "#F1ECFC", sh: "#2A1E52",
    disc: "#F1ECFA", keyInk: "#2A1E52", hexS: "#2A1E52",
  },
  Navy: {
    bgA: "#22305E", bgB: "#3E5191", bgDeep: "#141D3E", glow: "#5468A8",
    ink: "#F4EFE2", sub: "#B9C0D8", esp: "#1D2C5A", gold: "#F4C430",
    burnt: "#F4C430", tip: "#F4C430", pale: "#F4D35E", sh: "#05091A",
    disc: "#E9ECF4", keyInk: "#1D2C5A", hexS: "#F4C430",
  },
  Panda: {
    bgA: "#A9A9A9", bgB: "#EFEFEF", bgDeep: "#858585", glow: "#FFFFFF",
    ink: "#151515", sub: "#444444", esp: "#151515", gold: "#E6E6E6",
    burnt: "#151515", tip: "#5A5A5A", pale: "#F4F4F4", sh: "#111111",
    disc: "#F2F2F2", keyInk: "#151515", hexS: "#151515",
  },
};

export const THEME_STORAGE_KEY = "gala_active_theme";
export const DEFAULT_THEME_KEY: ThemeKey = "Ember";

export function isDarkTheme(key: ThemeKey): boolean {
  return key === "Volt" || key === "Navy";
}

export function getSavedThemeKey(): ThemeKey {
  if (typeof window === "undefined") return DEFAULT_THEME_KEY;
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeKey | null;
  if (saved && saved in THEMES) return saved;
  return DEFAULT_THEME_KEY;
}

export function applyTheme(key: ThemeKey, opts: { instant?: boolean; persist?: boolean } = {}): void {
  if (typeof document === "undefined") return;
  const palette = THEMES[key] ?? THEMES[DEFAULT_THEME_KEY];
  const root = document.documentElement;

  if (opts.instant) {
    root.classList.add("notr");
  }

  (Object.keys(palette) as Array<keyof ThemePalette>).forEach((prop) => {
    root.style.setProperty(`--${prop}`, palette[prop]);
  });

  root.dataset.theme = key;
  root.dataset.dark = isDarkTheme(key) ? "1" : "0";

  // Update theme-color meta tag
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = palette.bgA;

  if (opts.instant) {
    // Force layout flush before re-enabling transitions
    void root.offsetHeight;
    root.classList.remove("notr");
  }

  if (opts.persist !== false && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, key);
      window.dispatchEvent(new CustomEvent("theme-updated", { detail: key }));
    } catch {
      // Ignore storage quota errors
    }
  }
}
