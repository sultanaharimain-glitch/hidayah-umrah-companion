import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type Trip = { id: string; name: string; departure_date: string; return_date?: string | null; status?: string };
type Passenger = { id: string; trip_id: string; full_name: string; phone?: string | null; group_code?: string; passenger_no?: string | null };
type Luggage = { id: string; trip_id: string; passenger_id: string; tag_code: string; description?: string | null; status: string };
type Flight = { id: string; trip_id: string; direction: string; flight_number?: string | null };
type Boarding = { id: string; passenger_id: string; flight_segment_id?: string; seat_no?: string | null; checkin_status: string; boarding_status: string };
type Checklist = { id: string; passenger_id: string; label: string; category: string; status: string };
type LocationUpdate = { passenger_id: string; latitude: number; longitude: number; updated_at: string };
type LocationShare = { id: string; user_id: string; revoked_at?: string | null };
type Snapshot = {
  trips: Trip[]; passengers: Passenger[]; luggage: Luggage[]; flights: Flight[];
  boarding: Boarding[]; checklist: Checklist[]; locations: LocationUpdate[]; shares: LocationShare[];
};
const empty: Snapshot = { trips: [], passengers: [], luggage: [], flights: [], boarding: [], checklist: [], locations: [], shares: [] };

export const Route = createFileRoute("/operasional")({ component: OperationsPage });

function OperationsPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot>(empty);
  const [tripName, setTripName] = useState("");
  const [passengerName, setPassengerName] = useState("");
  const [passengerPhone, setPassengerPhone] = useState("");
  const [passengerGroup, setPassengerGroup] = useState("A");
  const [tagCode, setTagCode] = useState("");
  const [tagPassenger, setTagPassenger] = useState("");
  const [flightOrigin, setFlightOrigin] = useState("");
  const [flightDestination, setFlightDestination] = useState("");
  const [flightNumber, setFlightNumber] = useState("");
  const [flightDeparture, setFlightDeparture] = useState("");
  const [departure, setDeparture] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState("ringkasan");

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, value) => setSession(value));
    return () => data.subscription.unsubscribe();
  }, []);

  const request = useCallback(async (method: "GET" | "POST", body?: unknown) => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw new Error("Silakan masuk terlebih dahulu.");
    const response = await fetch("/api/public/ops", {
      method, headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json", "API-Version": "1" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const json = await response.json();
    if (!response.ok) throw new Error(json.error ?? "Permintaan gagal.");
    return json;
  }, []);

  const refresh = useCallback(async () => {
    try { setBusy(true); setSnapshot(await request("GET")); setMessage(""); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Gagal memuat data."); }
    finally { setBusy(false); }
  }, [request]);

  useEffect(() => { if (session) void refresh(); }, [session, refresh]);

  async function act(body: unknown) {
    try { setBusy(true); await request("POST", body); await refresh(); setMessage("Perubahan tersimpan."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Gagal menyimpan."); }
    finally { setBusy(false); }
  }

  async function signIn(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false); if (error) setMessage(error.message);
  }

  if (!session) return <main className="min-h-screen bg-slate-950 px-4 py-16 text-white"><section className="mx-auto max-w-md rounded-3xl border border-white/10 bg-white/5 p-8"><p className="text-sm font-semibold uppercase tracking-[.2em] text-emerald-300">Karin Hidayah Tour</p><h1 className="mt-3 text-3xl font-bold">Admin Operasional</h1><p className="mt-2 text-sm text-slate-300">Masuk dengan akun admin atau staf staging yang memiliki akses operasional.</p><form onSubmit={signIn} className="mt-8 space-y-4"><input className="w-full rounded-xl border border-white/15 bg-slate-900 px-4 py-3" type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} required/><input className="w-full rounded-xl border border-white/15 bg-slate-900 px-4 py-3" type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} required/><button disabled={busy} className="w-full rounded-xl bg-emerald-500 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">{busy?"Memproses…":"Masuk"}</button></form>{message&&<p className="mt-4 text-sm text-rose-300">{message}</p>}</section></main>;

  const nav = ["ringkasan","jamaah","bagasi","boarding","checklist","lokasi"];
  const activeTrip = snapshot.trips[0];
  return <main className="min-h-screen bg-slate-950 text-slate-100"><header className="border-b border-white/10 bg-slate-900/80"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5"><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">Karin Hidayah Tour · Staging</p><h1 className="mt-1 text-2xl font-bold">Pusat Operasional Umrah</h1></div><button onClick={()=>void supabase.auth.signOut()} className="rounded-xl border border-white/15 px-4 py-2 text-sm">Keluar</button></div></header>
  <div className="mx-auto max-w-7xl px-5 py-7"><div className="flex flex-wrap gap-2">{nav.map(n=><button key={n} onClick={()=>setTab(n)} className={`rounded-full px-4 py-2 text-sm capitalize ${tab===n?"bg-emerald-400 font-semibold text-slate-950":"bg-white/5 text-slate-300"}`}>{n}</button>)}<button onClick={()=>void refresh()} className="ml-auto rounded-full border border-white/15 px-4 py-2 text-sm">{busy?"Memuat…":"Muat ulang"}</button></div>
  {message&&<p className="mt-4 rounded-xl bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">{message}</p>}
  {tab==="ringkasan"&&<><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[["Perjalanan",snapshot.trips.length],["Jamaah",snapshot.passengers.length],["Bagasi",snapshot.luggage.length],["Boarding",snapshot.boarding.length]].map(([label,value])=><article key={label} className="rounded-2xl border border-white/10 bg-white/5 p-5"><p className="text-sm text-slate-400">{label}</p><p className="mt-2 text-3xl font-bold">{value}</p></article>)}</div><section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5"><h2 className="text-lg font-semibold">Buat perjalanan</h2><form className="mt-4 grid gap-3 sm:grid-cols-[1fr_180px_auto]" onSubmit={e=>{e.preventDefault();void act({action:"create_trip",name:tripName,departure_date:departure});setTripName("");}}><input className="rounded-xl border border-white/10 bg-slate-900 px-3 py-3" placeholder="Nama rombongan" value={tripName} onChange={e=>setTripName(e.target.value)} required/><input className="rounded-xl border border-white/10 bg-slate-900 px-3 py-3" type="date" value={departure} onChange={e=>setDeparture(e.target.value)} required/><button className="rounded-xl bg-emerald-400 px-5 py-3 font-semibold text-slate-950">Buat</button></form></section></>}
  {tab==="jamaah"&&<><section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5"><h2 className="text-lg font-semibold">Tambah jamaah ke {activeTrip?.name??"perjalanan"}</h2>{activeTrip&&<form className="mt-4 grid gap-3 sm:grid-cols-4" onSubmit={e=>{e.preventDefault();void act({action:"create_passenger",trip_id:activeTrip.id,full_name:passengerName,phone:passengerPhone,group_code:passengerGroup});setPassengerName("");setPassengerPhone("");}}><input className="rounded-xl bg-slate-900 px-3 py-3" placeholder="Nama lengkap" value={passengerName} onChange={e=>setPassengerName(e.target.value)} required/><input className="rounded-xl bg-slate-900 px-3 py-3" placeholder="Nomor telepon" value={passengerPhone} onChange={e=>setPassengerPhone(e.target.value)}/><input className="rounded-xl bg-slate-900 px-3 py-3" placeholder="Grup" value={passengerGroup} onChange={e=>setPassengerGroup(e.target.value)}/><button className="rounded-xl bg-emerald-400 px-4 py-3 font-semibold text-slate-950">Tambah jamaah</button></form>}</section><section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5"><h2 className="text-lg font-semibold">Manifest jamaah</h2><div className="mt-4 divide-y divide-white/10">{snapshot.passengers.map(p=><div key={p.id} className="flex justify-between py-3"><span>{p.full_name}<small className="block text-slate-400">Grup {p.group_code} · {p.phone??"—"}</small></span><span className="text-sm text-slate-400">{p.passenger_no??"—"}</span></div>)}</div></section></>}
  {tab==="bagasi"&&<section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5"><h2 className="text-lg font-semibold">Pelacakan bagasi</h2>{activeTrip&&<form className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={e=>{e.preventDefault();void act({action:"create_luggage",trip_id:activeTrip.id,passenger_id:tagPassenger,tag_code:tagCode});setTagCode("");}}><select className="rounded-xl bg-slate-900 px-3 py-3" value={tagPassenger} onChange={e=>setTagPassenger(e.target.value)} required><option value="">Pilih jamaah</option>{snapshot.passengers.filter(p=>p.trip_id===activeTrip.id).map(p=><option key={p.id} value={p.id}>{p.full_name}</option>)}</select><input className="rounded-xl bg-slate-900 px-3 py-3" placeholder="Kode tag koper" value={tagCode} onChange={e=>setTagCode(e.target.value)} required/><button className="rounded-xl bg-emerald-400 px-4 py-3 font-semibold text-slate-950">Daftarkan bagasi</button></form>}<div className="mt-4 space-y-3">{snapshot.luggage.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-900 p-4"><div><b>{item.tag_code}</b><p className="text-sm text-slate-400">{snapshot.passengers.find(p=>p.id===item.passenger_id)?.full_name??"Jamaah"} · {item.description}</p></div><select className="rounded-lg bg-slate-800 px-3 py-2" value={item.status} onChange={e=>void act({action:"luggage_status",id:item.id,status:e.target.value})}>{["pending","checked","loaded","received","lost","damaged"].map(v=><option key={v}>{v}</option>)}</select></div>)}</div></section>}
  {tab==="boarding"&&<section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5"><h2 className="text-lg font-semibold">Boarding dan check-in</h2>{activeTrip&&<form className="mt-4 grid gap-3 sm:grid-cols-4" onSubmit={e=>{e.preventDefault();void act({action:"create_flight",trip_id:activeTrip.id,direction:"outbound",flight_number:flightNumber,origin:flightOrigin,destination:flightDestination,departure_at:new Date(flightDeparture).toISOString()});setFlightNumber("");}}><input className="rounded-xl bg-slate-900 px-3 py-3" placeholder="Nomor penerbangan" value={flightNumber} onChange={e=>setFlightNumber(e.target.value)}/><input className="rounded-xl bg-slate-900 px-3 py-3" placeholder="Asal" value={flightOrigin} onChange={e=>setFlightOrigin(e.target.value)} required/><input className="rounded-xl bg-slate-900 px-3 py-3" placeholder="Tujuan" value={flightDestination} onChange={e=>setFlightDestination(e.target.value)} required/><input className="rounded-xl bg-slate-900 px-3 py-3" type="datetime-local" value={flightDeparture} onChange={e=>setFlightDeparture(e.target.value)} required/><button className="rounded-xl bg-emerald-400 px-4 py-3 font-semibold text-slate-950 sm:col-span-4">Tambah penerbangan & buat daftar boarding</button></form>}<div className="mt-4 space-y-3">{snapshot.boarding.map(item=><div key={item.id} className="grid gap-3 rounded-xl bg-slate-900 p-4 md:grid-cols-[1fr_160px_160px]"><span>{snapshot.passengers.find(p=>p.id===item.passenger_id)?.full_name??"Jamaah"}<small className="block text-slate-400">Kursi {item.seat_no??"—"}</small></span><select className="rounded-lg bg-slate-800 px-3 py-2" value={item.checkin_status} onChange={e=>void act({action:"boarding_status",id:item.id,checkin_status:e.target.value})}>{["pending","checked_in","issue"].map(v=><option key={v}>{v}</option>)}</select><select className="rounded-lg bg-slate-800 px-3 py-2" value={item.boarding_status} onChange={e=>void act({action:"boarding_status",id:item.id,boarding_status:e.target.value})}>{["pending","boarded","no_show"].map(v=><option key={v}>{v}</option>)}</select></div>)}</div></section>}
  {tab==="checklist"&&<section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5"><h2 className="text-lg font-semibold">Checklist jamaah</h2><div className="mt-4 space-y-3">{snapshot.checklist.map(item=><div key={item.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-900 p-4"><span>{item.label}<small className="block text-slate-400">{item.category}</small></span><select className="rounded-lg bg-slate-800 px-3 py-2" value={item.status} onChange={e=>void act({action:"checklist_status",id:item.id,status:e.target.value})}>{["pending","done","waived"].map(v=><option key={v}>{v}</option>)}</select></div>)}</div></section>}
  {tab==="lokasi"&&<section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5"><h2 className="text-lg font-semibold">Lokasi dengan persetujuan aktif</h2><p className="mt-1 text-sm text-slate-400">Hanya posisi terakhir yang tersimpan. Tidak ada riwayat pergerakan.</p><div className="mt-4 space-y-3">{snapshot.locations.map(loc=><div key={loc.passenger_id} className="rounded-xl bg-slate-900 p-4"><b>{snapshot.passengers.find(p=>p.id===loc.passenger_id)?.full_name??"Jamaah"}</b><p className="text-sm text-slate-300">{loc.latitude}, {loc.longitude} · {new Date(loc.updated_at).toLocaleString("id-ID")}</p><a className="text-sm text-emerald-300 underline" target="_blank" rel="noreferrer" href={`https://maps.google.com/?q=${loc.latitude},${loc.longitude}`}>Buka peta</a></div>)}</div></section>}
  <p className="mt-8 text-xs text-slate-500">Trip aktif pertama: {activeTrip?.name??"Belum ada perjalanan"}. Data tunduk pada izin akun dan kebijakan akses Supabase.</p></div></main>;
}
