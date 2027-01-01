import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export const supabase = createClient<Database>(
  "https://zpvhdlgtooofsgrhelcv.supabase.co",
  "sb_publishable_dxRegocx7aB8U6GECdVG2w_Xjw2cUtC",
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" } },
);
