import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { PackageCommission } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/admin/packages/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "adminSetPackageCommission",
        input: z.object({ id: z.uuid(), commissionIdr: z.number().int().min(0).max(1_000_000_000) }),
        output: PackageCommission,
        handler: async ({ input, supabase, userId }) => {
          const team = await supabase.rpc("is_team", { _user_id: userId });
          if (team.error) throw team.error;
          if (!team.data) throw apiError(403, "Khusus tim perusahaan");
          const pkg = await supabase.from("packages").select("id, name, tier, departure_date").eq("id", input.id).maybeSingle();
          if (pkg.error) throw pkg.error;
          if (!pkg.data) throw apiError(404, "Paket tidak ditemukan");
          const saved = await supabase
            .from("package_commissions")
            .upsert({ package_id: input.id, commission_idr: input.commissionIdr, updated_at: new Date().toISOString() }, { onConflict: "package_id" });
          if (saved.error) throw saved.error;
          return { id: pkg.data.id, name: pkg.data.name, tier: pkg.data.tier, departureDate: pkg.data.departure_date, commissionIdr: input.commissionIdr };
        },
      }),
    ),
  },
});
