import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Heading } from "@/components/Heading";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { adminListPackageCommissions, adminSendAnnouncement } from "@/lib/api.gen";
import { dateLong } from "@/lib/format";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function TimKabar() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const packages = useLoad(adminListPackageCommissions);
  const [packageId, setPackageId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const list = packages.data?.packages ?? [];
  const chosen = list.find((p) => p.id === packageId) ?? null;

  function review() {
    if (!chosen) return setError("Pilih rombongan yang akan menerima kabar ini.");
    if (title.trim().length < 3) return setError("Isi judul kabar, misalnya “Kumpul di lobi pukul 03.00”.");
    if (body.trim().length < 1) return setError("Isi pesan untuk jamaah.");
    setError(null);
    setConfirming(true);
  }

  async function send() {
    if (!chosen) return;
    setBusy(true);
    setError(null);
    try {
      const result = await adminSendAnnouncement({ packageId: chosen.id, title: title.trim(), body: body.trim() });
      setConfirming(false);
      if (result.recipients === 0) {
        setError("Belum ada jamaah terkonfirmasi di rombongan ini, jadi kabar tidak terkirim.");
        return;
      }
      success();
      toast.show({ message: `Kabar terkirim ke ${result.recipients} akun jamaah.` });
      setTitle("");
      setBody("");
    } catch {
      setConfirming(false);
      setError("Kabar belum terkirim. Periksa koneksi Anda, lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        {...keyboardScrollProps}
        contentContainerStyle={[readable, { paddingTop: 16, paddingBottom: insets.bottom + 32 }]}
      >
        <View className="px-margin">
          <Heading>Rombongan</Heading>
        </View>
        <View className="mt-stack">
          {packages.failed ? (
            <View className="items-start gap-stack px-margin">
              <Text>Daftar paket belum dapat dimuat. Halaman ini khusus tim perusahaan.</Text>
              <Button variant="tinted" onPress={packages.reload}>
                Coba lagi
              </Button>
            </View>
          ) : packages.loading && !packages.data ? (
            <View className="mx-margin h-[128px] rounded-card bg-muted" />
          ) : list.length === 0 ? (
            <Text variant="caption" className="px-margin">
              Belum ada paket yang dibuka.
            </Text>
          ) : (
            list.map((item, index) => {
              const selected = item.id === packageId;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setPackageId(item.id);
                    setConfirming(false);
                  }}
                  className="min-h-[56px] flex-row items-center gap-item px-margin active:bg-secondary"
                >
                  <View className={`min-h-[56px] flex-1 flex-row items-center gap-item py-item ${index === list.length - 1 ? "" : "border-b-hairline border-border"}`}>
                    <View className="flex-1">
                      <Text className={selected ? "font-semibold text-primary" : ""}>{item.name}</Text>
                      <Text variant="caption">Berangkat {dateLong(item.departureDate)}</Text>
                    </View>
                    {selected ? <SymbolView {...symbolProps("checkmark")} size={20} tintColor={c.primary} /> : null}
                  </View>
                </Pressable>
              );
            })
          )}
        </View>

        <View className="mt-group gap-item px-margin">
          <Heading>Kabar</Heading>
          <Input
            placeholder="Judul, misalnya: Kumpul di lobi pukul 03.00"
            value={title}
            maxLength={80}
            onChangeText={(value) => {
              setTitle(value);
              setConfirming(false);
            }}
          />
          <Input
            placeholder="Pesan untuk jamaah"
            value={body}
            maxLength={500}
            multiline
            className="min-h-[120px]"
            onChangeText={(value) => {
              setBody(value);
              setConfirming(false);
            }}
          />
          <Text variant="caption">
            Kabar masuk ke halaman Notifikasi setiap jamaah yang pendaftarannya terkonfirmasi atau sedang berangkat di rombongan ini.
          </Text>
          {error ? <Text className="text-destructive">{error}</Text> : null}
          {confirming && chosen ? (
            <View className="gap-stack rounded-card bg-card p-inset">
              <Text>
                Kirim “{title.trim()}” ke jamaah {chosen.name}? Kabar yang sudah terkirim tidak dapat ditarik.
              </Text>
              <View className="flex-row flex-wrap gap-stack">
                <Button disabled={busy} onPress={() => void send()}>
                  {busy ? "Mengirim…" : "Ya, kirim"}
                </Button>
                <Button variant="ghost" disabled={busy} onPress={() => setConfirming(false)}>
                  Batal
                </Button>
              </View>
            </View>
          ) : (
            <Button onPress={review}>Kirim kabar</Button>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
