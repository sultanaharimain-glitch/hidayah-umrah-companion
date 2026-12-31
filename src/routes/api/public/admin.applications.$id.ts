import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { Application, APPLICATION_COLUMNS, toApplication } from "@/lib/api-schemas/karin";

const ROLE_LABEL: Record<string, string> = { agent: "Agen / Mitra", tour_leader: "Tour Leader", muthowif: "Muthowif" };

export const Route = createFileRoute("/api/public/admin/applications/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "adminReviewApplication",
        input: z.object({ id: z.uuid(), decision: z.enum(["approved", "rejected"]) }),
        output: Application,
        handler: async ({ input, supabase, userId }) => {
          const admin = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
          if (admin.error) throw admin.error;
          if (!admin.data) throw apiError(403, "Khusus admin");
          const { data, error } = await supabase
            .from("agent_applications")
            .update({ status: input.decision, reviewed_at: new Date().toISOString() })
            .eq("id", input.id)
            .select(APPLICATION_COLUMNS)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Pendaftaran tidak ditemukan");
          const role = z.enum(["agent", "tour_leader", "muthowif"]).parse(data.role_wanted);
          if (input.decision === "approved") {
            const grant = await supabase
              .from("user_roles")
              .upsert({ user_id: data.user_id, role }, { onConflict: "user_id,role", ignoreDuplicates: true });
            if (grant.error) throw grant.error;
          } else {
            const revoke = await supabase.from("user_roles").delete().eq("user_id", data.user_id).eq("role", role);
            if (revoke.error) throw revoke.error;
          }
          const notice = await supabase.from("notifications").insert({
            user_id: data.user_id,
            title: input.decision === "approved" ? "Pendaftaran mitra disetujui" : "Pendaftaran mitra belum disetujui",
            body:
              input.decision === "approved"
                ? `Selamat, Anda kini terdaftar sebagai ${ROLE_LABEL[role] ?? role} Karin Hidayah Tour.`
                : "Tim kami belum dapat menyetujui pendaftaran Anda. Silakan hubungi kami untuk informasi lebih lanjut.",
          });
          if (notice.error) throw notice.error;
          return toApplication(data);
        },
      }),
    ),
  },
});
