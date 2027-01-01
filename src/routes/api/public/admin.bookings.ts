import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { callerRoles, isTeam } from "@/lib/roles.server";
import { Booking, BOOKING_COLUMNS, toBooking } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/admin/bookings")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "adminListBookings",
        output: z.object({ bookings: z.array(Booking) }),
        handler: async ({ supabase, userId }) => {
          if (!isTeam(await callerRoles(supabase, userId))) throw apiError(403, "Khusus tim perusahaan");
          const { data, error } = await supabase
            .from("bookings")
            .select(BOOKING_COLUMNS)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(200);
          if (error) throw error;
          return { bookings: data.map(toBooking) };
        },
      }),
    ),
  },
});
