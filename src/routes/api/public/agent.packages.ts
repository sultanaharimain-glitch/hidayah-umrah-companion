import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { AgentPackage, PACKAGE_COLUMNS, toPackage } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/agent/packages")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listAgentPackages",
        output: z.object({ packages: z.array(AgentPackage) }),
        handler: async ({ supabase, userId }) => {
          const agent = await supabase.rpc("has_role", { _user_id: userId, _role: "agent" });
          if (agent.error) throw agent.error;
          if (!agent.data) throw apiError(403, "Khusus agen");
          const [rows, commissions] = await Promise.all([
            supabase.from("packages").select(PACKAGE_COLUMNS).eq("is_active", true).order("departure_date").order("id"),
            supabase.from("package_commissions").select("package_id, commission_idr"),
          ]);
          if (rows.error) throw rows.error;
          if (commissions.error) throw commissions.error;
          const perJamaah = new Map(commissions.data.map((c) => [c.package_id, c.commission_idr]));
          return { packages: rows.data.map((row) => ({ ...toPackage(row), commissionIdr: perJamaah.get(row.id) ?? 0 })) };
        },
      }),
    ),
  },
});
