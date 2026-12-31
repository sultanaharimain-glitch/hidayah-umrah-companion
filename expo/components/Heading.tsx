import { Text, type TextProps } from "react-native";

import { fonts, useThemeColors } from "@/lib/theme";

/** Judul dengan huruf Playfair Display, huruf yang dipakai company profile Karin Hidayah Tour. */
export function Heading({ size = 22, style, ...props }: TextProps & { size?: number }) {
  const c = useThemeColors();
  return (
    <Text
      accessibilityRole="header"
      style={[{ fontFamily: fonts.display, fontSize: size, lineHeight: Math.round(size * 1.2), color: c.foreground, letterSpacing: size >= 28 ? -0.4 : 0 }, style]}
      {...props}
    />
  );
}
