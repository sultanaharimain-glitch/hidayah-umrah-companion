import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Linking, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Heading } from "@/components/Heading";
import { Row } from "@/components/Row";
import { Stepper } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { ApiError, createBooking, getPackage } from "@/lib/api.gen";
import { authMessage } from "@/lib/auth-message";
import { dateLong, OFFICE, rupiahFull } from "@/lib/format";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { signIn, useLovableSession } from "@/lib/lovable-auth-phone";
import { keyboardScrollProps } from "@/lib/motion";
import { useLoad } from "@/lib/use-load";

export default function PaketDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const session = useLovableSession();
  const pkg = useLoad(() => getPackage({ id: String(id) }));
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pax, setPax] = useState(1);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const item = pkg.data;

  function start() {
    setError(null);
    if (session.status === "signedIn") {
      if (!name && session.user.name) setName(session.user.name);
      setOpen(true);
      return;
    }
    // Dipanggil langsung dari ketukan agar jendela masuk tidak diblokir.
    signIn()
      .then((user) => {
        if (user) {
          if (user.name) setName(user.name);
          setOpen(true);
        }
      })
      .catch((caught) => setError(authMessage(caught)));
  }

  async function submit() {
    if (!item) return;
    if (name.trim().length < 2) return setError("Isi nama lengkap sesuai paspor.");
    if (phone.replace(/\D/g, "").length < 8) return setError("Isi nomor WhatsApp yang dapat dihubungi.");
    setBusy(true);
    setError(null);
    try {
      await createBooking({ packageId: item.id, pax, contactName: name.trim(), contactPhone: phone.trim(), note: note.trim() || undefined });
      success();
      setSent(true);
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
        {!item ? (
          pkg.failed ? (
            <View className="items-start gap-stack px-margin">
              <Text>Paket ini belum dapat dimuat.</Text>
              <Button variant="tinted" onPress={pkg.reload}>
                Coba lagi
              </Button>
            </View>
          ) : (
            <View className="gap-item px-margin">
              <View className="h-[40px] w-2/3 rounded-control bg-muted" />
              <View className="h-[90px] rounded-card bg-muted" />
              <View className="h-[220px] rounded-card bg-muted" />
            </View>
          )
        ) : sent ? (
          <View className="px-margin">
            <Heading size={28}>Pendaftaran terkirim</Heading>
            <Text className="mt-item">
              Langkah berikutnya, silakan datang ke {OFFICE.name} di {OFFICE.city} untuk pembayaran {item.name}. Setelah pembayaran, tim kami mengonfirmasi pendaftaran dan status Anda menjadi Jamaah.
            </Text>
            <View className="mt-group gap-item">
              <Button onPress={() => void Linking.openURL(`https://wa.me/${OFFICE.whatsapp}`)}>Hubungi kantor lewat WhatsApp</Button>
              <Button variant="tinted" onPress={() => router.navigate("/akun")}>
                Lihat pendaftaran saya
              </Button>
            </View>
          </View>
        ) : (
          <>
            <View className="px-margin">
              <Text className="text-sm font-semibold text-primary">
                {item.tier} · {item.durationDays} hari
              </Text>
              <Heading size={28} style={{ marginTop: 4 }}>
                {item.name}
              </Heading>
              <Text className="mt-stack">{item.summary}</Text>
              <View className="mt-group flex-row items-baseline gap-stack">
                <Heading size={34}>{rupiahFull(item.priceIdr)}</Heading>
                <Text variant="caption">per jamaah</Text>
              </View>
            </View>

            <View className="mt-group">
              <Row title="Keberangkatan" value={dateLong(item.departureDate)} />
              <Row title="Penerbangan" detail={item.airline} />
              <Row title="Hotel Makkah" detail={item.hotelMakkah} />
              <Row title="Hotel Madinah" detail={item.hotelMadinah} />
              <Row title="Sisa kursi" value={String(item.seatsLeft)} last />
            </View>

            <View className="mt-group px-margin">
              <Heading>Termasuk</Heading>
              {item.highlights.map((line) => (
                <Text key={line} className="mt-stack">
                  {line}
                </Text>
              ))}
            </View>

            {open ? (
              <View className="mt-group gap-item px-margin">
                <Heading>Data pendaftar</Heading>
                <Input placeholder="Nama lengkap sesuai paspor" value={name} onChangeText={setName} autoComplete="name" textContentType="name" autoCapitalize="words" />
                <Input placeholder="Nomor WhatsApp" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
                <Stepper label="Jumlah jamaah" value={pax} min={1} max={Math.max(1, Math.min(50, item.seatsLeft))} onChange={setPax} format={(v) => `${v} orang`} />
                <Input placeholder="Catatan (opsional)" value={note} onChangeText={setNote} multiline className="min-h-[88px]" />
                <Text variant="caption">Pembayaran dilakukan di {OFFICE.name}, tidak di aplikasi.</Text>
                {error ? <Text className="text-destructive">{error}</Text> : null}
                <Button disabled={busy} onPress={() => void submit()}>
                  {busy ? "Mengirim…" : "Kirim pendaftaran"}
                </Button>
              </View>
            ) : (
              <View className="mt-group gap-item px-margin">
                {error ? <Text className="text-destructive">{error}</Text> : null}
                <Button onPress={start}>{session.status === "signedIn" ? "Daftar paket ini" : "Masuk untuk mendaftar"}</Button>
                <Button variant="tinted" onPress={() => void Linking.openURL(`https://wa.me/${OFFICE.whatsapp}`)}>
                  Konsultasi dengan tim
                </Button>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
