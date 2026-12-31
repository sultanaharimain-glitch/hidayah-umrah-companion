import { router, useRootNavigationState } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";

import { NotificationPrimer } from "@/components/os/NotificationPrimer";
import { listMyBookings, type ListMyBookingsOutput } from "@/lib/api.gen";
import { useLovableSession } from "@/lib/lovable-auth-phone";
import { notices } from "@/lib/notices";
import { departureReminders } from "@/lib/reminders";

type Booking = ListMyBookingsOutput["bookings"][number];

/**
 * Dipasang sekali di layout utama: menjaga pengingat keberangkatan di ponsel tetap sama dengan pendaftaran
 * terkonfirmasi milik pengguna, dan meminta izin notifikasi saat pendaftaran pertama terkonfirmasi.
 */
export function DepartureReminders() {
  const session = useLovableSession();
  const signedIn = session.status === "signedIn";
  const ready = useRootNavigationState()?.key != null;
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoaded, setBookingsLoaded] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (!signedIn) {
      setBookings([]);
      setBookingsLoaded(true);
      return;
    }
    setBookingsLoaded(false);
    let live = true;
    const load = () => {
      setNow(new Date());
      listMyBookings()
        .then((result) => {
          if (live) {
            setBookings(result.bookings);
            setBookingsLoaded(true);
          }
        })
        // Tanpa koneksi, pengingat yang sudah terjadwal di ponsel tetap berjalan.
        .catch(() => undefined);
    };
    load();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") load();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [signedIn]);

  const plan = useMemo(
    () =>
      now
        ? departureReminders(bookings, now).map((r) => ({
            id: r.id,
            kind: "keberangkatan" as const,
            title: r.title,
            body: r.body,
            at: r.at,
          }))
        : [],
    [bookings, now],
  );
  // Jangan batalkan jadwal lama ketika data booking masih dimuat atau API sedang gagal.
  notices.useSchedule(bookingsLoaded ? plan : null);
  notices.useAction("keberangkatan", () => setOpened(true));

  useEffect(() => {
    if (!ready || !opened) return;
    setOpened(false);
    router.navigate("/akun");
  }, [ready, opened]);

  return (
    <NotificationPrimer
      when={plan.length > 0}
      symbol="bell.badge"
      title="Pengingat keberangkatan"
      body="Kami akan mengingatkan Anda 30, 7, 3 dan 1 hari sebelum berangkat umrah, juga di hari keberangkatan."
    />
  );
}
