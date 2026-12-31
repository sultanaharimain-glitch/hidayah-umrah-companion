import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Booking, BOOKING_COLUMNS, toBooking } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/bookings")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyBookings",
        output: z.object({ bookings: z.array(Booking) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("bookings")
            .select(BOOKING_COLUMNS)
            .eq("user_id", userId)
            .is("agent_id", null)
            .order("created_at", { ascending: false })
            .order("id");
          if (error) throw error;
          return { bookings: data.map(toBooking) };
        },
      }),
      apiPost({
        name: "createBooking",
        input: z.object({
          packageId: z.uuid(),
          pax: z.number().int().min(1).max(50),
          contactName: z.string().trim().min(2).max(100),
          contactPhone: z.string().trim().min(6).max(30),
          note: z.string().trim().max(500).optional(),
        }),
        output: Booking,
        handler: async ({ input, supabase, userId }) => {
          const pkg = await supabase.from("packages").select("id, seats_left").eq("id", input.packageId).eq("is_active", true).maybeSingle();
          if (pkg.error) throw pkg.error;
          if (!pkg.data) throw apiError(404, "Paket tidak ditemukan");
          if (pkg.data.seats_left < input.pax) throw apiError(409, "Sisa kursi tidak cukup");
          const { data, error } = await supabase
            .from("bookings")
            .insert({
              user_id: userId,
              package_id: input.packageId,
              pax: input.pax,
              contact_name: input.contactName,
              contact_phone: input.contactPhone,
              note: input.note ?? "",
            })
            .select(BOOKING_COLUMNS)
            .single();
          if (error) throw error;
          return toBooking(data);
        },
      }),
    ),
  },
});
