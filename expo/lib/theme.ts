import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#ffffff",
    foreground: "#111a33",
    card: "#f3f4f8",
    cardForeground: "#111a33",
    primary: "#a01825",
    primaryForeground: "#ffffff",
    secondary: "#eceef3",
    secondaryForeground: "#111a33",
    muted: "#eceef3",
    mutedForeground: "#596079",
    destructive: "#d70015",
    destructiveForeground: "#ffffff",
    border: "#e2e4ec",
    input: "#eff0f5",
  },
  dark: {
    background: "#0b1226",
    foreground: "#f4f1ea",
    card: "#151d38",
    cardForeground: "#f4f1ea",
    primary: "#ec6a7a",
    primaryForeground: "#1c0509",
    secondary: "#1d2747",
    secondaryForeground: "#f4f1ea",
    muted: "#1d2747",
    mutedForeground: "#a2a9c2",
    destructive: "#ff453a",
    destructiveForeground: "#000000",
    border: "#283256",
    input: "#1d2747",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

// Warna merek Karin Hidayah Tour: navy kiswah, emas sulaman, merah logo. Sama di kedua tampilan.
export const brand = { navy: "#14234b", navyDeep: "#0b1226", gold: "#dcb264", crimson: "#a01825", onNavy: "#ffffff", onNavyMuted: "#c3c9dd" } as const;
export const fonts = { display: "PlayfairDisplay_700Bold", displayItalic: "PlayfairDisplay_700Bold_Italic" } as const;
