import { createClient } from "@supabase/supabase-js";

import type { ApiUser } from "./api-auth.server";

const supabaseUrl = process.env["SUPABASE_URL"] ?? "";
const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "";

if (!supabaseUrl || !publishableKey) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY");
}


const authClient = createClient(supabaseUrl, publishableKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

export interface SupabaseApiIdentity {
  userId: string | null;
  getDataAccessToken(): Promise<string | null>;
  getUser(): Promise<ApiUser | null>;
}

export async function authenticateApiRequest(
  request: Request,
  allowAnonymous = false,
): Promise<SupabaseApiIdentity | null> {
  const authorization = request.headers.get("Authorization");
  if (!authorization) {
    return allowAnonymous
      ? { userId: null, getDataAccessToken: async () => null, getUser: async () => null }
      : null;
  }

  const match = /^Bearer\s+(\S+)$/i.exec(authorization);
  if (!match) return null;

  const accessToken = match[1] ?? "";
  if (!accessToken) return null;
  const { data, error } = await authClient.auth.getUser(accessToken);
  if (error || !data.user) return null;

  const user = data.user;
  return {
    userId: user.id,
    getDataAccessToken: async () => accessToken,
    getUser: async () => ({
      id: user.id,
      email: user.email ?? "",
      emailVerified: user.email_confirmed_at != null,
    }),
  };
}

export type DeleteAccountResult = "deleted" | "not_set_up";

/** Menghapus akun pemilik token lewat fungsi database delete_my_account, yang hanya menghapus pemanggilnya sendiri. */
export async function deleteOwnAccount(accessToken: string): Promise<DeleteAccountResult> {
  const client = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { error } = await client.rpc("delete_my_account");
  if (!error) return "deleted";
  // PGRST202: fungsi belum ada di database, migrasi 0006 belum dijalankan.
  if (error.code === "PGRST202") return "not_set_up";
  throw new Error(`delete_my_account failed [${error.code}]: ${error.message}`);
}
