import { z } from "zod/v4";

export const iso = (value: string) => new Date(value).toISOString();
const Timestamp = z.iso.datetime({ offset: true });

export const Package = z.object({
  id: z.uuid(),
  name: z.string(),
  tier: z.string(),
  summary: z.string(),
  priceIdr: z.number(),
  durationDays: z.number(),
  departureDate: z.string(),
  airline: z.string(),
  hotelMakkah: z.string(),
  hotelMadinah: z.string(),
  seatsLeft: z.number(),
  highlights: z.array(z.string()),
});

export const PACKAGE_COLUMNS =
  "id, name, tier, summary, price_idr, duration_days, departure_date, airline, hotel_makkah, hotel_madinah, seats_left, highlights";

export interface PackageRow {
  id: string;
  name: string;
  tier: string;
  summary: string;
  price_idr: number;
  duration_days: number;
  departure_date: string;
  airline: string;
  hotel_makkah: string;
  hotel_madinah: string;
  seats_left: number;
  highlights: string[];
}

export const toPackage = (row: PackageRow) => ({
  id: row.id,
  name: row.name,
  tier: row.tier,
  summary: row.summary,
  priceIdr: row.price_idr,
  durationDays: row.duration_days,
  departureDate: row.departure_date,
  airline: row.airline,
  hotelMakkah: row.hotel_makkah,
  hotelMadinah: row.hotel_madinah,
  seatsLeft: row.seats_left,
  highlights: row.highlights,
});

export const Booking = z.object({
  id: z.uuid(),
  packageId: z.uuid(),
  packageName: z.string(),
  departureDate: z.string(),
  pax: z.number(),
  contactName: z.string(),
  contactPhone: z.string(),
  note: z.string(),
  status: z.string(),
  createdAt: Timestamp,
});

export const BOOKING_COLUMNS =
  "id, package_id, pax, contact_name, contact_phone, note, status, created_at, packages(name, departure_date)";

export interface BookingRow {
  id: string;
  package_id: string;
  pax: number;
  contact_name: string;
  contact_phone: string;
  note: string;
  status: string;
  created_at: string;
  packages: { name: string; departure_date: string } | null;
}

export const toBooking = (row: BookingRow) => ({
  id: row.id,
  packageId: row.package_id,
  packageName: row.packages?.name ?? "Paket",
  departureDate: row.packages?.departure_date ?? "",
  pax: row.pax,
  contactName: row.contact_name,
  contactPhone: row.contact_phone,
  note: row.note,
  status: row.status,
  createdAt: iso(row.created_at),
});

export const Application = z.object({
  id: z.uuid(),
  fullName: z.string(),
  phone: z.string(),
  city: z.string(),
  roleWanted: z.string(),
  experience: z.string(),
  status: z.string(),
  createdAt: Timestamp,
});

export const APPLICATION_COLUMNS = "id, user_id, full_name, phone, city, role_wanted, experience, status, created_at";

export interface ApplicationRow {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  city: string;
  role_wanted: string;
  experience: string;
  status: string;
  created_at: string;
}

export const toApplication = (row: ApplicationRow) => ({
  id: row.id,
  fullName: row.full_name,
  phone: row.phone,
  city: row.city,
  roleWanted: row.role_wanted,
  experience: row.experience,
  status: row.status,
  createdAt: iso(row.created_at),
});

export const Notice = z.object({
  id: z.uuid(),
  title: z.string(),
  body: z.string(),
  read: z.boolean(),
  createdAt: Timestamp,
});

// Status jamaah diturunkan dari pendaftaran: selesai = alumni, terkonfirmasi/berangkat = jamaah, selain itu calon.
export function jamaahStatus(statuses: string[]): "calon" | "jamaah" | "alumni" {
  if (statuses.some((s) => s === "confirmed" || s === "departed")) return "jamaah";
  if (statuses.includes("completed")) return "alumni";
  return "calon";
}

export const BOOKING_STATUS_LABEL: Record<string, string> = {
  pending: "menunggu konfirmasi",
  confirmed: "terkonfirmasi",
  departed: "berangkat",
  completed: "selesai",
  cancelled: "dibatalkan",
};

// Komisi agen: nominal per jamaah diisi admin di tiap paket. Terkonfirmasi = menunggu keberangkatan, berangkat/selesai = diperoleh.
export function commissionState(status: string): "none" | "pending" | "earned" {
  if (status === "departed" || status === "completed") return "earned";
  if (status === "confirmed") return "pending";
  return "none";
}

export const AgentBooking = Booking.extend({ commissionIdr: z.number(), commissionEarned: z.boolean() });

export const toAgentBooking = (row: BookingRow, commissionPerJamaahIdr: number) => {
  const state = commissionState(row.status);
  return { ...toBooking(row), commissionIdr: state === "none" ? 0 : row.pax * commissionPerJamaahIdr, commissionEarned: state === "earned" };
};

export const AgentPackage = Package.extend({ commissionIdr: z.number() });

export const PackageCommission = z.object({
  id: z.uuid(),
  name: z.string(),
  tier: z.string(),
  departureDate: z.string(),
  commissionIdr: z.number(),
});

export const AgentDashboard = z.object({
  commissionEarnedIdr: z.number(),
  commissionPendingIdr: z.number(),
  jamaahTotal: z.number(),
  jamaahThisMonth: z.number(),
  jamaahWaiting: z.number(),
  jamaahConfirmed: z.number(),
  jamaahDeparted: z.number(),
  jamaahCancelled: z.number(),
});

export interface AgentSummaryRow {
  month: string;
  status: string;
  pax: number;
  commission_idr: number;
}

/** Menjumlahkan ringkasan per bulan dan status; `currentMonth` berbentuk "2027-01-01". Pendaftaran batal tidak dihitung sebagai jamaah. */
export function summarizeAgent(rows: AgentSummaryRow[], currentMonth: string) {
  const out = {
    commissionEarnedIdr: 0,
    commissionPendingIdr: 0,
    jamaahTotal: 0,
    jamaahThisMonth: 0,
    jamaahWaiting: 0,
    jamaahConfirmed: 0,
    jamaahDeparted: 0,
    jamaahCancelled: 0,
  };
  for (const row of rows) {
    const pax = row.pax;
    if (row.status === "cancelled") {
      out.jamaahCancelled += pax;
      continue;
    }
    out.jamaahTotal += pax;
    if (row.month.slice(0, 7) === currentMonth.slice(0, 7)) out.jamaahThisMonth += pax;
    const state = commissionState(row.status);
    if (state === "earned") {
      out.jamaahDeparted += pax;
      out.commissionEarnedIdr += row.commission_idr;
    } else if (state === "pending") {
      out.jamaahConfirmed += pax;
      out.commissionPendingIdr += row.commission_idr;
    } else out.jamaahWaiting += pax;
  }
  return out;
}

/** Penerima kabar dari tim: akun dengan pendaftaran terkonfirmasi atau sedang berangkat di paket itu, tiap akun sekali. */
export function announcementRecipients(rows: { user_id: string; status: string }[]): string[] {
  return [...new Set(rows.filter((r) => r.status === "confirmed" || r.status === "departed").map((r) => r.user_id))];
}
