import { router } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";

import { Heading } from "@/components/Heading";
import { Row } from "@/components/Row";
import { Countdown, useNow } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { setCity, useCity } from "@/lib/city";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { CITIES, clock, todayAndNext } from "@/lib/prayer";
import { useTabPadding } from "@/lib/screen";
import { useThemeColors } from "@/lib/theme";

export default function Ibadah() {
  const pad = useTabPadding();
  const c = useThemeColors();
  const city = useCity();
  const minute = useNow("minute");
  const { today, next } = todayAndNext(city, new Date(Math.max(minute.getTime(), Date.now())));

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { paddingTop: pad.top + 16, paddingBottom: pad.bottom }]}>
      <View className="px-margin">
        <Heading size={34}>Ibadah</Heading>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-item" contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {CITIES.map((item) => {
          const selected = item.id === city.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                tick();
                setCity(item);
              }}
              className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-inset ${selected ? "bg-primary" : "bg-secondary active:bg-muted"}`}
            >
              <Text className={selected ? "font-semibold text-primary-foreground" : ""}>{item.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View className="mt-group px-margin">
        <View className="flex-row items-baseline justify-between">
          <Heading>Jadwal sholat hari ini</Heading>
          <Text variant="caption">{city.zone}</Text>
        </View>
      </View>
      <View className="mt-stack">
        {today.map((slot, index) => {
          const active = slot.key === next.key && slot.at.getTime() === next.at.getTime();
          return (
            <View key={slot.key} className="min-h-[52px] flex-row items-center px-margin">
              <View className={`min-h-[52px] flex-1 flex-row items-center justify-between ${index === today.length - 1 ? "" : "border-b-hairline border-border"}`}>
                <Text className={active ? "font-semibold text-primary" : ""}>{slot.label}</Text>
                <View className="flex-row items-baseline gap-item">
                  {active ? <Countdown to={slot.at} size={13} color={c.mutedForeground} prefix="dalam " /> : null}
                  <Text className={active ? "text-lg font-bold text-primary" : "text-lg font-semibold"} style={{ fontVariant: ["tabular-nums"] }}>
                    {clock(city, slot.at)}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      <View className="mt-group px-margin">
        <Heading>Alat ibadah</Heading>
      </View>
      <View className="mt-stack">
        <Row icon="location" title="Arah Kiblat" detail={`Dari ${city.name}`} onPress={() => router.push("/ibadah/kiblat")} />
        <Row icon="repeat" title="Dzikir" detail="Penghitung tasbih" onPress={() => router.push("/ibadah/dzikir")} />
        <Row icon="book" title="Doa Umrah" detail="Arab, latin dan artinya" onPress={() => router.push("/ibadah/doa")} />
        <Row icon="checklist" title="Manasik Umrah" detail="Enam langkah dari ihram sampai tahallul" onPress={() => router.push("/ibadah/manasik")} last />
      </View>
    </ScrollView>
  );
}
