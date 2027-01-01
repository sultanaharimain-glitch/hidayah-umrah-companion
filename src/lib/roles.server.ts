import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

/** Peran milik pemanggil, dibaca dari barisnya sendiri di user_roles (row-level security mengizinkannya). */
export async function callerRoles(supabase: SupabaseClient<Database>, userId: string): Promise<Set<string>> {
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (error) throw error;
  return new Set(data.map((row) => row.role));
}

/** Tim perusahaan adalah admin atau staf. */
export function isTeam(roles: ReadonlySet<string>): boolean {
  return roles.has("admin") || roles.has("staff");
}
