import { useState } from "react";
import { Pressable, ScrollView, Text as RNText, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { DZIKIR } from "@/lib/content";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { fonts, useThemeColors } from "@/lib/theme";

export default function DzikirScreen() {
  const c = useThemeColors();
  const [index, setIndex] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const item = DZIKIR[index]!;
  const count = counts[item.id] ?? 0;
  const done = count >= item.target;

  function add() {
    const nextCount = count + 1;
    if (nextCount === item.target) success();
    else tick();
    setCounts((all) => ({ ...all, [item.id]: nextCount }));
  }

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { paddingVertical: 16 }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {DZIKIR.map((d, i) => {
          const selected = i === index;
          return (
            <Pressable
              key={d.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setIndex(i)}
              className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-inset ${selected ? "bg-primary" : "bg-secondary active:bg-muted"}`}
            >
              <Text className={selected ? "font-semibold text-primary-foreground" : ""}>{d.title}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View className="mt-group items-center px-margin">
        <RNText style={{ fontSize: 34, lineHeight: 60, color: c.foreground, textAlign: "center" }}>{item.arabic}</RNText>
        <Text variant="caption" className="mt-inline text-center">
          {item.latin}
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Tambah hitungan ${item.title}. Sekarang ${count} dari ${item.target}`}
        onPress={add}
        className="mx-margin mt-group min-h-[260px] items-center justify-center rounded-hero bg-card active:bg-secondary"
      >
        <RNText style={{ fontFamily: fonts.display, fontSize: 112, lineHeight: 134, color: done ? c.primary : c.foreground, fontVariant: ["tabular-nums"] }}>{count}</RNText>
        <Text variant="caption">{done ? `Target ${item.target} tercapai` : `dari ${item.target} · ketuk untuk menghitung`}</Text>
      </Pressable>

      <View className="mt-item items-center">
        <Button variant="ghost" onPress={() => setCounts((all) => ({ ...all, [item.id]: 0 }))}>
          Ulangi dari nol
        </Button>
      </View>
    </ScrollView>
  );
}
