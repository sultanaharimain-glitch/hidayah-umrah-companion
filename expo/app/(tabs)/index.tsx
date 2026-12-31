import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useIsFocused } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, ScrollView, Text as RNText, View } from "react-native";

import { Heading } from "@/components/Heading";
import { PackageCard } from "@/components/PackageCard";
import { Countdown, useNow } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Shelf } from "@/components/ui/Shelf";
import { Text } from "@/components/ui/Text";
import { listMyBookings, listPackages } from "@/lib/api.gen";
import { useCity } from "@/lib/city";
import { BOOKING_STATUS, dateLong, OFFICE } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useLovableSession } from "@/lib/lovable-auth-phone";
import { clock, todayAndNext } from "@/lib/prayer";
import { useTabPadding } from "@/lib/screen";
import { brand, fonts } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function Beranda() {
  const pad = useTabPadding(true);
  const focused = useIsFocused();
  const city = useCity();
  const minute = useNow("minute");
  const [, bump] = useState(0);
  const { today, next } = todayAndNext(city, new Date(Math.max(minute.getTime(), Date.now())));
  const session = useLovableSession();
  const packages = useLoad(listPackages);
  const bookings = useLoad(listMyBookings, session.status === "signedIn");
  const trip = bookings.data?.bookings.find((b) => b.status !== "cancelled" && b.status !== "completed");

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: pad.bottom }}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={{ height: 400 + pad.top, backgroundColor: brand.navyDeep }}>
        <Image source={require("../../assets/kaaba.jpg")} contentFit="cover" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} accessible={false} />
        <LinearGradient
          colors={["rgba(11,18,38,0.55)", "rgba(11,18,38,0.15)", "rgba(11,18,38,0)"]}
          locations={[0, 0.55, 1]}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        />
        <View style={[readable, { paddingTop: pad.top + 12, paddingHorizontal: 20 }]}>
          <View className="flex-row items-center gap-stack">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-white">
              <Image source={require("../../assets/logo.png")} style={{ width: 28, height: 28 }} accessible={false} />
            </View>
            <RNText style={{ fontFamily: fonts.display, fontSize: 17, lineHeight: 22, color: brand.onNavy }}>Karin Hidayah Tour</RNText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Waktu sholat berikutnya ${next.label} pukul ${clock(city, next.at)} di ${city.name}. Buka jadwal sholat`}
            onPress={() => router.navigate("/ibadah")}
            className="mt-group min-h-[44px] active:opacity-80"
          >
            <RNText style={{ fontSize: 15, lineHeight: 20, color: brand.onNavyMuted }}>
              {next.label} di {city.name}
            </RNText>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
              <RNText style={{ fontFamily: fonts.display, fontSize: 72, lineHeight: 86, color: brand.onNavy, fontVariant: ["tabular-nums"] }}>
                {clock(city, next.at)}
              </RNText>
              <RNText style={{ fontSize: 15, color: brand.gold }}>{city.zone}</RNText>
            </View>
            <Countdown to={next.at} size={15} color={brand.gold} prefix="dalam " onEnd={() => bump((n) => n + 1)} />
          </Pressable>
        </View>
      </View>

      <View style={readable}>
        <View className="flex-row px-margin pt-inset">
          {today.map((slot) => {
            const active = slot.key === next.key;
            return (
              <View key={slot.key} className="flex-1 items-center gap-inline">
                <Text className={active ? "text-sm font-semibold text-primary" : "text-sm text-muted-foreground"}>{slot.label}</Text>
                <Text className={active ? "font-bold text-primary" : "font-semibold"} style={{ fontVariant: ["tabular-nums"] }}>
                  {clock(city, slot.at)}
                </Text>
              </View>
            );
          })}
        </View>

        {trip ? (
          <Pressable accessibilityRole="button" onPress={() => router.navigate("/akun")} className="mx-margin mt-group rounded-card p-inset active:opacity-90" style={{ backgroundColor: brand.navy }}>
            <RNText style={{ fontSize: 13, lineHeight: 18, color: brand.gold }}>Perjalanan Anda</RNText>
            <RNText style={{ fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: brand.onNavy, marginTop: 2 }}>{trip.packageName}</RNText>
            <RNText style={{ fontSize: 15, lineHeight: 20, color: brand.onNavyMuted, marginTop: 4 }}>
              {BOOKING_STATUS[trip.status] ?? trip.status} · berangkat {dateLong(trip.departureDate)}
            </RNText>
          </Pressable>
        ) : null}

        <View className="mt-group px-margin">
          <Heading>Paket pilihan</Heading>
        </View>
      </View>
      <View className="mt-item">
        {packages.data ? (
          <Shelf
            data={packages.data.packages}
            keyExtractor={(item) => item.id}
            itemWidth={290}
            accessibilityLabel="Paket umrah pilihan"
            renderItem={(item) => <PackageCard item={item} compact />}
          />
        ) : packages.failed ? (
          <View className="items-start gap-stack px-margin">
            <Text variant="caption">Daftar paket belum dapat dimuat.</Text>
            <Button variant="tinted" onPress={packages.reload}>
              Coba lagi
            </Button>
          </View>
        ) : (
          <View className="flex-row gap-item px-margin">
            <View className="h-[150px] w-[290px] rounded-card bg-muted" />
            <View className="h-[150px] w-[60px] rounded-card bg-muted" />
          </View>
        )}
      </View>

      <View style={readable}>
        <View className="mt-group px-margin">
          <Heading>Konsultasi</Heading>
          <Text variant="caption" className="mt-inline">
            Tanyakan persiapan umrah kepada asisten, atau bicara langsung dengan tim kami.
          </Text>
          <View className="mt-item flex-row gap-item">
            <Button className="flex-1" onPress={() => router.navigate("/asisten")}>
              Tanya Asisten
            </Button>
            <Button className="flex-1" variant="tinted" onPress={() => void Linking.openURL(`https://wa.me/${OFFICE.whatsapp}`)}>
              WhatsApp Tim
            </Button>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
