import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Heading } from "@/components/Heading";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteMyAccount } from "@/lib/api.gen";
import { OFFICE } from "@/lib/format";
import { readable } from "@/lib/layout";
import { forgetSession, useSupabaseSession } from "@/lib/supabase-auth";

const REMOVED = [
  "Akun dan profil Anda, termasuk alamat email untuk masuk",
  "Semua notifikasi dan pengingat keberangkatan di ponsel ini",
  "Pendaftaran mitra dan peran Anda di aplikasi",
  "Pendaftaran paket yang belum dibayar",
];

export default function HapusAkun() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const session = useSupabaseSession();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await deleteMyAccount();
    } catch {
      setBusy(false);
      setConfirming(false);
      setError(`Akun belum dapat dihapus. Periksa koneksi Anda, lalu coba lagi. Bila tetap gagal, hubungi kami di WhatsApp ${OFFICE.phone}.`);
      return;
    }
    // Akun sudah tidak ada di server, jadi cukup lupakan sesi di ponsel ini.
    await forgetSession().catch(() => undefined);
    toast.show({ message: "Akun Anda sudah dihapus." });
    router.dismissTo("/akun");
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[readable, { paddingTop: 16, paddingBottom: insets.bottom + 32 }]}
    >
      <View className="gap-item px-margin">
        <Heading size={28}>Hapus akun secara permanen</Heading>
        {session.status === "signedIn" && session.user.email ? <Text variant="caption">{session.user.email}</Text> : null}
        <Text>Setelah dihapus, akun tidak dapat dipulihkan. Yang ikut terhapus:</Text>
        <View className="gap-stack">
          {REMOVED.map((line) => (
            <View key={line} className="flex-row gap-stack">
              <Text>•</Text>
              <Text className="flex-1">{line}</Text>
            </View>
          ))}
        </View>
        <Text variant="caption">
          Pendaftaran yang sudah dibayar di kantor tetap kami simpan sebagai catatan transaksi. Untuk meminta penghapusannya, hubungi {OFFICE.name} di WhatsApp {OFFICE.phone}.
        </Text>
        {error ? <Text className="text-destructive">{error}</Text> : null}
        {session.status !== "signedIn" ? (
          <Text variant="caption">Masuk ke akun Anda terlebih dahulu untuk menghapusnya.</Text>
        ) : confirming ? (
          <View className="gap-stack rounded-card bg-card p-inset">
            <Text>Yakin ingin menghapus akun ini? Tindakan ini tidak dapat dibatalkan.</Text>
            <View className="flex-row flex-wrap gap-stack">
              <Button className="bg-destructive" disabled={busy} onPress={() => void remove()}>
                {busy ? "Menghapus…" : "Ya, hapus akun saya"}
              </Button>
              <Button variant="ghost" disabled={busy} onPress={() => setConfirming(false)}>
                Batal
              </Button>
            </View>
          </View>
        ) : (
          <Button variant="tinted" onPress={() => setConfirming(true)}>
            Hapus akun saya
          </Button>
        )}
      </View>
    </ScrollView>
  );
}
