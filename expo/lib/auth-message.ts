import { LovableAuthError } from "./lovable-auth-phone";

export function authMessage(error: unknown): string {
  if (!(error instanceof LovableAuthError)) return "Terjadi kendala. Silakan coba lagi.";
  switch (error.code) {
    case "web_preview":
      return "Jendela masuk diblokir oleh browser. Izinkan pop-up, lalu coba lagi.";
    case "native_module_missing":
      return "Versi aplikasi ini belum mendukung masuk akun. Pasang versi terbaru, lalu coba lagi.";
    case "not_configured":
      return "Fitur masuk belum tersedia di versi aplikasi ini.";
    case "network":
      return "Tidak dapat terhubung. Periksa koneksi internet Anda, lalu coba lagi.";
    default:
      return "Proses masuk belum selesai. Silakan coba lagi.";
  }
}
