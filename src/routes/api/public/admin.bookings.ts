import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { Booking, BOOKING_COLUMNS, toBooking } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/admin/bookings")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "adminListBookings",
        output: z.object({ bookings: z.array(Booking) }),
        handler: async ({ supabase, userId }) => {
          const team = await supabase.rpc("is_team", { _user_id: userId });
          if (team.error) throw team.error;
          if (!team.data) throw apiError(403, "Khusus tim perusahaan");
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
