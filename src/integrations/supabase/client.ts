import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export const supabase = createClient<Database>(
  import.meta.env["VITE_SUPABASE_URL"] ?? "https://zpvhdlgtooofsgrhelcv.supabase.co",
  import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? "sb_publishable_dxRegocx7aB8U6GECdVG2w_Xjw2cUtC",
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" } },
);
