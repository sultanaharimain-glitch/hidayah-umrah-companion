/** Pengingat keberangkatan, dijadwalkan di ponsel dari pendaftaran yang sudah terkonfirmasi. */
export interface ReminderBooking {
  id: string;
  packageName: string;
  departureDate: string;
  status: string;
}

export interface DepartureReminder {
  id: string;
  title: string;
  body: string;
  at: Date;
}

const STEPS: { days: number; hour: number; title: string; body: string }[] = [
  { days: 30, hour: 8, title: "30 hari lagi berangkat umrah", body: "Pastikan paspor dan dokumen Anda sudah lengkap." },
  { days: 7, hour: 8, title: "Sepekan lagi berangkat umrah", body: "Siapkan koper, perlengkapan ihram dan obat pribadi." },
  { days: 3, hour: 8, title: "3 hari lagi berangkat umrah", body: "Periksa lagi paspor, visa dan jadwal kumpul dari tim." },
  { days: 1, hour: 8, title: "Besok berangkat umrah", body: "Istirahat yang cukup dan cek kembali barang bawaan." },
  { days: 0, hour: 6, title: "Hari ini berangkat umrah", body: "Semoga perjalanan lancar dan umrahnya mabrur." },
];

/** Hanya pendaftaran terkonfirmasi yang diingatkan; pengingat yang waktunya sudah lewat tidak dibuat. */
export function departureReminders(bookings: ReminderBooking[], now: Date): DepartureReminder[] {
  const out: DepartureReminder[] = [];
  for (const booking of bookings) {
    if (booking.status !== "confirmed") continue;
    const [y, m, d] = booking.departureDate.slice(0, 10).split("-").map(Number);
    if (!y || !m || !d) continue;
    for (const step of STEPS) {
      const at = new Date(y, m - 1, d - step.days, step.hour, 0, 0, 0);
      if (at.getTime() <= now.getTime()) continue;
      out.push({ id: `${booking.id}-h${step.days}`, title: step.title, body: `${booking.packageName}. ${step.body}`, at });
    }
  }
  return out;
}
