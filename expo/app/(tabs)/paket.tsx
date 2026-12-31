import { FlatList, View } from "react-native";

import { Heading } from "@/components/Heading";
import { PackageCard } from "@/components/PackageCard";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { listPackages } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useTabPadding } from "@/lib/screen";
import { useLoad } from "@/lib/use-load";

export default function Paket() {
  const pad = useTabPadding();
  const packages = useLoad(listPackages);
  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={packages.data?.packages ?? []}
      keyExtractor={(item) => item.id}
      refreshing={packages.loading && packages.data !== null}
      onRefresh={packages.reload}
      contentContainerStyle={[readable, { paddingTop: pad.top + 16, paddingBottom: pad.bottom, paddingHorizontal: 20, gap: 12 }]}
      ListHeaderComponent={
        <View className="pb-stack">
          <Heading size={34}>Paket Umrah</Heading>
          <Text variant="caption" className="mt-inline">
            Pilih program, lalu daftar langsung dari aplikasi.
          </Text>
        </View>
      }
      renderItem={({ item }) => <PackageCard item={item} />}
      ListEmptyComponent={
        packages.failed ? (
          <View className="items-start gap-stack">
            <Text>Daftar paket belum dapat dimuat.</Text>
            <Button variant="tinted" onPress={packages.reload}>
              Coba lagi
            </Button>
          </View>
        ) : packages.loading ? (
          <View className="gap-item">
            <View className="h-[170px] rounded-card bg-muted" />
            <View className="h-[170px] rounded-card bg-muted" />
          </View>
        ) : (
          <Text variant="caption">Belum ada paket yang dibuka. Paket baru akan tampil di sini.</Text>
        )
      }
    />
  );
}
