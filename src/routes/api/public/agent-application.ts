import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { Application, APPLICATION_COLUMNS, toApplication } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/agent-application")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "submitAgentApplication",
        input: z.object({
          fullName: z.string().trim().min(2).max(100),
          phone: z.string().trim().min(6).max(30),
          city: z.string().trim().min(2).max(80),
          roleWanted: z.enum(["agent", "tour_leader", "muthowif"]),
          experience: z.string().trim().max(1000).optional(),
        }),
        output: Application,
        handler: async ({ input, supabase, userId }) => {
          const existing = await supabase.from("agent_applications").select("id").eq("user_id", userId).maybeSingle();
          if (existing.error) throw existing.error;
          if (existing.data) throw apiError(409, "Anda sudah mengirim pendaftaran");
          const { data, error } = await supabase
            .from("agent_applications")
            .insert({
              user_id: userId,
              full_name: input.fullName,
              phone: input.phone,
              city: input.city,
              role_wanted: input.roleWanted,
              experience: input.experience ?? "",
            })
            .select(APPLICATION_COLUMNS)
            .single();
          if (error) throw error;
          return toApplication(data);
        },
      }),
    ),
  },
});
