import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { announcementRecipients } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/admin/announcements")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "adminSendAnnouncement",
        input: z.object({
          packageId: z.uuid(),
          title: z.string().trim().min(3).max(80),
          body: z.string().trim().min(1).max(500),
        }),
        output: z.object({ recipients: z.number() }),
        handler: async ({ input, supabase, userId }) => {
          const team = await supabase.rpc("is_team", { _user_id: userId });
          if (team.error) throw team.error;
          if (!team.data) throw apiError(403, "Khusus tim perusahaan");
          const bookings = await supabase
            .from("bookings")
            .select("user_id, status")
            .eq("package_id", input.packageId)
            .in("status", ["confirmed", "departed"]);
          if (bookings.error) throw bookings.error;
          const recipients = announcementRecipients(bookings.data);
          if (recipients.length === 0) return { recipients: 0 };
          const notice = await supabase
            .from("notifications")
            .insert(recipients.map((user_id) => ({ user_id, title: input.title, body: input.body })));
          if (notice.error) throw notice.error;
          return { recipients: recipients.length };
        },
      }),
    ),
  },
});
