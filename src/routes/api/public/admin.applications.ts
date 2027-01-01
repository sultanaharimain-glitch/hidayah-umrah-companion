import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { callerRoles } from "@/lib/roles.server";
import { Application, APPLICATION_COLUMNS, toApplication } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/admin/applications")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "adminListApplications",
        output: z.object({ applications: z.array(Application) }),
        handler: async ({ supabase, userId }) => {
          if (!(await callerRoles(supabase, userId)).has("admin")) throw apiError(403, "Khusus admin");
          const { data, error } = await supabase
            .from("agent_applications")
            .select(APPLICATION_COLUMNS)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(200);
          if (error) throw error;
          return { applications: data.map(toApplication) };
        },
      }),
    ),
  },
});
