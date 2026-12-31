import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, View } from "react-native";

import { CommissionRow, type PackageCommission } from "@/components/CommissionRow";

import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  adminListApplications,
  adminListBookings,
  adminListPackageCommissions,
  adminReviewApplication,
  adminSetPackageCommission,
  adminUpdateBooking,
  type AdminListApplicationsOutput,
  type AdminListBookingsOutput,
} from "@/lib/api.gen";
import { BOOKING_STATUS, dateLong, ROLE_LABEL, rupiahFull } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useLoad } from "@/lib/use-load";

type Booking = AdminListBookingsOutput["bookings"][number];
type Application = AdminListApplicationsOutput["applications"][number];
type Item =
  | { kind: "booking"; row: Booking }
  | { kind: "application"; row: Application }
  | { kind: "package"; row: PackageCommission };
type Tab = "bookings" | "applications" | "packages";
type BookingStatus = "pending" | "confirmed" | "departed" | "completed" | "cancelled";

const NEXT: Record<string, { status: BookingStatus; label: string } | undefined> = {
  pending: { status: "confirmed", label: "Konfirmasi pembayaran" },
  confirmed: { status: "departed", label: "Tandai berangkat" },
  departed: { status: "completed", label: "Tandai selesai" },
};

const APPLICATION_STATUS: Record<string, string> = {
  pending: "Menunggu verifikasi",
  approved: "Disetujui",
  rejected: "Ditolak",
};

export default function Tim() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("bookings");
  const [busyId, setBusyId] = useState<string | null>(null);
  const bookings = useLoad(adminListBookings);
  const applications = useLoad(adminListApplications);
  const packages = useLoad(adminListPackageCommissions);
  const source = tab === "bookings" ? bookings : tab === "applications" ? applications : packages;

  const items: Item[] =
    tab === "bookings"
      ? (bookings.data?.bookings ?? []).map((row) => ({ kind: "booking", row }))
      : tab === "applications"
        ? (applications.data?.applications ?? []).map((row) => ({ kind: "application", row }))
        : (packages.data?.packages ?? []).map((row) => ({ kind: "package", row }));

  async function saveCommission(row: PackageCommission, commissionIdr: number) {
    setBusyId(row.id);
    try {
      const updated = await adminSetPackageCommission({ id: row.id, commissionIdr });
      packages.set({
        packages: (packages.data?.packages ?? []).map((p) => (p.id === updated.id ? updated : p)),
      });
      toast.show({
        message: `${row.name}: komisi ${rupiahFull(updated.commissionIdr)} per jamaah`,
      });
    } catch {
      toast.show({ message: "Komisi belum tersimpan. Coba lagi." });
    } finally {
      setBusyId(null);
    }
  }

  async function updateBooking(row: Booking, status: BookingStatus) {
    setBusyId(row.id);
    try {
      const updated = await adminUpdateBooking({ id: row.id, status });
      bookings.set({
        bookings: (bookings.data?.bookings ?? []).map((b) => (b.id === updated.id ? updated : b)),
      });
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
      applications.set({
        applications: (applications.data?.applications ?? []).map((a) =>
          a.id === updated.id ? updated : a,
        ),
      });
      toast.show({ message: `${row.fullName}: ${APPLICATION_STATUS[decision]}` });
    } catch {
      toast.show({ message: "Perubahan belum tersimpan. Coba lagi." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        data={items}
        keyExtractor={(item) => `${item.kind}-${item.row.id}`}
        refreshing={source.loading && source.data !== null}
        onRefresh={source.reload}
        contentContainerStyle={[readable, { padding: 20, gap: 12 }]}
        ListHeaderComponent={
          <SegmentedControl<Tab>
            options={[
              { label: "Jamaah", value: "bookings" },
              { label: "Mitra", value: "applications" },
              { label: "Komisi", value: "packages" },
            ]}
            value={tab}
            onChange={setTab}
          />
        }
        renderItem={({ item }) => {
          const busy = busyId === item.row.id;
          if (item.kind === "package") {
            const row = item.row;
            return (
              <CommissionRow
                row={row}
                busy={busy}
                onSave={(amount) => void saveCommission(row, amount)}
              />
            );
          }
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
                <Text className="mt-stack text-sm font-semibold text-primary">
                  {BOOKING_STATUS[row.status] ?? row.status}
                </Text>
                {next || row.status === "pending" || row.status === "confirmed" ? (
                  <View className="mt-item flex-row flex-wrap gap-stack">
                    {next ? (
                      <Button disabled={busy} onPress={() => void updateBooking(row, next.status)}>
                        {next.label}
                      </Button>
                    ) : null}
                    {row.status === "pending" || row.status === "confirmed" ? (
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onPress={() => void updateBooking(row, "cancelled")}
                      >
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
              <Text className="mt-stack text-sm font-semibold text-primary">
                {APPLICATION_STATUS[row.status] ?? row.status}
              </Text>
              {row.status === "pending" ? (
                <View className="mt-item flex-row flex-wrap gap-stack">
                  <Button disabled={busy} onPress={() => void review(row, "approved")}>
                    Setujui
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onPress={() => void review(row, "rejected")}
                  >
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
              <Text variant="caption">
                {tab === "bookings"
                  ? "Pendaftaran jamaah yang masuk akan tampil di sini."
                  : tab === "applications"
                    ? "Pendaftaran mitra yang masuk akan tampil di sini."
                    : "Paket yang dibuka akan tampil di sini untuk diisi komisinya."}
              </Text>
            )}
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
}
