import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, TextInput, View } from "react-native";

import { Heading } from "@/components/Heading";
import { Row } from "@/components/Row";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { getMe, listMyBookings } from "@/lib/api.gen";
import { authMessage } from "@/lib/auth-message";
import { BOOKING_STATUS, dateLong, JAMAAH_STATUS, ROLE_LABEL } from "@/lib/format";
import { readable } from "@/lib/layout";
import { signIn, signOut, signUp, useSupabaseSession } from "@/lib/supabase-auth";
import { useTabPadding } from "@/lib/screen";
import { useLoad } from "@/lib/use-load";

const APPLICATION_STATUS: Record<string, string> = { pending: "Menunggu verifikasi tim", approved: "Disetujui", rejected: "Belum disetujui" };

export default function Akun() {
  const pad = useTabPadding();
  const session = useSupabaseSession();
  const signedIn = session.status === "signedIn";
  const me = useLoad(getMe, signedIn);
  const bookings = useLoad(listMyBookings, signedIn);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    setNotice(null);
    action()
      .catch((caught) => setError(caught))
      .finally(() => setBusy(false));
  }

  const shownError = error ?? session.error;
  const container = [readable, { paddingTop: pad.top + 16, paddingBottom: pad.bottom }];

  if (!signedIn) {
    return (
      <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={container}>
        <View className="items-center px-margin pt-group">
          <Image source={require("../../assets/logo.png")} style={{ width: 120, height: 120 }} accessibilityLabel="Logo Karin Hidayah Tour" />
          <Heading size={28} style={{ textAlign: "center", marginTop: 12 }}>
            Karin Hidayah Tour
          </Heading>
          <Text variant="caption" className="mt-stack text-center">
            Masuk menggunakan email dan kata sandi untuk mendaftar paket dan memantau perjalanan.
          </Text>
        </View>
        <View className="mt-group gap-item px-margin">
          <TextInput autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="Alamat email" placeholderTextColor="#888888" value={email} onChangeText={setEmail} className="rounded-xl border border-border bg-background px-4 py-3 text-foreground" />
          <TextInput autoCapitalize="none" autoComplete="password" placeholder="Kata sandi (minimal 8 karakter)" placeholderTextColor="#888888" secureTextEntry value={password} onChangeText={setPassword} className="rounded-xl border border-border bg-background px-4 py-3 text-foreground" />
          <Button disabled={busy || session.status === "loading" || !email.trim() || !password} onPress={() => run(() => signIn(email, password))}>
            Masuk
          </Button>
          <Button variant="tinted" disabled={busy || session.status === "loading" || !email.trim() || password.length < 8} onPress={() => run(async () => { const needsConfirmation = await signUp(email, password); setNotice(needsConfirmation ? "Akun dibuat. Silakan verifikasi melalui tautan yang dikirim ke email Anda, lalu masuk." : "Akun berhasil dibuat."); })}>
            Buat akun baru
          </Button>
          {notice ? <Text className="text-center text-foreground">{notice}</Text> : null}
          {shownError ? <Text className="text-center text-destructive">{authMessage(shownError)}</Text> : null}
        </View>
        <View className="mt-group">
          <Row icon="person.badge.plus" title="Daftar sebagai Mitra" detail="Agen, Tour Leader atau Muthowif" onPress={() => router.push("/daftar-mitra")} />
          <Row icon="lock" title="Kebijakan Privasi" onPress={() => router.push("/privacy-policy")} last />
        </View>
      </ScrollView>
    );
  }

  const user = session.user;
  const roles = me.data?.roles ?? [];
  const isTeam = roles.includes("admin") || roles.includes("staff");
  const list = bookings.data?.bookings ?? [];

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={container}>
      <View className="px-margin">
        <Heading size={34}>{user.name ?? "Akun Saya"}</Heading>
        {user.email ? <Text variant="caption">{user.email}</Text> : null}
        <View className="mt-item flex-row flex-wrap gap-stack">
          <View className="rounded-full bg-primary px-item py-inline">
            <Text className="text-sm font-semibold text-primary-foreground">{me.data ? (JAMAAH_STATUS[me.data.status] ?? me.data.status) : "Memuat status…"}</Text>
          </View>
          {roles.map((role) => (
            <View key={role} className="rounded-full bg-secondary px-item py-inline">
              <Text className="text-sm font-semibold">{ROLE_LABEL[role] ?? role}</Text>
            </View>
          ))}
        </View>
        {me.failed ? (
          <View className="mt-item items-start gap-stack">
            <Text variant="caption">Status akun belum dapat dimuat.</Text>
            <Button variant="tinted" onPress={me.reload}>
              Coba lagi
            </Button>
          </View>
        ) : null}
      </View>

      <View className="mt-group px-margin">
        <Heading>Pendaftaran saya</Heading>
      </View>
      <View className="mt-stack">
        {bookings.loading && !bookings.data ? (
          <View className="mx-margin h-[64px] rounded-card bg-muted" />
        ) : bookings.failed ? (
          <View className="items-start gap-stack px-margin">
            <Text variant="caption">Pendaftaran belum dapat dimuat.</Text>
            <Button variant="tinted" onPress={bookings.reload}>
              Coba lagi
            </Button>
          </View>
        ) : list.length === 0 ? (
          <View className="items-start gap-stack px-margin">
            <Text variant="caption">Paket yang Anda daftarkan akan tampil di sini.</Text>
            <Button variant="tinted" onPress={() => router.navigate("/paket")}>
              Lihat paket umrah
            </Button>
          </View>
        ) : (
          list.map((booking, index) => (
            <Row
              key={booking.id}
              title={booking.packageName}
              detail={`${BOOKING_STATUS[booking.status] ?? booking.status} · ${booking.pax} jamaah · berangkat ${dateLong(booking.departureDate)}`}
              last={index === list.length - 1}
            />
          ))
        )}
      </View>

      <View className="mt-group">
        <Row
          icon="bell"
          title="Notifikasi"
          value={me.data && me.data.unreadNotifications > 0 ? `${me.data.unreadNotifications} baru` : undefined}
          onPress={() => router.push("/notifikasi")}
        />
        {me.data?.applicationStatus ? (
          <Row icon="person.badge.plus" title="Pendaftaran Mitra" detail={APPLICATION_STATUS[me.data.applicationStatus] ?? me.data.applicationStatus} />
        ) : (
          <Row icon="person.badge.plus" title="Daftar sebagai Mitra" detail="Agen, Tour Leader atau Muthowif" onPress={() => router.push("/daftar-mitra")} />
        )}
        {roles.includes("agent") ? <Row icon="chart.bar" title="Dasbor Agen" detail="Jamaah, performa dan komisi Anda" onPress={() => router.push("/agen")} /> : null}
        {isTeam ? <Row icon="checklist" title="Panel Tim" detail="Konfirmasi pendaftaran, verifikasi mitra dan komisi paket" onPress={() => router.push("/tim")} /> : null}
        {isTeam ? <Row icon="paperplane" title="Kirim Kabar" detail="Pengumuman untuk jamaah satu rombongan" onPress={() => router.push("/tim-kabar")} /> : null}
        <Row icon="lock" title="Kebijakan Privasi" onPress={() => router.push("/privacy-policy")} />
        <Row icon="trash" title="Hapus akun" detail="Menghapus akun dan data Anda secara permanen" onPress={() => router.push("/hapus-akun")} last />
      </View>

      <View className="mt-group px-margin">
        <Button variant="tinted" disabled={busy} onPress={() => run(signOut)}>
          Keluar
        </Button>
        {shownError ? <Text className="mt-stack text-center text-destructive">{authMessage(shownError)}</Text> : null}
      </View>
    </ScrollView>
  );
}
