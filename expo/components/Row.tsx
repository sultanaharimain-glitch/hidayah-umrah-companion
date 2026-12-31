import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

interface RowProps {
  icon?: Parameters<typeof symbolProps>[0];
  title: string;
  detail?: string;
  value?: string;
  onPress?: () => void;
  last?: boolean;
  destructive?: boolean;
}

/** Baris daftar: seluruh baris adalah tombol, garis pemisah mulai dari teks. */
export function Row({ icon, title, detail, value, onPress, last, destructive }: RowProps) {
  const c = useThemeColors();
  const body = (
    <View className="min-h-[56px] flex-row items-center gap-item px-margin">
      {icon ? <SymbolView {...symbolProps(icon)} size={22} tintColor={destructive ? c.destructive : c.primary} /> : null}
      <View className={`min-h-[56px] flex-1 flex-row items-center gap-item py-item ${last ? "" : "border-b-hairline border-border"}`}>
        <View className="flex-1">
          <Text className={destructive ? "text-destructive" : ""}>{title}</Text>
          {detail ? <Text variant="caption">{detail}</Text> : null}
        </View>
        {value ? <Text variant="caption">{value}</Text> : null}
        {onPress && !destructive ? <SymbolView {...symbolProps("chevron.right")} size={14} tintColor={c.mutedForeground} /> : null}
      </View>
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="active:bg-secondary">
      {body}
    </Pressable>
  );
}
