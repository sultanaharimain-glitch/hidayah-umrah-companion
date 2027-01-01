import "react-native-url-polyfill/auto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as Linking from "expo-linking";
import { createClient, type Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

const isConfigured = Boolean(supabaseUrl && publishableKey);

const secureStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const supabase = createClient(supabaseUrl, publishableKey, {
  auth: {
    storage: Platform.OS === "web" ? AsyncStorage : secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === "web",
    flowType: "pkce",
  },
});

export type SupabaseSessionState =
  | { status: "loading"; user: null; error: null }
  | { status: "signedOut"; user: null; error: Error | null }
  | { status: "signedIn"; user: { id: string; email?: string; name?: string }; error: null };

function toSessionState(session: Session | null): SupabaseSessionState {
  if (!session?.user) return { status: "signedOut", user: null, error: null };
  return {
    status: "signedIn",
    user: {
      id: session.user.id,
      email: session.user.email ?? undefined,
      name: typeof session.user.user_metadata?.full_name === "string" ? session.user.user_metadata.full_name : undefined,
    },
    error: null,
  };
}

export function useSupabaseSession(): SupabaseSessionState {
  const [state, setState] = useState<SupabaseSessionState>({ status: "loading", user: null, error: null });

  useEffect(() => {
    let mounted = true;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) setState(toSessionState(session));
    });

    const handleAuthUrl = async (url: string) => {
      if (!url.includes("code=")) return;
      const { error } = await supabase.auth.exchangeCodeForSession(url);
      if (error && mounted) setState({ status: "signedOut", user: null, error });
    };
    const linkListener = Platform.OS === "web" ? null : Linking.addEventListener("url", ({ url }) => {
      void handleAuthUrl(url);
    });
    if (Platform.OS !== "web") {
      void Linking.getInitialURL().then((url) => { if (url) return handleAuthUrl(url); }).catch(() => undefined);
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) setState({ status: "signedOut", user: null, error });
      else setState(toSessionState(data.session));
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
      linkListener?.remove();
    };
  }, []);

  return state;
}

export async function signIn(email: string, password: string): Promise<void> {
  if (!isConfigured) throw new Error("Konfigurasi Supabase belum tersedia pada aplikasi ini.");
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) throw error;
}

export async function signUp(email: string, password: string): Promise<boolean> {
  if (!isConfigured) throw new Error("Konfigurasi Supabase belum tersedia pada aplikasi ini.");
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { emailRedirectTo: Linking.createURL("/") },
  });
  if (error) throw error;
  return data.session === null;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/** Melupakan sesi di ponsel ini saja, dipakai setelah akun dihapus dan server tidak lagi mengenalnya. */
export async function forgetSession(): Promise<void> {
  await supabase.auth.signOut({ scope: "local" });
}

export async function getAccessToken(): Promise<string | null> {
  if (!isConfigured) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session?.access_token ?? null;
}
