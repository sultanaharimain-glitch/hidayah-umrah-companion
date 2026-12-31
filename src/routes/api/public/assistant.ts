import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

const INSTRUCTIONS = `Anda adalah asisten jamaah Karin Hidayah Tour, penyelenggara Umrah & Haji Plus sejak 2014.
Jawab dalam bahasa Indonesia yang santun, ringkas dan jelas. Bantu soal persiapan umrah, manasik, doa, perlengkapan,
kesehatan perjalanan dan pilihan paket. Untuk harga, jadwal dan ketersediaan, gunakan hanya daftar paket di bawah;
bila tidak ada, sarankan konsultasi dengan tim Karin Hidayah Tour. Untuk hukum fikih yang diperselisihkan, sebutkan
bahwa ada perbedaan pendapat ulama dan sarankan bertanya kepada pembimbing ibadah. Tulis jawaban sebagai teks biasa
tanpa format markdown (tanpa tanda bintang, pagar atau tabel); gunakan paragraf pendek dan penomoran sederhana.`;

export const Route = createFileRoute("/api/public/assistant")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "askAssistant",
        input: z.object({
          messages: z
            .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(4000) }))
            .min(1)
            .max(40),
        }),
        output: z.object({ reply: z.string() }),
        handler: async ({ input, supabase }) => {
          const { data: packages } = await supabase
            .from("packages")
            .select("name, tier, price_idr, duration_days, departure_date, airline, hotel_makkah, hotel_madinah, seats_left")
            .eq("is_active", true);
          const catalogue = (packages ?? [])
            .map(
              (p) =>
                `- ${p.name} (${p.tier}): Rp ${Number(p.price_idr).toLocaleString("id-ID")}, ${p.duration_days} hari, berangkat ${p.departure_date}, ${p.airline}, Makkah: ${p.hotel_makkah}, Madinah: ${p.hotel_madinah}, sisa ${p.seats_left} kursi`,
            )
            .join("\n");
          try {
            const stream = await streamResponse({
              model: "openai/gpt-6-astra",
              instructions: `${INSTRUCTIONS}\n\nDaftar paket saat ini:\n${catalogue || "(belum ada paket)"}`,
              input: input.messages.map((m) => ({ role: m.role, content: m.content })),
            });
            let reply = "";
            let completed = false;
            for await (const event of stream) {
              if (event.type === "response.output_text.delta") reply += event.delta;
              if (event.type === "response.completed") completed = true;
            }
            if (!completed || !reply.trim()) throw apiError(502, "Asisten tidak dapat menjawab saat ini");
            return { reply };
          } catch (error) {
            if (error instanceof GatewayError) {
              console.error("assistant gateway error", error.code, error.httpStatus, error.ids);
              if (error.httpStatus === 402) throw apiError(402, "Kuota asisten AI habis");
              if (error.httpStatus === 429) throw apiError(429, "Asisten sedang sibuk, coba sebentar lagi");
              throw apiError(502, "Asisten tidak dapat menjawab saat ini");
            }
            throw error;
          }
        },
      }),
    ),
  },
});
