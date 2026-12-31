import { createFileRoute } from "@tanstack/react-router";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { AgentDashboard, summarizeAgent } from "@/lib/api-schemas/karin";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export const Route = createFileRoute("/api/public/agent/dashboard")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAgentDashboard",
        output: AgentDashboard,
        handler: async ({ supabase, userId }) => {
          const agent = await supabase.rpc("has_role", { _user_id: userId, _role: "agent" });
          if (agent.error) throw agent.error;
          if (!agent.data) throw apiError(403, "Khusus agen");
          const { data, error } = await supabase.rpc("agent_booking_summary");
          if (error) throw error;
          const currentMonth = `${new Date(Date.now() + WIB_OFFSET_MS).toISOString().slice(0, 7)}-01`;
          return summarizeAgent(data, currentMonth);
        },
      }),
    ),
  },
});
