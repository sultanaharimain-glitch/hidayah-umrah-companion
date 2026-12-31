import { describe, expect, it } from "vitest";

import { commissionState, summarizeAgent, toAgentBooking } from "@/lib/api-schemas/karin";

const row = (status: string, pax: number) => ({
  id: "00000000-0000-4000-8000-000000000001",
  package_id: "00000000-0000-4000-8000-000000000002",
  pax,
  contact_name: "Budi",
  contact_phone: "0812",
  note: "",
  status,
  created_at: "2027-01-05T00:00:00Z",
  packages: { name: "Umrah Reguler", departure_date: "2027-02-14" },
});

describe("komisi agen", () => {
  it("komisi dihitung per jamaah dari nominal paket", () => {
    expect(toAgentBooking(row("departed", 3), 750_000).commissionIdr).toBe(2_250_000);
    expect(toAgentBooking(row("confirmed", 2), 1_000_000).commissionIdr).toBe(2_000_000);
  });
  it("komisi baru diperoleh setelah jamaah berangkat", () => {
    expect(commissionState("pending")).toBe("none");
    expect(commissionState("cancelled")).toBe("none");
    expect(commissionState("confirmed")).toBe("pending");
    expect(commissionState("departed")).toBe("earned");
    expect(commissionState("completed")).toBe("earned");
    expect(toAgentBooking(row("pending", 4), 500_000).commissionIdr).toBe(0);
    expect(toAgentBooking(row("confirmed", 1), 500_000).commissionEarned).toBe(false);
  });
  it("ringkasan memisahkan komisi diperoleh dan menunggu, tanpa menghitung yang batal", () => {
    const summary = summarizeAgent(
      [
        { month: "2027-01-01", status: "completed", pax: 2, commission_idr: 1_500_000 },
        { month: "2027-02-01", status: "departed", pax: 1, commission_idr: 750_000 },
        { month: "2027-02-01", status: "confirmed", pax: 3, commission_idr: 3_000_000 },
        { month: "2027-02-01", status: "pending", pax: 4, commission_idr: 2_000_000 },
        { month: "2027-02-01", status: "cancelled", pax: 5, commission_idr: 2_500_000 },
      ],
      "2027-02-01",
    );
    expect(summary).toEqual({
      commissionEarnedIdr: 2_250_000,
      commissionPendingIdr: 3_000_000,
      jamaahTotal: 10,
      jamaahThisMonth: 8,
      jamaahWaiting: 4,
      jamaahConfirmed: 3,
      jamaahDeparted: 3,
      jamaahCancelled: 5,
    });
  });
});
