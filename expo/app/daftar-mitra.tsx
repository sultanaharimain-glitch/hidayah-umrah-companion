import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Heading } from "@/components/Heading";
import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { ApiError, submitAgentApplication } from "@/lib/api.gen";
import { authMessage } from "@/lib/auth-message";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { signIn, signUp, useLovableSession } from "@/lib/lovable-auth-phone";
import { keyboardScrollProps } from "@/lib/motion";

type Role = "agent" | "tour_leader" | "muthowif";

export default function DaftarMitra() {
  const insets = useSafeAreaInsets();
  const session = useLovableSession();
  const [role, setRole] = useState<Role>("agent");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [experience, setExperience] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit() {
    if (name.trim().length < 2) return setError("Isi nama lengkap Anda.");
    if (phone.replace(/\D/g, "").length < 8) return setError("Isi nomor WhatsApp yang dapat dihubungi.");
    if (city.trim().length < 2) return setError("Isi kota domisili Anda.");
    setBusy(true);
    setError(null);
    try {
      await submitAgentApplication({ fullName: name.trim(), phone: phone.trim(), city: city.trim(), roleWanted: role, experience: experience.trim() || undefined });
      success();
      setSent(true);
    } catch (caught) {
      setError(caught instanceof ApiError && caught.status === 409 ? "Anda sudah mengirim pendaftaran. Tim kami sedang memverifikasinya." : "Pendaftaran belum terkirim. Periksa koneksi Anda, lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" {...keyboardScrollProps} contentContainerStyle={[readable, { padding: 20, paddingBottom: insets.bottom + 32, gap: 12 }]}>
        {sent ? (
          <>
            <Heading size={28}>Pendaftaran terkirim</Heading>
            <Text>Tim Karin Hidayah Tour akan memverifikasi data Anda. Hasilnya kami kabarkan lewat notifikasi di aplikasi.</Text>
            <Button className="mt-item" onPress={() => router.back()}>
              Selesai
            </Button>
          </>
        ) : session.status !== "signedIn" ? (
          <>
            <Heading size={28}>Bergabung sebagai Mitra</Heading>
            <Text>Agen, Tour Leader dan Muthowif mendaftar di sini. Setiap pendaftaran diverifikasi oleh tim perusahaan sebelum aktif.</Text>
            <Text variant="caption">Buat akun atau masuk terlebih dahulu untuk mengisi formulir.</Text>
            <Button className="mt-item" disabled={session.status === "loading"} onPress={() => void signUp().catch((e) => setError(authMessage(e)))}>
              Buat akun
            </Button>
            <Button variant="tinted" disabled={session.status === "loading"} onPress={() => void signIn().catch((e) => setError(authMessage(e)))}>
              Sudah punya akun, masuk
            </Button>
            {error ? <Text className="text-destructive">{error}</Text> : null}
          </>
        ) : (
          <>
            <Text>Pendaftaran diverifikasi oleh tim perusahaan sebelum aktif.</Text>
            <View className="mt-stack">
              <SegmentedControl<Role>
                options={[
                  { label: "Agen / Mitra", value: "agent" },
                  { label: "Tour Leader", value: "tour_leader" },
                  { label: "Muthowif", value: "muthowif" },
                ]}
                value={role}
                onChange={setRole}
              />
            </View>
            <Input placeholder="Nama lengkap" value={name} onChangeText={setName} autoComplete="name" textContentType="name" autoCapitalize="words" />
            <Input placeholder="Nomor WhatsApp" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
            <Input placeholder="Kota domisili" value={city} onChangeText={setCity} autoCapitalize="words" textContentType="addressCity" />
            <Input placeholder="Pengalaman Anda (opsional)" value={experience} onChangeText={setExperience} multiline className="min-h-[110px]" />
            {error ? <Text className="text-destructive">{error}</Text> : null}
            <Button disabled={busy} onPress={() => void submit()}>
              {busy ? "Mengirim…" : "Kirim pendaftaran"}
            </Button>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
