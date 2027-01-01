import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { jamaahStatus } from "@/lib/api-schemas/karin";
import { deleteOwnAccount } from "@/lib/supabase-auth-api.server";

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: z.object({
          status: z.string(),
          roles: z.array(z.string()),
          applicationStatus: z.string().nullable(),
          applicationRole: z.string().nullable(),
          unreadNotifications: z.number(),
        }),
        handler: async ({ supabase, userId }) => {
          const [roles, bookings, application, unread] = await Promise.all([
            supabase.from("user_roles").select("role").eq("user_id", userId),
            // Pendaftaran yang dibuat agen untuk jamaahnya tidak mengubah status jamaah si agen.
            supabase.from("bookings").select("status").eq("user_id", userId).is("agent_id", null),
            supabase.from("agent_applications").select("status, role_wanted").eq("user_id", userId).maybeSingle(),
            supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null),
          ]);
          if (roles.error) throw roles.error;
          if (bookings.error) throw bookings.error;
          if (application.error) throw application.error;
          if (unread.error) throw unread.error;
          return {
            status: jamaahStatus(bookings.data.map((b) => b.status)),
            roles: roles.data.map((r) => r.role),
            applicationStatus: application.data?.status ?? null,
            applicationRole: application.data?.role_wanted ?? null,
            unreadNotifications: unread.count ?? 0,
          };
        },
      }),
      apiDelete({
        name: "deleteMyAccount",
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ request }) => {
          const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get("Authorization") ?? "")?.[1];
          if (!token) throw apiError(401, "Sign-in required");
          const result = await deleteOwnAccount(token);
          if (result === "not_set_up") throw apiError(503, "Penghapusan akun belum aktif");
          return { deleted: true };
        },
      }),
    ),
  },
});
