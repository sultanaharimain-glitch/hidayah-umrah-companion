import { defineNotifications } from "@/lib/os/notifications";

/** Semua jenis notifikasi ponsel aplikasi ini; cukup didefinisikan sekali. */
export const notices = defineNotifications({
  keberangkatan: { label: "Pengingat keberangkatan" },
});
