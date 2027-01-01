import { authenticateApiRequest as authenticateSupabaseApiRequest } from "./supabase-auth-api.server";

export interface ApiUser {
  id: string;
  email: string;
  emailVerified: boolean;
}

export type ApiAuthErrorCode = "sign_in_required" | "email_scope_missing" | "email_unavailable";

export interface ApiAuthContext {
  userId: string | null;
  getDataAccessToken(): Promise<string | null>;
  getUser(): Promise<ApiUser | null>;
}

export class ApiAuthError extends Error {
  readonly status: number;
  readonly code: ApiAuthErrorCode;

  constructor(message: string, status = 401, code: ApiAuthErrorCode = "sign_in_required") {
    super(message);
    this.name = "ApiAuthError";
    this.status = status;
    this.code = code;
  }
}

export async function authenticateApiRequest(request: Request, allowAnonymous = false): Promise<ApiAuthContext> {
  const identity = await authenticateSupabaseApiRequest(request, allowAnonymous);
  if (!identity) throw new ApiAuthError("Sign-in required");
  return {
    userId: identity.userId,
    getDataAccessToken: () => identity.getDataAccessToken(),
    getUser: () => identity.getUser(),
  };
}
