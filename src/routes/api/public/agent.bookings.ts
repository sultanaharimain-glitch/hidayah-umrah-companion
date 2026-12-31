import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { AgentBooking, BOOKING_COLUMNS, toAgentBooking } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/agent/bookings")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listAgentBookings",
        output: z.object({ bookings: z.array(AgentBooking) }),
        handler: async ({ supabase, userId }) => {
          const agent = await supabase.rpc("has_role", { _user_id: userId, _role: "agent" });
          if (agent.error) throw agent.error;
          if (!agent.data) throw apiError(403, "Khusus agen");
          const [rows, commissions] = await Promise.all([
            supabase
              .from("bookings")
              .select(BOOKING_COLUMNS)
              .eq("agent_id", userId)
              .order("created_at", { ascending: false })
              .order("id")
              .limit(200),
            supabase.from("package_commissions").select("package_id, commission_idr"),
          ]);
          if (rows.error) throw rows.error;
          if (commissions.error) throw commissions.error;
          const perJamaah = new Map(commissions.data.map((c) => [c.package_id, c.commission_idr]));
          return { bookings: rows.data.map((row) => toAgentBooking(row, perJamaah.get(row.package_id) ?? 0)) };
        },
      }),
      apiPost({
        name: "agentCreateBooking",
        input: z.object({
          packageId: z.uuid(),
          pax: z.number().int().min(1).max(50),
          contactName: z.string().trim().min(2).max(100),
          contactPhone: z.string().trim().min(6).max(30),
          note: z.string().trim().max(500).optional(),
        }),
        output: AgentBooking,
        handler: async ({ input, supabase, userId }) => {
          const agent = await supabase.rpc("has_role", { _user_id: userId, _role: "agent" });
          if (agent.error) throw agent.error;
          if (!agent.data) throw apiError(403, "Khusus agen");
          const pkg = await supabase.from("packages").select("id, seats_left").eq("id", input.packageId).eq("is_active", true).maybeSingle();
          if (pkg.error) throw pkg.error;
          if (!pkg.data) throw apiError(404, "Paket tidak ditemukan");
          if (pkg.data.seats_left < input.pax) throw apiError(409, "Sisa kursi tidak cukup");
          const { data, error } = await supabase
            .from("bookings")
            .insert({
              user_id: userId,
              agent_id: userId,
              package_id: input.packageId,
              pax: input.pax,
              contact_name: input.contactName,
              contact_phone: input.contactPhone,
              note: input.note ?? "",
            })
            .select(BOOKING_COLUMNS)
            .single();
          if (error) throw error;
          return toAgentBooking(data, 0);
        },
      }),
    ),
  },
});
