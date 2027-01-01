import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";
import * as Location from "expo-location";

import { supabase, useSupabaseSession } from "@/lib/supabase-auth";
import { brand, fonts } from "@/lib/theme";

type Row = Record<string, any>;
type Data = { trips: Row[]; passengers: Row[]; luggage: Row[]; flights: Row[]; boarding: Row[]; checklist: Row[]; locations: Row[]; shares: Row[] };
const empty: Data = { trips: [], passengers: [], luggage: [], flights: [], boarding: [], checklist: [], locations: [], shares: [] };

export default function Operasional() {
  const session = useSupabaseSession();
  const [data, setData] = useState<Data>(empty);
  const [selectedTrip, setSelectedTrip] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [locationStatus, setLocationStatus] = useState("Lokasi belum dibagikan");

  const load = useCallback(async () => {
    if (session.status !== "signedIn") return;
    setLoading(true); setError("");
    const [trips, passengers, luggage, flights, boarding, checklist, locations, shares] = await Promise.all([
      supabase.from("trips").select("*").order("departure_date"),
      supabase.from("trip_passengers").select("*").order("full_name"),
      supabase.from("luggage_items").select("*").order("created_at", { ascending: false }),
      supabase.from("flight_segments").select("*").order("departure_at"),
      supabase.from("boarding_records").select("*").order("updated_at", { ascending: false }),
      supabase.from("passenger_checklist_items").select("*").order("category"),
      supabase.from("location_updates").select("*").order("updated_at", { ascending: false }),
      supabase.from("location_shares").select("*").is("revoked_at", null),
    ]);
    const failed = [trips, passengers, luggage, flights, boarding, checklist, locations, shares].find(r => r.error);
    if (failed?.error) setError(failed.error.message);
    else {
      const next = { trips: trips.data ?? [], passengers: passengers.data ?? [], luggage: luggage.data ?? [], flights: flights.data ?? [], boarding: boarding.data ?? [], checklist: checklist.data ?? [], locations: locations.data ?? [], shares: shares.data ?? [] };
      setData(next); setSelectedTrip(current => current ?? next.trips[0]?.id ?? null);
    }
    setLoading(false);
  }, [session.status]);

  useEffect(() => { void load(); }, [load]);

  async function update(table: "luggage_items" | "boarding_records" | "passenger_checklist_items", id: string, values: Row) {
    const { error: updateError } = await supabase.from(table).update({ ...values, updated_at: new Date().toISOString() }).eq("id", id);
    if (updateError) Alert.alert("Tidak tersimpan", updateError.message);
    else await load();
  }

  const ownPassengerForLocation = data.passengers.find(p => p.trip_id === selectedTrip && p.user_id === session.user?.id);
  const sharingOwnLocation = Boolean(ownPassengerForLocation && data.shares.some(s => s.passenger_id === ownPassengerForLocation.id && s.user_id === session.user?.id));

  useEffect(() => {
    if (!ownPassengerForLocation || !sharingOwnLocation || session.status !== "signedIn") return;
    let active = true;
    let subscription: Location.LocationSubscription | null = null;
    setLocationStatus("Mengaktifkan pembaruan lokasi…");
    void (async () => {
      try {
        const permission = await Location.getForegroundPermissionsAsync();
        if (!permission.granted) { setLocationStatus("Izin lokasi belum diberikan"); return; }
        subscription = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 30000, distanceInterval: 25 }, async position => {
          if (!active) return;
          const { error: saveError } = await supabase.from("location_updates").upsert({
            passenger_id: ownPassengerForLocation.id, trip_id: ownPassengerForLocation.trip_id, user_id: session.user.id,
            latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy_m: position.coords.accuracy, updated_at: new Date().toISOString(),
          }, { onConflict: "passenger_id" });
          if (active) setLocationStatus(saveError ? "Gagal mengirim lokasi: " + saveError.message : "Lokasi terakhir diperbarui");
        });
      } catch (caught) { if (active) setLocationStatus(caught instanceof Error ? caught.message : "Lokasi tidak tersedia"); }
    })();
    return () => { active = false; subscription?.remove(); };
  }, [ownPassengerForLocation?.id, sharingOwnLocation, session.status, session.user?.id]);

  async function toggleLocationConsent(passenger: Row) {
    const current = data.shares.find(s => s.passenger_id === passenger.id && s.user_id === session.user?.id);
    if (current) {
      const { error: revokeError } = await supabase.from("location_shares").update({ revoked_at: new Date().toISOString() }).eq("id", current.id);
      if (revokeError) Alert.alert("Gagal", revokeError.message); else await load();
      return;
    }
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) { Alert.alert("Izin lokasi diperlukan", "Aktifkan izin lokasi saat aplikasi digunakan untuk membagikan posisi terakhir kepada petugas perjalanan."); return; }
    const { error: consentError } = await supabase.from("location_shares").insert({ trip_id: passenger.trip_id, passenger_id: passenger.id, user_id: session.user?.id });
    if (consentError) Alert.alert("Gagal memberi persetujuan", consentError.message); else await load();
  }

  const tripIds = new Set(data.trips.map(t => t.id));
  const passengers = data.passengers.filter(p => p.trip_id === selectedTrip);
  const luggage = data.luggage.filter(x => x.trip_id === selectedTrip);
  const boarding = data.boarding.filter(x => x.trip_id === selectedTrip);
  const checklist = data.checklist.filter(x => x.trip_id === selectedTrip);
  const locations = data.locations.filter(x => x.trip_id === selectedTrip);
  const shares = data.shares.filter(x => x.trip_id === selectedTrip);
  const ownPassenger = passengers.find(p => p.user_id === session.user?.id);

  const card = { backgroundColor: "#ffffff", borderRadius: 18, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: "#e6e9e5" } as const;
  const heading = { fontFamily: fonts.display, color: brand.navy, fontSize: 19, marginBottom: 10 } as const;
  const muted = { color: "#68736f", fontSize: 13 } as const;

  if (session.status === "loading") return <View className="flex-1 items-center justify-center bg-background"><ActivityIndicator /></View>;
  if (session.status !== "signedIn") return <View className="flex-1 items-center justify-center bg-background px-6"><Text style={heading}>Operasional perjalanan</Text><Text style={muted}>Masuk menggunakan akun jamaah, tour leader, muthowif, staf, atau admin untuk melihat data sesuai izin akun.</Text></View>;

  return <ScrollView className="flex-1 bg-[#f5f7f4]" contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
    <Text style={{ fontFamily: fonts.display, fontSize: 26, color: brand.navy }}>Operasional Umrah</Text>
    <Text style={[muted, { marginTop: 4, marginBottom: 16 }]}>Manifest, bagasi, boarding, checklist dan lokasi berbasis izin akun.</Text>
    {error ? <Text style={{ color: "#b42318", marginBottom: 12 }}>{error}</Text> : null}
    <View style={card}><Text style={heading}>Pilih perjalanan</Text>{data.trips.filter(t => tripIds.has(t.id)).map(t=><Pressable key={t.id} onPress={()=>setSelectedTrip(t.id)} style={{ padding: 12, borderRadius: 12, marginBottom: 6, backgroundColor: selectedTrip===t.id ? "#d9f1e9" : "#f3f5f2" }}><Text style={{ color: brand.navy, fontWeight: "700" }}>{t.name}</Text><Text style={muted}>{t.departure_date} · {t.status}</Text></Pressable>)}{data.trips.length===0?<Text style={muted}>Belum ada perjalanan yang dapat diakses akun ini.</Text>:null}</View>
    {loading ? <ActivityIndicator /> : null}
    <View style={card}><Text style={heading}>Manifest jamaah · {passengers.length}</Text>{passengers.map(p=><View key={p.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: "#edf0ed" }}><Text style={{ color: brand.navy, fontWeight: "600" }}>{p.full_name}</Text><Text style={muted}>Grup {p.group_code} · {p.phone ?? "Nomor tidak tersedia"} · {p.seat_no ?? "Kursi belum ditetapkan"}</Text></View>)}</View>
    <View style={card}><Text style={heading}>Bagasi · {luggage.length}</Text>{luggage.map(item=><View key={item.id} style={{ paddingVertical: 8 }}><Text style={{ color: brand.navy, fontWeight: "600" }}>{item.tag_code} · {passengers.find(p=>p.id===item.passenger_id)?.full_name ?? "Jamaah"}</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 7 }}>{["pending","checked","loaded","received","lost","damaged"].map(status=><Pressable key={status} onPress={()=>void update("luggage_items",item.id,{ status, scanned_by: session.user?.id, ...(status==="loaded"?{loaded_at:new Date().toISOString()}:{}), ...(status==="received"?{received_at:new Date().toISOString()}:{}) })} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 20, backgroundColor: item.status===status ? "#087f68" : "#edf1ed" }}><Text style={{ color: item.status===status ? "#fff" : brand.navy, fontSize: 11 }}>{status}</Text></Pressable>)}</View></View>)}</View>
    <View style={card}><Text style={heading}>Boarding dan check-in · {boarding.length}</Text>{boarding.map(item=><View key={item.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: "#edf0ed" }}><Text style={{ color: brand.navy, fontWeight: "600" }}>{passengers.find(p=>p.id===item.passenger_id)?.full_name ?? "Jamaah"}</Text><View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>{["pending","checked_in","issue"].map(status=><Pressable key={status} onPress={()=>void update("boarding_records",item.id,{checkin_status:status,checked_in_at:status==="checked_in"?new Date().toISOString():null,updated_by:session.user?.id})} style={{ backgroundColor:item.checkin_status===status?"#087f68":"#edf1ed",padding:8,borderRadius:10 }}><Text style={{ color:item.checkin_status===status?"white":brand.navy,fontSize:11 }}>{status}</Text></Pressable>)}</View><View style={{ flexDirection:"row",gap:8,marginTop:6 }}>{["pending","boarded","no_show"].map(status=><Pressable key={status} onPress={()=>void update("boarding_records",item.id,{boarding_status:status,boarded_at:status==="boarded"?new Date().toISOString():null,updated_by:session.user?.id})} style={{ backgroundColor:item.boarding_status===status?"#087f68":"#edf1ed",padding:8,borderRadius:10 }}><Text style={{ color:item.boarding_status===status?"white":brand.navy,fontSize:11 }}>{status}</Text></Pressable>)}</View></View>)}</View>
    <View style={card}><Text style={heading}>Checklist · {checklist.length}</Text>{checklist.map(item=><Pressable key={item.id} onPress={()=>void update("passenger_checklist_items",item.id,{status:item.status==="done"?"pending":"done",checked_by:session.user?.id,checked_at:item.status==="done"?null:new Date().toISOString()})} style={{ paddingVertical: 10, flexDirection:"row",justifyContent:"space-between",borderBottomWidth:1,borderColor:"#edf0ed" }}><View style={{ flex:1 }}><Text style={{ color:brand.navy,fontWeight:"600" }}>{item.label}</Text><Text style={muted}>{item.category} · {passengers.find(p=>p.id===item.passenger_id)?.full_name ?? "Jamaah"}</Text></View><Text style={{ color:item.status==="done"?"#087f68":"#9a6a15",fontWeight:"700" }}>{item.status==="done"?"Selesai":"Belum"}</Text></Pressable>)}</View>
    <View style={card}><Text style={heading}>Lokasi & privasi</Text><Text style={[muted,{marginBottom:10}]}>Hanya posisi terakhir yang disimpan. Persetujuan dapat dicabut kapan saja. Pembaruan GPS aktif saat layar ini terbuka.</Text>{ownPassenger?<><Pressable onPress={()=>void toggleLocationConsent(ownPassenger)} style={{ backgroundColor:shares.some(s=>s.passenger_id===ownPassenger.id)?"#fce8e6":"#d9f1e9",padding:12,borderRadius:12 }}><Text style={{ color:brand.navy,fontWeight:"700" }}>{shares.some(s=>s.passenger_id===ownPassenger.id)?"Cabut persetujuan lokasi":"Setujui berbagi lokasi"}</Text></Pressable><Text style={[muted,{marginTop:8}]}>{locationStatus}</Text></>:<Text style={muted}>Akun ini tidak terkait langsung dengan baris jamaah pada perjalanan ini.</Text>}{locations.map(loc=><View key={loc.passenger_id} style={{ marginTop:10 }}><Text style={{ color:brand.navy,fontWeight:"600" }}>{passengers.find(p=>p.id===loc.passenger_id)?.full_name??"Jamaah"}</Text><Text style={muted}>{loc.latitude}, {loc.longitude} · {new Date(loc.updated_at).toLocaleString("id-ID")}</Text></View>)}</View>
    <Pressable onPress={()=>void load()} style={{ backgroundColor:brand.navy,padding:14,borderRadius:14,alignItems:"center" }}><Text style={{ color:"#fff",fontWeight:"700" }}>Muat ulang data</Text></Pressable>
  </ScrollView>;
}
