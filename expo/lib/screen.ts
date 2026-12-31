import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";

/** Jarak atas dan bawah untuk isi layar tab: iOS mengatur sendiri kecuali layar foto penuh (`fullBleed`). */
export function useTabPadding(fullBleed = false): { top: number; bottom: number } {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  if (Platform.OS === "web") return { top: insets.top, bottom: clearance + 16 };
  if (Platform.OS === "ios") return fullBleed ? { top: insets.top, bottom: insets.bottom + 96 } : { top: 0, bottom: 16 };
  return { top: insets.top, bottom: fullBleed ? insets.bottom + 96 : 16 };
}
