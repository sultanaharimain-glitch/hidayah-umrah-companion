import { CalculationMethod, Coordinates, PrayerTimes } from "adhan";

export interface City {
  id: string;
  name: string;
  lat: number;
  lng: number;
  /** Selisih jam dari UTC. */
  offset: number;
  zone: string;
  method: "kemenag" | "ummalqura";
}

export const CITIES: City[] = [
  { id: "jakarta", name: "Jakarta", lat: -6.2088, lng: 106.8456, offset: 7, zone: "WIB", method: "kemenag" },
  { id: "gresik", name: "Gresik", lat: -7.1568, lng: 112.6555, offset: 7, zone: "WIB", method: "kemenag" },
  { id: "surabaya", name: "Surabaya", lat: -7.2575, lng: 112.7521, offset: 7, zone: "WIB", method: "kemenag" },
  { id: "bandung", name: "Bandung", lat: -6.9175, lng: 107.6191, offset: 7, zone: "WIB", method: "kemenag" },
  { id: "semarang", name: "Semarang", lat: -6.9667, lng: 110.4167, offset: 7, zone: "WIB", method: "kemenag" },
  { id: "yogyakarta", name: "Yogyakarta", lat: -7.7956, lng: 110.3695, offset: 7, zone: "WIB", method: "kemenag" },
  { id: "medan", name: "Medan", lat: 3.5952, lng: 98.6722, offset: 7, zone: "WIB", method: "kemenag" },
  { id: "palembang", name: "Palembang", lat: -2.9761, lng: 104.7754, offset: 7, zone: "WIB", method: "kemenag" },
  { id: "balikpapan", name: "Balikpapan", lat: -1.2379, lng: 116.8529, offset: 8, zone: "WITA", method: "kemenag" },
  { id: "makassar", name: "Makassar", lat: -5.1477, lng: 119.4327, offset: 8, zone: "WITA", method: "kemenag" },
  { id: "makkah", name: "Makkah", lat: 21.4225, lng: 39.8262, offset: 3, zone: "waktu Saudi", method: "ummalqura" },
  { id: "madinah", name: "Madinah", lat: 24.4672, lng: 39.6111, offset: 3, zone: "waktu Saudi", method: "ummalqura" },
];

export const KAABA = { lat: 21.4225, lng: 39.8262 };

export interface PrayerSlot {
  key: "subuh" | "dzuhur" | "ashar" | "maghrib" | "isya";
  label: string;
  at: Date;
}

function params(city: City) {
  if (city.method === "ummalqura") return CalculationMethod.UmmAlQura();
  // Kementerian Agama RI: Subuh 20°, Isya 18°.
  const p = CalculationMethod.Other();
  p.fajrAngle = 20;
  p.ishaAngle = 18;
  return p;
}

/** Jadwal lima waktu untuk tanggal kalender di kota itu (bukan tanggal perangkat). */
export function prayerTimes(city: City, year: number, month: number, day: number): PrayerSlot[] {
  // Pustaka membaca tahun, bulan dan tanggal lokal dari Date ini, jadi tanggal kalendernya tepat di zona perangkat mana pun.
  const times = new PrayerTimes(new Coordinates(city.lat, city.lng), new Date(year, month - 1, day), params(city));
  return [
    { key: "subuh", label: "Subuh", at: times.fajr },
    { key: "dzuhur", label: "Dzuhur", at: times.dhuhr },
    { key: "ashar", label: "Ashar", at: times.asr },
    { key: "maghrib", label: "Maghrib", at: times.maghrib },
    { key: "isya", label: "Isya", at: times.isha },
  ];
}

/** Tanggal kalender di kota itu pada saat `now`. */
export function cityDate(city: City, now: Date): { year: number; month: number; day: number } {
  const local = new Date(now.getTime() + city.offset * 3_600_000);
  return { year: local.getUTCFullYear(), month: local.getUTCMonth() + 1, day: local.getUTCDate() };
}

/** Jadwal hari ini di kota itu dan waktu sholat berikutnya (Subuh esok bila Isya sudah lewat). */
export function todayAndNext(city: City, now: Date): { today: PrayerSlot[]; next: PrayerSlot } {
  const d = cityDate(city, now);
  const today = prayerTimes(city, d.year, d.month, d.day);
  const upcoming = today.find((slot) => slot.at.getTime() > now.getTime());
  if (upcoming) return { today, next: upcoming };
  const t = cityDate(city, new Date(now.getTime() + 86_400_000));
  return { today, next: prayerTimes(city, t.year, t.month, t.day)[0]! };
}

/** "04.32" pada jam kota itu. */
export function clock(city: City, at: Date): string {
  const local = new Date(at.getTime() + city.offset * 3_600_000);
  return `${String(local.getUTCHours()).padStart(2, "0")}.${String(local.getUTCMinutes()).padStart(2, "0")}`;
}

/** Arah kiblat dalam derajat dari utara, searah jarum jam. */
export function qiblaBearing(lat: number, lng: number): number {
  const rad = Math.PI / 180;
  const dLng = (KAABA.lng - lng) * rad;
  const y = Math.sin(dLng);
  const x = Math.cos(lat * rad) * Math.tan(KAABA.lat * rad) - Math.sin(lat * rad) * Math.cos(dLng);
  return (Math.atan2(y, x) / rad + 360) % 360;
}
