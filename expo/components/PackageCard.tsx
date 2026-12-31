import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { Heading } from "@/components/Heading";
import { Text } from "@/components/ui/Text";
import type { ListPackagesOutput } from "@/lib/api.gen";
import { dateLong, rupiahShort } from "@/lib/format";

export type Package = ListPackagesOutput["packages"][number];

export function PackageCard({ item, compact }: { item: Package; compact?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${rupiahShort(item.priceIdr)}, berangkat ${dateLong(item.departureDate)}`}
      onPress={() => router.push({ pathname: "/paket/[id]", params: { id: item.id } })}
      className="rounded-card bg-card p-inset active:bg-secondary"
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-semibold text-primary">{item.tier}</Text>
        <Text variant="caption">{item.durationDays} hari</Text>
      </View>
      <Heading size={20} style={{ marginTop: 4 }}>
        {item.name}
      </Heading>
      {compact ? null : (
        <Text variant="caption" className="mt-stack">
          {item.summary}
        </Text>
      )}
      <View className="mt-item flex-row items-end justify-between">
        <View className="flex-1">
          <Text variant="caption">Berangkat {dateLong(item.departureDate)}</Text>
          <Text variant="caption">Sisa {item.seatsLeft} kursi</Text>
        </View>
        <Text className="text-lg font-bold" style={{ fontVariant: ["tabular-nums"] }}>
          {rupiahShort(item.priceIdr)}
        </Text>
      </View>
    </Pressable>
  );
}
