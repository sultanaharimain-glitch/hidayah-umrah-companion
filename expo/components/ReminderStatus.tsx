import { Platform, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { notices } from "@/lib/notices";
import { useNotificationPermission } from "@/lib/os/notifications";

/** Keadaan pengingat keberangkatan di ponsel ini, di atas daftar notifikasi. */
export function ReminderStatus() {
  const permission = useNotificationPermission();
  const upcoming = notices.useUpcoming();
  if (Platform.OS === "web" || permission.state === "unknown") return null;
  const next = upcoming[0];

  return (
    <View className="mx-margin mb-item gap-stack rounded-card bg-card p-inset">
      <Text className="font-semibold">Pengingat keberangkatan</Text>
      {permission.allowed ? (
        <Text variant="caption">
          {next
            ? `Aktif. Berikutnya ${next.at.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}: ${next.title}.`
            : "Aktif. Pengingat dijadwalkan setelah pendaftaran Anda terkonfirmasi."}
        </Text>
      ) : permission.state === "undetermined" ? (
        <>
          <Text variant="caption">Izinkan notifikasi agar ponsel mengingatkan Anda menjelang keberangkatan umrah.</Text>
          <View className="items-start">
            <Button variant="tinted" onPress={() => void permission.ask()}>
              Aktifkan pengingat
            </Button>
          </View>
        </>
      ) : (
        <>
          <Text variant="caption">Notifikasi untuk aplikasi ini dimatikan di ponsel, jadi pengingat tidak dapat muncul.</Text>
          <View className="items-start">
            <Button variant="tinted" onPress={() => void permission.openSettings()}>
              Buka Pengaturan
            </Button>
          </View>
        </>
      )}
    </View>
  );
}
