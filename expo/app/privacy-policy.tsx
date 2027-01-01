import { ScrollView } from "react-native";

import { Heading } from "@/components/Heading";
import { Text } from "@/components/ui/Text";
import { OFFICE } from "@/lib/format";
import { readable } from "@/lib/layout";

const SECTIONS: { title: string; body: string }[] = [
  {
    title: "Data yang kami simpan",
    body: "Saat Anda membuat akun, kami menyimpan nama dan alamat email Anda. Saat Anda mendaftar paket atau mendaftar sebagai mitra, kami menyimpan nama, nomor WhatsApp, kota, dan catatan yang Anda isi.",
  },
  {
    title: "Penggunaan data",
    body: "Data dipakai untuk memproses pendaftaran umrah, menghubungi Anda terkait perjalanan, memverifikasi pendaftaran mitra, dan mengirim notifikasi di aplikasi. Pengingat keberangkatan dijadwalkan di ponsel Anda sendiri dari pendaftaran yang sudah terkonfirmasi. Kami tidak menjual data Anda.",
  },
  {
    title: "Asisten AI",
    body: "Pertanyaan yang Anda tulis kepada Asisten Jamaah dikirim ke layanan AI untuk disusun jawabannya. Mohon tidak menuliskan nomor paspor, NIK, atau data sensitif lain di percakapan.",
  },
  {
    title: "Kota untuk jadwal sholat",
    body: "Kota yang Anda pilih untuk jadwal sholat dan arah kiblat hanya tersimpan di ponsel Anda.",
  },
  {
    title: "Menghapus akun",
    body: "Anda dapat menghapus akun kapan saja dari halaman Akun, menu Hapus akun. Akun, profil, notifikasi, pendaftaran mitra dan pendaftaran paket yang belum dibayar ikut terhapus. Pendaftaran yang sudah dibayar di kantor tetap kami simpan sebagai catatan transaksi; untuk meminta penghapusannya, hubungi kami.",
  },
  { title: "Kontak", body: `${OFFICE.name}, ${OFFICE.city}. WhatsApp ${OFFICE.phone}.` },
];

export default function PrivacyPolicy() {
  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { padding: 20, gap: 8 }]}>
      {SECTIONS.map((section) => (
        <Text key={section.title} className="mb-item">
          <Heading size={20}>{section.title}</Heading>
          {"\n"}
          {section.body}
        </Text>
      ))}
    </ScrollView>
  );
}
