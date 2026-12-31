import { router } from "expo-router";
import { FlatList, Linking, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Heading } from "@/components/Heading";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { getAgentDashboard, listAgentBookings, type ListAgentBookingsOutput } from "@/lib/api.gen";
import { BOOKING_STATUS, dateLong, rupiahFull, whatsappLink } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useLoad } from "@/lib/use-load";

type AgentBooking = ListAgentBookingsOutput["bookings"][number];

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <View className="flex-1 rounded-card bg-card p-inset">
      <Text className="text-2xl font-bold" style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
      <Text variant="caption">{label}</Text>
    </View>
  );
}

function commissionLine(row: AgentBooking): string | null {
  if (row.status === "pending") return "Komisi dihitung setelah pembayaran dikonfirmasi";
  if (row.status === "cancelled") return null;
  if (row.commissionIdr === 0) return "Komisi paket ini belum ditetapkan";
  return row.commissionEarned ? `Komisi ${rupiahFull(row.commissionIdr)}` : `Komisi ${rupiahFull(row.commissionIdr)} setelah berangkat`;
}

export default function Agen() {
  const insets = useSafeAreaInsets();
  const summary = useLoad(getAgentDashboard);
  const bookings = useLoad(listAgentBookings);
  const stats = summary.data;

  function reload() {
    summary.reload();
    bookings.reload();
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={bookings.data?.bookings ?? []}
      keyExtractor={(item) => item.id}
      refreshing={(bookings.loading && bookings.data !== null) || (summary.loading && summary.data !== null)}
      onRefresh={reload}
      contentContainerStyle={[readable, { padding: 20, paddingBottom: insets.bottom + 32, gap: 12 }]}
      ListHeaderComponent={
        <View>
          <Text variant="caption">Komisi diperoleh</Text>
          {stats ? (
            <>
              <Heading size={34} style={{ fontVariant: ["tabular-nums"] }}>
                {rupiahFull(stats.commissionEarnedIdr)}
              </Heading>
              <Text variant="caption" className="mt-inline">
                {stats.commissionPendingIdr > 0
                  ? `${rupiahFull(stats.commissionPendingIdr)} lagi menunggu jamaah berangkat`
                  : "Komisi masuk setelah jamaah Anda berangkat"}
              </Text>
              <View className="mt-group flex-row gap-stack">
                <Figure label="Jamaah bulan ini" value={stats.jamaahThisMonth} />
                <Figure label="Terkonfirmasi" value={stats.jamaahConfirmed} />
                <Figure label="Sudah berangkat" value={stats.jamaahDeparted} />
              </View>
              <Text variant="caption" className="mt-item">
                {stats.jamaahTotal} jamaah terdaftar, {stats.jamaahWaiting} menunggu pembayaran di kantor
                {stats.jamaahCancelled > 0 ? `, ${stats.jamaahCancelled} batal` : ""}.
              </Text>
            </>
          ) : summary.failed ? (
            <View className="mt-stack items-start gap-stack">
              <Text>Ringkasan belum dapat dimuat. Halaman ini khusus agen yang sudah disetujui.</Text>
              <Button variant="tinted" onPress={summary.reload}>
                Coba lagi
              </Button>
            </View>
          ) : (
            <View className="mt-stack gap-item">
              <View className="h-[44px] w-2/3 rounded-control bg-muted" />
              <View className="h-[84px] rounded-card bg-muted" />
            </View>
          )}
          <Button className="mt-group" onPress={() => router.push("/agen-daftar")}>
            Daftarkan jamaah
          </Button>
          <Heading style={{ marginTop: 32 }}>Jamaah saya</Heading>
        </View>
      }
      renderItem={({ item }) => {
        const commission = commissionLine(item);
        return (
          <View className="rounded-card bg-card p-inset">
            <Text className="font-semibold">{item.contactName}</Text>
            <Text variant="caption">
              {item.packageName}, {item.pax} jamaah
            </Text>
            <Text variant="caption">Berangkat {dateLong(item.departureDate)}</Text>
            <Text className="mt-stack text-sm font-semibold text-primary">{BOOKING_STATUS[item.status] ?? item.status}</Text>
            {commission ? <Text variant="caption">{commission}</Text> : null}
            <View className="mt-item flex-row">
              <Button variant="tinted" onPress={() => void Linking.openURL(whatsappLink(item.contactPhone))}>
                {`WhatsApp ${item.contactPhone}`}
              </Button>
            </View>
          </View>
        );
      }}
      ListEmptyComponent={
        bookings.failed ? (
          <View className="items-start gap-stack">
            <Text>Daftar jamaah belum dapat dimuat.</Text>
            <Button variant="tinted" onPress={bookings.reload}>
              Coba lagi
            </Button>
          </View>
        ) : bookings.loading ? (
          <View className="h-[140px] rounded-card bg-muted" />
        ) : (
          <Text variant="caption">Jamaah yang Anda daftarkan akan tampil di sini beserta status dan komisinya.</Text>
        )
      }
    />
  );
}
