import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { iso, Notice } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/notifications")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNotifications",
        output: z.object({ notifications: z.array(Notice) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("notifications")
            .select("id, title, body, read_at, created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(50);
          if (error) throw error;
          return {
            notifications: data.map((n) => ({
              id: n.id,
              title: n.title,
              body: n.body,
              read: n.read_at !== null,
              createdAt: iso(n.created_at),
            })),
          };
        },
      }),
      apiPost({
        name: "markNotificationsRead",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ supabase, userId }) => {
          const { error } = await supabase
            .from("notifications")
            .update({ read_at: new Date().toISOString() })
            .eq("user_id", userId)
            .is("read_at", null);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
