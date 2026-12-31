import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { Booking, BOOKING_COLUMNS, BOOKING_STATUS_LABEL, toBooking } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/admin/bookings/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "adminUpdateBooking",
        input: z.object({ id: z.uuid(), status: z.enum(["pending", "confirmed", "departed", "completed", "cancelled"]) }),
        output: Booking,
        handler: async ({ input, supabase, userId }) => {
          const team = await supabase.rpc("is_team", { _user_id: userId });
          if (team.error) throw team.error;
          if (!team.data) throw apiError(403, "Khusus tim perusahaan");
          const { data, error } = await supabase
            .from("bookings")
            .update({ status: input.status, updated_at: new Date().toISOString() })
            .eq("id", input.id)
            .select(`user_id, ${BOOKING_COLUMNS}`)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Pendaftaran tidak ditemukan");
          const notice = await supabase.from("notifications").insert({
            user_id: data.user_id,
            title: `Pendaftaran ${BOOKING_STATUS_LABEL[input.status] ?? input.status}`,
            body: `${data.packages?.name ?? "Paket umrah"} untuk ${data.pax} jamaah kini berstatus ${BOOKING_STATUS_LABEL[input.status] ?? input.status}.`,
          });
          if (notice.error) throw notice.error;
          return toBooking(data);
        },
      }),
    ),
  },
});
