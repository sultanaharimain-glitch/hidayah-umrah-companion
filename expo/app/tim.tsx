import { useState } from "react";
import { FlatList, View } from "react-native";

import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { adminListApplications, adminListBookings, adminReviewApplication, adminUpdateBooking, type AdminListApplicationsOutput, type AdminListBookingsOutput } from "@/lib/api.gen";
import { BOOKING_STATUS, dateLong, ROLE_LABEL } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useLoad } from "@/lib/use-load";

type Booking = AdminListBookingsOutput["bookings"][number];
type Application = AdminListApplicationsOutput["applications"][number];
type Item = { kind: "booking"; row: Booking } | { kind: "application"; row: Application };
type BookingStatus = "pending" | "confirmed" | "departed" | "completed" | "cancelled";

const NEXT: Record<string, { status: BookingStatus; label: string } | undefined> = {
  pending: { status: "confirmed", label: "Konfirmasi pembayaran" },
  confirmed: { status: "departed", label: "Tandai berangkat" },
  departed: { status: "completed", label: "Tandai selesai" },
};

const APPLICATION_STATUS: Record<string, string> = { pending: "Menunggu verifikasi", approved: "Disetujui", rejected: "Ditolak" };

export default function Tim() {
  const toast = useToast();
  const [tab, setTab] = useState<"bookings" | "applications">("bookings");
  const [busyId, setBusyId] = useState<string | null>(null);
  const bookings = useLoad(adminListBookings);
  const applications = useLoad(adminListApplications);
  const source = tab === "bookings" ? bookings : applications;

  const items: Item[] =
    tab === "bookings"
      ? (bookings.data?.bookings ?? []).map((row) => ({ kind: "booking", row }))
      : (applications.data?.applications ?? []).map((row) => ({ kind: "application", row }));

  async function updateBooking(row: Booking, status: BookingStatus) {
    setBusyId(row.id);
    try {
      const updated = await adminUpdateBooking({ id: row.id, status });
      bookings.set({ bookings: (bookings.data?.bookings ?? []).map((b) => (b.id === updated.id ? updated : b)) });
      toast.show({ message: `${row.contactName}: ${BOOKING_STATUS[status] ?? status}` });
    } catch {
      toast.show({ message: "Perubahan belum tersimpan. Coba lagi." });
    } finally {
      setBusyId(null);
    }
  }

  async function review(row: Application, decision: "approved" | "rejected") {
    setBusyId(row.id);
    try {
      const updated = await adminReviewApplication({ id: row.id, decision });
      applications.set({ applications: (applications.data?.applications ?? []).map((a) => (a.id === updated.id ? updated : a)) });
      toast.show({ message: `${row.fullName}: ${APPLICATION_STATUS[decision]}` });
    } catch {
      toast.show({ message: "Perubahan belum tersimpan. Coba lagi." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={items}
      keyExtractor={(item) => `${item.kind}-${item.row.id}`}
      refreshing={source.loading && source.data !== null}
      onRefresh={source.reload}
      contentContainerStyle={[readable, { padding: 20, gap: 12 }]}
      ListHeaderComponent={
        <SegmentedControl<"bookings" | "applications">
          options={[
            { label: "Pendaftaran Jamaah", value: "bookings" },
            { label: "Pendaftaran Mitra", value: "applications" },
          ]}
          value={tab}
          onChange={setTab}
        />
      }
      renderItem={({ item }) => {
        const busy = busyId === item.row.id;
        if (item.kind === "booking") {
          const row = item.row;
          const next = NEXT[row.status];
          return (
            <View className="rounded-card bg-card p-inset">
              <Text className="font-semibold">{row.contactName}</Text>
              <Text variant="caption">
                {row.packageName} · {row.pax} jamaah · berangkat {dateLong(row.departureDate)}
              </Text>
              <Text variant="caption">WhatsApp {row.contactPhone}</Text>
              {row.note ? <Text variant="caption">Catatan: {row.note}</Text> : null}
              <Text className="mt-stack text-sm font-semibold text-primary">{BOOKING_STATUS[row.status] ?? row.status}</Text>
              {next || row.status === "pending" || row.status === "confirmed" ? (
                <View className="mt-item flex-row flex-wrap gap-stack">
                  {next ? (
                    <Button disabled={busy} onPress={() => void updateBooking(row, next.status)}>
                      {next.label}
                    </Button>
                  ) : null}
                  {row.status === "pending" || row.status === "confirmed" ? (
                    <Button variant="ghost" disabled={busy} onPress={() => void updateBooking(row, "cancelled")}>
                      Batalkan
                    </Button>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        }
        const row = item.row;
        return (
          <View className="rounded-card bg-card p-inset">
            <Text className="font-semibold">{row.fullName}</Text>
            <Text variant="caption">
              {ROLE_LABEL[row.roleWanted] ?? row.roleWanted} · {row.city} · WhatsApp {row.phone}
            </Text>
            {row.experience ? <Text className="mt-stack">{row.experience}</Text> : null}
            <Text className="mt-stack text-sm font-semibold text-primary">{APPLICATION_STATUS[row.status] ?? row.status}</Text>
            {row.status === "pending" ? (
              <View className="mt-item flex-row flex-wrap gap-stack">
                <Button disabled={busy} onPress={() => void review(row, "approved")}>
                  Setujui
                </Button>
                <Button variant="ghost" disabled={busy} onPress={() => void review(row, "rejected")}>
                  Tolak
                </Button>
              </View>
            ) : null}
          </View>
        );
      }}
      ListEmptyComponent={
        <View className="items-start gap-stack pt-item">
          {source.failed ? (
            <>
              <Text>Data belum dapat dimuat. Halaman ini khusus tim perusahaan.</Text>
              <Button variant="tinted" onPress={source.reload}>
                Coba lagi
              </Button>
            </>
          ) : source.loading ? (
            <View className="h-[120px] w-full rounded-card bg-muted" />
          ) : (
            <Text variant="caption">{tab === "bookings" ? "Pendaftaran jamaah yang masuk akan tampil di sini." : "Pendaftaran mitra yang masuk akan tampil di sini."}</Text>
          )}
        </View>
      }
    />
  );
}
