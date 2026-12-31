import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Package, PACKAGE_COLUMNS, toPackage } from "@/lib/api-schemas/karin";

export const Route = createFileRoute("/api/public/packages")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPackages",
        public: true,
        output: z.object({ packages: z.array(Package) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("packages")
            .select(PACKAGE_COLUMNS)
            .eq("is_active", true)
            .order("departure_date", { ascending: true })
            .order("id");
          if (error) throw error;
          return { packages: data.map(toPackage) };
        },
      }),
    ),
  },
});
