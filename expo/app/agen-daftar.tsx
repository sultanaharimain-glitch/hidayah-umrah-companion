import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Heading } from "@/components/Heading";
import { Stepper } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { agentCreateBooking, ApiError, listAgentPackages } from "@/lib/api.gen";
import { dateLong, OFFICE, rupiahFull } from "@/lib/format";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function AgenDaftar() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const packages = useLoad(listAgentPackages);
  const [packageId, setPackageId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pax, setPax] = useState(1);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const list = packages.data?.packages ?? [];
  const chosen = list.find((p) => p.id === packageId) ?? null;

  async function submit() {
    if (!chosen) return setError("Pilih paket untuk jamaah ini.");
    if (name.trim().length < 2) return setError("Isi nama lengkap jamaah sesuai paspor.");
    if (phone.replace(/\D/g, "").length < 8) return setError("Isi nomor WhatsApp jamaah yang dapat dihubungi.");
    setBusy(true);
    setError(null);
    try {
      await agentCreateBooking({ packageId: chosen.id, pax, contactName: name.trim(), contactPhone: phone.trim(), note: note.trim() || undefined });
      success();
      toast.show({ message: `${name.trim()} terdaftar. Pembayaran di ${OFFICE.name}.` });
      router.back();
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 409
          ? "Sisa kursi tidak cukup untuk jumlah jamaah ini."
          : "Pendaftaran belum terkirim. Periksa koneksi Anda, lalu coba lagi.",
      );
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
          <Heading>Paket</Heading>
        </View>
        <View className="mt-stack">
          {packages.failed ? (
            <View className="items-start gap-stack px-margin">
              <Text>Daftar paket belum dapat dimuat.</Text>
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
                    setPax((value) => Math.max(1, Math.min(value, item.seatsLeft)));
                  }}
                  className="min-h-[64px] flex-row items-center gap-item px-margin active:bg-secondary"
                >
                  <View className={`min-h-[64px] flex-1 flex-row items-center gap-item py-item ${index === list.length - 1 ? "" : "border-b-hairline border-border"}`}>
                    <View className="flex-1">
                      <Text className={selected ? "font-semibold text-primary" : ""}>{item.name}</Text>
                      <Text variant="caption">Berangkat {dateLong(item.departureDate)}</Text>
                      <Text variant="caption">
                        {item.commissionIdr > 0 ? `Komisi ${rupiahFull(item.commissionIdr)} per jamaah` : "Komisi belum ditetapkan"}
                      </Text>
                    </View>
                    {selected ? <SymbolView {...symbolProps("checkmark")} size={20} tintColor={c.primary} /> : null}
                  </View>
                </Pressable>
              );
            })
          )}
        </View>

        <View className="mt-group gap-item px-margin">
          <Heading>Data jamaah</Heading>
          <Input placeholder="Nama lengkap sesuai paspor" value={name} onChangeText={setName} autoCapitalize="words" />
          <Input placeholder="Nomor WhatsApp jamaah" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Stepper label="Jumlah jamaah" value={pax} min={1} max={Math.max(1, Math.min(50, chosen?.seatsLeft ?? 50))} onChange={setPax} format={(v) => `${v} orang`} />
          <Input placeholder="Catatan (opsional)" value={note} onChangeText={setNote} multiline className="min-h-[88px]" />
          <Text variant="caption">Jamaah membayar di {OFFICE.name}. Setelah tim mengonfirmasi, komisi Anda mulai dihitung.</Text>
          {error ? <Text className="text-destructive">{error}</Text> : null}
          <Button disabled={busy} onPress={() => void submit()}>
            {busy ? "Mengirim…" : "Daftarkan jamaah"}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
