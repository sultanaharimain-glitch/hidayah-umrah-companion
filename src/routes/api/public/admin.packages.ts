import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { PackageCommission } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/admin/packages")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "adminListPackageCommissions",
        output: z.object({ packages: z.array(PackageCommission) }),
        handler: async ({ supabase, userId }) => {
          const team = await supabase.rpc("is_team", { _user_id: userId });
          if (team.error) throw team.error;
          if (!team.data) throw apiError(403, "Khusus tim perusahaan");
          const [rows, commissions] = await Promise.all([
            supabase.from("packages").select("id, name, tier, departure_date").order("departure_date").order("id"),
            supabase.from("package_commissions").select("package_id, commission_idr"),
          ]);
          if (rows.error) throw rows.error;
          if (commissions.error) throw commissions.error;
          const perJamaah = new Map(commissions.data.map((c) => [c.package_id, c.commission_idr]));
          return {
            packages: rows.data.map((row) => ({
              id: row.id,
              name: row.name,
              tier: row.tier,
              departureDate: row.departure_date,
              commissionIdr: perJamaah.get(row.id) ?? 0,
            })),
          };
        },
      }),
    ),
  },
});
