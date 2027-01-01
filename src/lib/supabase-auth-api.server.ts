import { createClient } from "@supabase/supabase-js";

import type { ApiUser } from "./api-auth.server";

const supabaseUrl = process.env["SUPABASE_URL"] ?? "https://zpvhdlgtooofsgrhelcv.supabase.co";
const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "sb_publishable_dxRegocx7aB8U6GECdVG2w_Xjw2cUtC";

if (!supabaseUrl || !publishableKey) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY.");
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
