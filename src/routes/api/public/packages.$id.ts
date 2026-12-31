import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { Package, PACKAGE_COLUMNS, toPackage } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/packages/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getPackage",
        public: true,
        input: z.object({ id: z.string() }),
        output: Package,
        handler: async ({ input, supabase }) => {
          if (!z.uuid().safeParse(input.id).success) throw apiError(404, "Paket tidak ditemukan");
          const { data, error } = await supabase.from("packages").select(PACKAGE_COLUMNS).eq("id", input.id).maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Paket tidak ditemukan");
          return toPackage(data);
        },
      }),
    ),
  },
});
