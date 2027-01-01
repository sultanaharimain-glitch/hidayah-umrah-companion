const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

/** "Rp 29,9 jt" untuk kartu; angka penuh lewat rupiahFull. */
export function rupiahShort(value: number): string {
  const juta = value / 1_000_000;
  const text = Number.isInteger(juta) ? String(juta) : juta.toFixed(1).replace(".", ",");
  return `Rp ${text} jt`;
}

export function rupiahFull(value: number): string {
  return `Rp ${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

/** "2027-02-14" → "14 Februari 2027". */
export function dateLong(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export const BOOKING_STATUS: Record<string, string> = {
  pending: "Menunggu pembayaran di kantor",
  confirmed: "Terkonfirmasi",
  departed: "Sedang berangkat",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export const JAMAAH_STATUS: Record<string, string> = { calon: "Calon Jamaah", jamaah: "Jamaah", alumni: "Alumni" };

export const ROLE_LABEL: Record<string, string> = {
  admin: "Admin",
  staff: "Tim Perusahaan",
  agent: "Agen / Mitra",
  jamaah: "Jamaah",
  tour_leader: "Tour Leader",
  muthowif: "Muthowif",
};

export const OFFICE = { name: "Kantor Pusat Karin Hidayah Tour", city: "Jakarta, Indonesia", whatsapp: "6281234567800", phone: "+62 812-3456-7800" };

/** "0812-3456 7800" → "https://wa.me/6281234567800"; nomor berawalan 0 dianggap nomor Indonesia. */
export function whatsappLink(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits.startsWith("0") ? `62${digits.slice(1)}` : digits}`;
}
