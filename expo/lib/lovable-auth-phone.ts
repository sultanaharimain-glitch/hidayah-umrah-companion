// lovable-skill: lovable-auth-expo@15. A newer skill release replaces this file; extend behavior in app code.
//
// Sign-in for the phone app with Lovable Auth managed accounts: authorization code with PKCE in the system
// browser, or in a popup in Quick view, native Sign in with Apple on iOS, and native Sign in with Google on
// Android. The access token stays in memory.
import type * as AuthSessionModule from "expo-auth-session";

import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Linking from "expo-linking";
import { type ComponentType, useEffect, useState, useSyncExternalStore } from "react";
import { Platform, type StyleProp, type ViewStyle } from "react-native";

// Lovable sets these for the sandbox and every build. Never copy their values into committed files.
const CLIENT_ID = process.env.EXPO_PUBLIC_LOVABLE_AUTH_CLIENT_ID ?? "";
const ISSUER = (process.env.EXPO_PUBLIC_LOVABLE_AUTH_ISSUER ?? "").replace(/\/+$/, "");
const BACKEND_AUDIENCE = process.env.EXPO_PUBLIC_LOVABLE_AUTH_BACKEND_AUDIENCE ?? "";

const SCOPES = ["openid", "offline", "email", "profile"];

const REFRESH_TOKEN_KEY = "lovable_auth.refresh_token";
const USER_KEY = "lovable_auth.user";
// A token this close to its expiry is refreshed before use.
const EXPIRY_MARGIN_MS = 60_000;
const CALLBACK_HOST = "oauth-callback";
const CALLBACK_PATH = "/lovable-auth-callback";
const POPUP_NAME = "lovable_auth";
const POPUP_SIZE = { width: 480, height: 720 };
const POPUP_CHECK_INTERVAL_MS = 500;
const POPUP_MESSAGE_TYPE = "lovable-auth:popup-callback";
// The popup's own copy of its sign-in, for when the preview is gone by the time the popup returns.
const POPUP_SIGN_IN_KEY = "lovable_auth.popup_sign_in";
// The sign-ins an Android app has open in the browser, for when signIn() no longer waits for their return link.
const BROWSER_SIGN_INS_KEY = "lovable_auth.browser_sign_ins";
// Outlasts the hosted sign-in page, which gives up earlier.
const BROWSER_SIGN_IN_LIFETIME_MS = 30 * 60_000;
// React Native sets no time limit on a request.
const NETWORK_TIMEOUT_MS = 10_000;
// Refetched before opening the hosted page once older than this, so a changed sign-in domain reaches an open app.
const DISCOVERY_MAX_AGE_MS = 10 * 60_000;
// Shorter limit when a cached copy is ready as fallback, so a stalled network does not hold up sign-in for 10s.
const DISCOVERY_REFRESH_TIMEOUT_MS = 2_000;
// The sign-in service's discovery document lists this provider when it offers native Sign in with Apple.
const APPLE_PROVIDER = "apple";
// It lists this one when it offers native Sign in with Google on Android.
const GOOGLE_PROVIDER = "google";
// Sign-in goes on without an attestation when App Attest or the Android Keystore takes longer.
const ATTESTATION_TIMEOUT_MS = 10_000;

const isWeb = Platform.OS === "web";
const isAndroid = Platform.OS === "android";

// Only Quick view has a window; the phone's type check has no DOM types.
type Storage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};
type Window = { closed: boolean; close(): void; location: { href: string }; sessionStorage: Storage };
type MessageEvent = { source: unknown; origin: string; data: unknown };
declare const window: {
  location: { origin: string; pathname: string; search: string };
  name: string;
  opener: { postMessage(message: unknown, targetOrigin: string): void; lovableAuthState?: string } | null;
  // The state of the sign-in this page waits for; its popup reads it through `opener`.
  lovableAuthState?: string;
  sessionStorage: Storage;
  screenX: number;
  screenY: number;
  outerWidth: number;
  outerHeight: number;
  open(url: string, target: string, features: string): Window | null;
  addEventListener(type: "message", listener: (event: MessageEvent) => void): void;
  removeEventListener(type: "message", listener: (event: MessageEvent) => void): void;
};
// React Native's types do not declare it, though userFromIdToken calls it on a phone.
declare const atob: (data: string) => string;

export type LovableAuthErrorCode =
  | "not_configured"
  | "web_preview"
  | "native_module_missing"
  | "sign_in_failed"
  | "network";

export class LovableAuthError extends Error {
  readonly code: LovableAuthErrorCode;

  constructor(code: LovableAuthErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "LovableAuthError";
    this.code = code;
  }
}

function toLovableAuthError(cause: unknown, message: string): LovableAuthError {
  return cause instanceof LovableAuthError ? cause : new LovableAuthError("sign_in_failed", message, { cause });
}

/** The parts of `@expo/app-integrity` this module uses: App Attest on iOS. */
type AppIntegrity = {
  isSupported: boolean;
  generateKeyAsync(): Promise<string>;
  attestKeyAsync(keyId: string, challenge: string): Promise<string>;
};

/** The parts of `expo-apple-authentication` this module and the app's Apple button use. */
export type AppleAuthentication = {
  isAvailableAsync(): Promise<boolean>;
  signInAsync(options: { requestedScopes: number[]; nonce: string }): Promise<{
    identityToken: string | null;
    fullName: { givenName: string | null; familyName: string | null } | null;
  }>;
  AppleAuthenticationScope: { FULL_NAME: number; EMAIL: number };
  AppleAuthenticationButton: ComponentType<{
    buttonType: number;
    buttonStyle: number;
    cornerRadius?: number;
    onPress: () => void;
    style?: StyleProp<ViewStyle>;
  }>;
  AppleAuthenticationButtonType: { SIGN_IN: number; CONTINUE: number; SIGN_UP: number };
  AppleAuthenticationButtonStyle: { WHITE: number; WHITE_OUTLINE: number; BLACK: number };
};

/** The skill's `modules/lovable-google-sign-in` native module: Google's account sheet through Credential Manager. */
type GoogleSignInModule = {
  // Resolves with the Google ID token issued for serverClientId, or null when the person closes the sheet.
  signInAsync(serverClientId: string, nonce: string): Promise<string | null>;
  // Resolves with the base64 certificate chain, leaf first, of a new key attested with SHA-256 of challenge.
  // Absent from builds made before release 8.
  attestKeyAsync?(challenge: string): Promise<string[]>;
};

export type LovableAuthUser = { id: string; email?: string; name?: string; picture?: string };

export type LovableSession =
  | { status: "loading"; user: null; error: null }
  | { status: "signedOut"; user: null; error: LovableAuthError | null }
  | { status: "signedIn"; user: LovableAuthUser; error: null };

/** Whether this build carries the sign-in client. False in a build made before sign-in was set up. */
export function isLovableAuthConfigured(): boolean {
  return CLIENT_ID !== "" && ISSUER !== "" && BACKEND_AUDIENCE !== "";
}

/**
 * The redirect registered for the app's sign-in client: the app's scheme, then `://oauth-callback`.
 *
 * In Quick view it is the preview's own `/lovable-auth-callback`, which the sign-in service accepts on the
 * project's dev-server hosts.
 */
export function redirectUri(): string {
  if (isWeb) return `${window.location.origin}${CALLBACK_PATH}`;
  const scheme = Constants.expoConfig?.scheme;
  const first = Array.isArray(scheme) ? scheme[0] : scheme;
  if (!first) throw new LovableAuthError("not_configured", "The app config sets no scheme for the sign-in redirect.");
  return `${first}://${CALLBACK_HOST}`;
}

let handedBack = false;

// A preview that reloaded, or that the browser dropped in the background, no longer waits for its popup.
function openerWaitsFor(state: string): boolean {
  try {
    return window.opener?.lovableAuthState === state;
  } catch {
    return false;
  }
}

/**
 * Hands the sign-in result to the Quick view that opened this popup, which then closes the popup.
 *
 * Returns false where there is nothing to hand back: on a phone, on a page no sign-in popup opened, or when the
 * preview no longer waits for this sign-in. The popup then signs in by itself and shows the app.
 */
export function completeSignInPopup(): boolean {
  if (handedBack) return true;
  if (!isWeb || typeof window === "undefined" || window.location.pathname !== CALLBACK_PATH) return false;
  const params = new URLSearchParams(window.location.search);
  const state = params.get("state");
  if (!state || !window.opener || !openerWaitsFor(state)) return false;
  // The preview redeems the code. A second redeem, after a reload of this page, would end the session.
  takePopupCopy();
  window.opener.postMessage({ type: POPUP_MESSAGE_TYPE, response: Object.fromEntries(params) }, window.location.origin);
  handedBack = true;
  return true;
}

type Authorized = { code: string; codeVerifier: string };

/* oxlint-disable no-restricted-properties -- Only Quick view opens a popup. */
function leaveSignInWithPopup(popup: Window, state: string, codeVerifier: string): void {
  try {
    popup.sessionStorage.setItem(POPUP_SIGN_IN_KEY, JSON.stringify({ state, codeVerifier }));
  } catch {
    // Storage is blocked: the popup can only hand its result back.
  }
}

function takePopupCopy(): { state?: string; codeVerifier?: string } {
  try {
    const saved = window.sessionStorage.getItem(POPUP_SIGN_IN_KEY);
    window.sessionStorage.removeItem(POPUP_SIGN_IN_KEY);
    return JSON.parse(saved ?? "{}") as { state?: string; codeVerifier?: string };
  } catch {
    return {};
  }
}
/* oxlint-enable no-restricted-properties */

// The sign-in this popup finishes itself, or null. Reads the address, so it runs before the callback route leaves it.
function takeSignInFromPopup(): { params: Record<string, string>; codeVerifier: string } | null {
  if (!isWeb || typeof window === "undefined" || window.location.pathname !== CALLBACK_PATH) return null;
  // This tab now shows the app. Under the popup's name, its next sign-in would open on top of itself.
  if (window.name === POPUP_NAME) window.name = "";
  const { state, codeVerifier } = takePopupCopy();
  const params: Record<string, string> = Object.fromEntries(new URLSearchParams(window.location.search));
  return codeVerifier && state === params.state ? { params, codeVerifier } : null;
}

// On import, before a sign-in gate in a layout can keep the callback route from rendering.
let popupSignIn = completeSignInPopup() ? null : takeSignInFromPopup();

let session: LovableSession = { status: "loading", user: null, error: null };
const listeners = new Set<() => void>();
let accessToken: { value: string; expiresAt: number } | null = null;
// Above zero while a sign-in or a sign-out replaces the stored session.
let replacing = 0;
// Numbers sign-ins and sign-outs in the order they start. redeem() drops a reply that is older than `settledChange`.
let sessionChanges = 0;
let settledChange = 0;
let restoring: Promise<void> | null = null;
let refreshing: Promise<string | null> | null = null;
// Above zero while a signIn() waits for its result.
let signingIn = 0;
// The Android sign-ins whose return link arrived, by state and code.
const finishing = new Map<string, Promise<LovableAuthUser | null>>();
let changingBrowserSignIns: Promise<unknown> = Promise.resolve();
let restored = false;
// Why a return link that arrived before restore() was done could not finish.
let returnLinkError: LovableAuthError | null = null;
let discoveryFetchId = 0;
let cachedDiscovery: { endpoints: AuthSessionModule.DiscoveryDocument; fetchedAt: number; fetchId: number } | null =
  null;
let fetchingDiscovery: Promise<AuthSessionModule.DiscoveryDocument> | null = null;

function setSession(next: LovableSession): void {
  session = next;
  listeners.forEach((listener) => listener());
}

type SessionStore = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
};

/* oxlint-disable no-restricted-properties -- loadSessionStore() returns this store only in Quick view. */
// The preview tab's session storage: it ends with the tab, and Quick view's reloads keep the user signed in.
const webSessionStore: SessionStore = {
  get: async (key) => window.sessionStorage.getItem(key),
  set: async (key, value) => window.sessionStorage.setItem(key, value),
  remove: async (key) => window.sessionStorage.removeItem(key),
};
/* oxlint-enable no-restricted-properties */

// The native modules are loaded where they are used: a build made before they were added lacks their native
// code, and a top-level import would stop that build at launch.
async function loadAuthSession(): Promise<typeof AuthSessionModule> {
  try {
    return await import("expo-auth-session");
  } catch (cause) {
    throw new LovableAuthError("native_module_missing", "Sign-in needs a new build of the app.", { cause });
  }
}

// Null without the package, which the app has only while its Apple sign-in is on, or without its native code.
async function loadAppleAuthentication(): Promise<AppleAuthentication | null> {
  try {
    // @ts-ignore: absent from apps without Apple sign-in; Metro bundles an import inside try as optional.
    return (await import("expo-apple-authentication")) as unknown as AppleAuthentication;
  } catch {
    return null;
  }
}

// Null off Android, or in a build without the skill's Google module, which an app gets with its native rebuild.
async function loadGoogleSignIn(): Promise<GoogleSignInModule | null> {
  if (Platform.OS !== "android") return null;
  try {
    const { requireOptionalNativeModule } = await import("expo");
    return requireOptionalNativeModule<GoogleSignInModule>("LovableGoogleSignIn");
  } catch {
    return null;
  }
}

// Null without the package, which comes with Apple sign-in, or without its native code.
async function loadAppIntegrity(): Promise<AppIntegrity | null> {
  try {
    // @ts-ignore: absent from apps without Apple sign-in; Metro bundles an import inside try as optional.
    return (await import("@expo/app-integrity")) as unknown as AppIntegrity;
  } catch {
    return null;
  }
}

async function loadSessionStore(): Promise<SessionStore> {
  if (isWeb) return webSessionStore;
  try {
    const SecureStore = await import("expo-secure-store");
    return {
      get: (key) => SecureStore.getItemAsync(key),
      set: (key, value) => SecureStore.setItemAsync(key, value),
      remove: (key) => SecureStore.deleteItemAsync(key),
    };
  } catch (cause) {
    throw new LovableAuthError("native_module_missing", "Sign-in needs a new build of the app.", { cause });
  }
}

function assertCanSignIn(popup: Window | null): void {
  if (!isLovableAuthConfigured()) {
    throw new LovableAuthError("not_configured", "Sign-in is not set up in this build of the app.");
  }
  if (isWeb && !popup) {
    throw new LovableAuthError("web_preview", "Allow pop-ups for this preview to sign in.");
  }
}

async function loadDiscovery(
  AuthSession: typeof AuthSessionModule,
  options?: { refreshIfStale?: boolean },
): Promise<AuthSessionModule.DiscoveryDocument> {
  const cached = cachedDiscovery;
  const age = cached ? Date.now() - cached.fetchedAt : 0;
  if (cached && (!options?.refreshIfStale || (age >= 0 && age < DISCOVERY_MAX_AGE_MS))) {
    return cached.endpoints;
  }
  try {
    if (!fetchingDiscovery) {
      const fetchId = (discoveryFetchId += 1);
      const fetchAndCache = AuthSession.fetchDiscoveryAsync(ISSUER).then((endpoints) => {
        if (!endpoints.authorizationEndpoint || !endpoints.tokenEndpoint) {
          throw new LovableAuthError("network", "Could not reach the sign-in service.");
        }
        if (!cachedDiscovery || fetchId >= cachedDiscovery.fetchId) {
          cachedDiscovery = { endpoints, fetchedAt: Date.now(), fetchId };
        }
        return endpoints;
      });
      const request = withTimeLimit(fetchAndCache, cached ? DISCOVERY_REFRESH_TIMEOUT_MS : NETWORK_TIMEOUT_MS).finally(
        () => {
          if (fetchingDiscovery === request) fetchingDiscovery = null;
        },
      );
      fetchingDiscovery = request;
    }
    return await fetchingDiscovery;
  } catch (cause) {
    if (cachedDiscovery) return cachedDiscovery.endpoints;
    throw cause instanceof LovableAuthError
      ? cause
      : new LovableAuthError("network", "Could not reach the sign-in service.", { cause });
  }
}

// The request itself goes on, so a token reply that is only late still signs the user in.
function withTimeLimit<T>(request: Promise<T>, timeoutMs = NETWORK_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new LovableAuthError("network", "Could not reach the sign-in service.")),
      timeoutMs,
    );
  });
  return Promise.race([request, timeout]).finally(() => clearTimeout(timer));
}

// A popup opens only inside the tap that asks for it, so it opens before the first await.
function openSignInPopup(): Window | null {
  const { width, height } = POPUP_SIZE;
  const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2);
  const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2);
  try {
    return window.open("about:blank", POPUP_NAME, `popup=yes,width=${width},height=${height},left=${left},top=${top}`);
  } catch {
    return null;
  }
}

// The popup's callback page posts the authorization response back with completeSignInPopup().
// Resolves with null when the person closes the popup.
function waitForPopupResponse(popup: Window, state: string): Promise<Record<string, string> | null> {
  return new Promise((resolve) => {
    const finish = (response: Record<string, string> | null) => {
      clearInterval(timer);
      window.removeEventListener("message", receive);
      if (window.lovableAuthState === state) delete window.lovableAuthState;
      resolve(response);
    };
    const receive = (event: MessageEvent) => {
      if (event.source !== popup || event.origin !== window.location.origin) return;
      const data = event.data as { type?: unknown; response?: Record<string, string> } | null;
      if (data?.type !== POPUP_MESSAGE_TYPE || data.response?.state !== state) return;
      finish(data.response);
    };
    const timer = setInterval(() => {
      if (popup.closed) finish(null);
    }, POPUP_CHECK_INTERVAL_MS);
    window.addEventListener("message", receive);
    window.lovableAuthState = state;
  });
}

// The hosted page to open: `login` for sign-in, `create` for sign-up. Both ask for credentials.
type HostedPrompt = "login" | "create";

function hostedSignInRequest(
  AuthSession: typeof AuthSessionModule,
  prompt: HostedPrompt,
): AuthSessionModule.AuthRequest {
  return new AuthSession.AuthRequest({
    clientId: CLIENT_ID,
    redirectUri: redirectUri(),
    scopes: SCOPES,
    // The library's own prompt option has no `create`.
    extraParams: { resource: BACKEND_AUDIENCE, prompt },
  });
}

type BrowserSignIn = { state: string; codeVerifier: string; startedAt: number; sentCodes: string[] };

// A list that cannot be read counts as empty, so that the next sign-in replaces it.
async function loadBrowserSignIns(store: SessionStore): Promise<BrowserSignIn[]> {
  try {
    const saved = JSON.parse((await store.get(BROWSER_SIGN_INS_KEY)) ?? "[]") as BrowserSignIn[];
    return saved.filter(({ startedAt }) => Date.now() - startedAt < BROWSER_SIGN_IN_LIFETIME_MS);
  } catch {
    return [];
  }
}

// One change at a time, so that overlapping sign-ins keep each other's entry. Resolves with the list before it.
function changeBrowserSignIns(
  store: SessionStore,
  change: (saved: BrowserSignIn[]) => BrowserSignIn[],
): Promise<BrowserSignIn[]> {
  const changed = changingBrowserSignIns.then(async () => {
    const saved = await loadBrowserSignIns(store);
    await store.set(BROWSER_SIGN_INS_KEY, JSON.stringify(change(saved)));
    return saved;
  });
  changingBrowserSignIns = changed.catch(() => undefined);
  return changed;
}

// Never rejects, so that a storage failure does not stop a sign-out.
async function forgetBrowserSignIns(store: SessionStore): Promise<void> {
  if (!isAndroid) return;
  changingBrowserSignIns = changingBrowserSignIns.then(() => store.remove(BROWSER_SIGN_INS_KEY)).catch(() => undefined);
  await changingBrowserSignIns;
}

/**
 * Signs in on the hosted page on Android.
 *
 * Resolves with null as soon as the app is back in front without a return link, even though the page stays open in
 * the browser. finishBrowserSignIn() signs the user in when that page returns later.
 */
async function signInWithAndroidBrowser(
  AuthSession: typeof AuthSessionModule,
  endpoints: AuthSessionModule.DiscoveryDocument,
  store: SessionStore,
  prompt: HostedPrompt,
): Promise<LovableAuthUser | null> {
  const request = hostedSignInRequest(AuthSession, prompt);
  // Generates the verifier, which promptAsync() then keeps.
  await request.getAuthRequestConfigAsync();
  const { state, codeVerifier = "" } = request;
  await changeBrowserSignIns(store, (saved) => [
    ...saved,
    { state, codeVerifier, startedAt: Date.now(), sentCodes: [] },
  ]);
  const settledBefore = settledChange;
  const result = await request.promptAsync(endpoints);
  if (result.type === "cancel" || result.type === "dismiss" || result.type === "locked") return null;
  // Finished by the state that came back, also for an "error" result: a second signIn() brings back the first one's
  // page, and the library calls its state a mismatch.
  const user = "params" in result ? await finishBrowserSignIn(result.params) : null;
  // Not an error when the person signed out or in again in the meantime.
  if (!user && settledChange === settledBefore) {
    throw new LovableAuthError("sign_in_failed", "Sign-in did not complete.");
  }
  return user;
}

// signIn() and the return link both bring the same result, and a second use of its code would end the session.
function finishBrowserSignIn(params: Record<string, string>): Promise<LovableAuthUser | null> {
  const result = `${params.state} ${params.code}`;
  const started = finishing.get(result);
  if (started) return started;
  const user = redeemBrowserSignIn(params);
  finishing.set(result, user);
  // The same link may try again. A code that was already sent is refused by its sentCodes entry.
  user.catch(() => finishing.delete(result));
  return user;
}

// Resolves with null for a state that no recent sign-in of this app used, or a code that was sent before.
async function redeemBrowserSignIn(params: Record<string, string>): Promise<LovableAuthUser | null> {
  const store = await loadSessionStore();
  const isOpen = ({ state, sentCodes }: BrowserSignIn) => state === params.state && !sentCodes.includes(params.code);
  const signIn = (await loadBrowserSignIns(store)).find(isOpen);
  if (!signIn) return null;
  const authorized = authorizedFrom(params, signIn.codeVerifier);
  // Without a waiting signIn(), nothing else tells the person that the app is still signing in.
  if (signingIn === 0 && session.status === "signedOut") setSession({ status: "loading", user: null, error: null });
  const AuthSession = await loadAuthSession();
  const endpoints = await loadDiscovery(AuthSession);
  // Marked before it is sent, so no restart sends it twice. The sign-in stays open for the page's next code.
  const saved = await changeBrowserSignIns(store, (all) =>
    all.map((entry) => (isOpen(entry) ? { ...entry, sentCodes: [...entry.sentCodes, authorized.code] } : entry)),
  );
  // Signed out, or expired, in the meantime.
  if (!saved.some(isOpen)) {
    endReturn(null);
    return null;
  }
  const user = await withTimeLimit(redeem(AuthSession, endpoints, store, authorized));
  await changeBrowserSignIns(store, (all) => all.filter(({ state }) => state !== params.state)).catch(() => undefined);
  return user;
}

// A session may still be saved, which restore() reads first.
function endReturn(error: LovableAuthError | null): void {
  if (!restored) returnLinkError = error;
  else if (session.status !== "signedIn") setSession({ status: "signedOut", user: null, error });
}

/**
 * Finishes the Android sign-in whose return link opened the app.
 *
 * signIn() may no longer wait for it: the person came back to the app before the page was done, or Android
 * restarted the app while the browser was open.
 */
async function receiveReturnLink(link: string | null): Promise<void> {
  if (!link || !isLovableAuthConfigured()) return;
  const { hostname, queryParams } = Linking.parse(link);
  const params = (queryParams ?? {}) as Record<string, string>;
  if (hostname !== CALLBACK_HOST || !params.state) return;
  try {
    await finishBrowserSignIn(params);
  } catch (cause) {
    // A signIn() that still waits throws this error to its caller.
    endReturn(signingIn > 0 ? null : toLovableAuthError(cause, "Sign-in did not complete."));
  }
}

async function authorize(
  AuthSession: typeof AuthSessionModule,
  endpoints: AuthSessionModule.DiscoveryDocument,
  popup: Window | null,
  prompt: HostedPrompt,
): Promise<Authorized | null> {
  const request = hostedSignInRequest(AuthSession, prompt);
  let params: Record<string, string>;
  if (popup) {
    const url = await request.makeAuthUrlAsync(endpoints);
    if (popup.closed) return null;
    leaveSignInWithPopup(popup, request.state, request.codeVerifier ?? "");
    popup.location.href = url;
    const response = await waitForPopupResponse(popup, request.state);
    if (!response) return null;
    params = response;
  } else {
    const result = await request.promptAsync(endpoints);
    if (result.type === "cancel" || result.type === "dismiss" || result.type === "locked") return null;
    if (result.type === "error") {
      throw new LovableAuthError(
        "sign_in_failed",
        result.error?.message ?? result.params.error ?? "Sign-in did not complete.",
      );
    }
    if (result.type !== "success") throw new LovableAuthError("sign_in_failed", "Sign-in did not complete.");
    params = result.params;
  }
  return authorizedFrom(params, request.codeVerifier ?? "");
}

function authorizedFrom(params: Record<string, string>, codeVerifier: string): Authorized {
  if (params.error || !params.code) {
    throw new LovableAuthError(
      "sign_in_failed",
      params.error_description || params.error || "Sign-in did not complete.",
    );
  }
  return { code: params.code, codeVerifier };
}

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : undefined);

function userFromIdToken(idToken: string): LovableAuthUser {
  const payload = idToken.split(".")[1] ?? "";
  const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  const utf8 = Array.from(binary, (char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`).join("");
  const claims = JSON.parse(decodeURIComponent(utf8)) as Record<string, unknown>;
  const id = text(claims.sub);
  if (!id) throw new LovableAuthError("sign_in_failed", "The sign-in service returned no user.");
  return { id, email: text(claims.email), name: text(claims.name), picture: text(claims.picture) };
}

function remember(tokens: AuthSessionModule.TokenResponse): void {
  const issuedAt = tokens.issuedAt ?? Math.floor(Date.now() / 1000);
  accessToken = { value: tokens.accessToken, expiresAt: (issuedAt + (tokens.expiresIn ?? 0)) * 1000 };
}

async function forget(store: SessionStore): Promise<void> {
  accessToken = null;
  await store.remove(REFRESH_TOKEN_KEY);
  await store.remove(USER_KEY);
  setSession({ status: "signedOut", user: null, error: null });
}

// Sign-in and sign-out wait for a refresh in flight and hold off new ones, so a refresh never writes its
// tokens over theirs and sign-out revokes the refresh token the service holds.
async function replaceSession<T>(change: () => Promise<T>): Promise<T> {
  replacing += 1;
  try {
    await refreshing?.catch(() => undefined);
    return await change();
  } finally {
    replacing -= 1;
  }
}

function restore(): Promise<void> {
  restoring ??= (async () => {
    if (!isLovableAuthConfigured()) {
      setSession({ status: "signedOut", user: null, error: null });
      return;
    }
    try {
      const store = await loadSessionStore();
      if (popupSignIn) {
        const { params, codeVerifier } = popupSignIn;
        popupSignIn = null;
        const authorized = authorizedFrom(params, codeVerifier);
        const AuthSession = await loadAuthSession();
        if (await redeem(AuthSession, await loadDiscovery(AuthSession), store, authorized)) return;
      }
      const [refreshToken, user] = await Promise.all([store.get(REFRESH_TOKEN_KEY), store.get(USER_KEY)]);
      if (session.status === "loading" && refreshToken && user) {
        setSession({ status: "signedIn", user: JSON.parse(user) as LovableAuthUser, error: null });
      }
      if (session.status !== "loading") return;
      await launchSignIn;
      if (session.status === "loading") setSession({ status: "signedOut", user: null, error: returnLinkError });
    } catch (cause) {
      const error = toLovableAuthError(cause, "Could not read the saved sign-in.");
      setSession({ status: "signedOut", user: null, error });
    } finally {
      restored = true;
    }
  })();
  return restoring;
}

/**
 * Opens the hosted sign-in page and signs the user in: in the system browser on a phone, in a popup in Quick view.
 *
 * Call it directly from the tap handler, which alone may open the popup. Resolves with the user, or with null when
 * the person closes the browser, or signs out or in again before it is done. On Android null can also mean that the
 * page is still open: useLovableSession() turns signed in when the person finishes there. Every call asks for
 * credentials, since signing out cannot end the hosted page's own session in the browser.
 */
export function signIn(): Promise<LovableAuthUser | null> {
  return openHostedPage("login");
}

/**
 * Opens the hosted sign-up page, where a new person creates an account, and signs them in.
 *
 * Otherwise it works as signIn(). On Android a page the person left open, even the sign-in page, comes back instead.
 */
export function signUp(): Promise<LovableAuthUser | null> {
  return openHostedPage("create");
}

async function openHostedPage(prompt: HostedPrompt): Promise<LovableAuthUser | null> {
  const popup = isWeb ? openSignInPopup() : null;
  try {
    return await signInWith(popup, prompt);
  } finally {
    if (popup && !popup.closed) popup.close();
  }
}

async function signInWith(popup: Window | null, prompt: HostedPrompt): Promise<LovableAuthUser | null> {
  assertCanSignIn(popup);
  signingIn += 1;
  try {
    const [AuthSession, store] = await Promise.all([loadAuthSession(), loadSessionStore()]);
    const endpoints = await loadDiscovery(AuthSession, { refreshIfStale: true });
    if (isAndroid) return await signInWithAndroidBrowser(AuthSession, endpoints, store, prompt);
    const authorized = await authorize(AuthSession, endpoints, popup, prompt);
    return authorized && (await redeem(AuthSession, endpoints, store, authorized));
  } finally {
    signingIn -= 1;
  }
}

// Resolves with null when the person signed out, or signed in again, before the tokens arrived.
async function redeem(
  AuthSession: typeof AuthSessionModule,
  endpoints: AuthSessionModule.DiscoveryDocument,
  store: SessionStore,
  authorized: Authorized,
): Promise<LovableAuthUser | null> {
  const change = (sessionChanges += 1);
  let tokens: AuthSessionModule.TokenResponse;
  try {
    tokens = await AuthSession.exchangeCodeAsync(
      {
        clientId: CLIENT_ID,
        code: authorized.code,
        redirectUri: redirectUri(),
        extraParams: { code_verifier: authorized.codeVerifier },
      },
      endpoints,
    );
  } catch (cause) {
    throw new LovableAuthError("sign_in_failed", "Sign-in did not complete.", { cause });
  }
  if (change > settledChange) return saveSession(store, tokens, change);
  if (tokens.refreshToken) {
    const token = {
      clientId: CLIENT_ID,
      token: tokens.refreshToken,
      tokenTypeHint: AuthSession.TokenTypeHint.RefreshToken,
    };
    await AuthSession.revokeAsync(token, endpoints).catch(() => undefined);
  }
  return null;
}

function saveSession(
  store: SessionStore,
  tokens: AuthSessionModule.TokenResponse,
  change = (sessionChanges += 1),
): Promise<LovableAuthUser> {
  if (!tokens.refreshToken || !tokens.idToken) {
    throw new LovableAuthError("sign_in_failed", "The sign-in service returned an incomplete session.");
  }
  const user = userFromIdToken(tokens.idToken);
  const refreshToken = tokens.refreshToken;
  settledChange = change;
  return replaceSession(async () => {
    await store.set(REFRESH_TOKEN_KEY, refreshToken);
    await store.set(USER_KEY, JSON.stringify(user));
    remember(tokens);
    setSession({ status: "signedIn", user, error: null });
    return user;
  });
}

type NativeApple = {
  Apple: AppleAuthentication;
  AuthSession: typeof AuthSessionModule;
  endpoints: AuthSessionModule.DiscoveryDocument;
  challengeEndpoint: string;
  bundleId: string;
};

// The bundle ID Apple signs the identity token for. Expo Go signs for its own bundle, which no project lists.
function appleBundleId(): string | null {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
  return Constants.expoConfig?.ios?.bundleIdentifier ?? null;
}

// Null where signInWithApple() opens the hosted page instead.
async function loadNativeApple(): Promise<NativeApple | null> {
  const bundleId = appleBundleId();
  if (Platform.OS !== "ios" || !isLovableAuthConfigured() || !bundleId) return null;
  const AuthSession = await loadAuthSession();
  const endpoints = await loadDiscovery(AuthSession);
  const metadata = (endpoints.discoveryDocument ?? {}) as Record<string, unknown>;
  const challengeEndpoint = text(metadata.authorization_challenge_endpoint);
  const providers = metadata.lovable_native_providers_supported;
  if (!challengeEndpoint || !Array.isArray(providers) || !providers.includes(APPLE_PROVIDER)) return null;
  const Apple = await loadAppleAuthentication();
  if (!Apple || !(await Apple.isAvailableAsync())) return null;
  return { Apple, AuthSession, endpoints, challengeEndpoint, bundleId };
}

async function postForm(
  url: string,
  form: Record<string, string>,
): Promise<{ status: number; body: Record<string, unknown> }> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(form).toString(),
    });
  } catch (cause) {
    throw new LovableAuthError("network", "Could not reach the sign-in service.", { cause });
  }
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown> | null;
  return { status: response.status, body: body ?? {} };
}

// The sign-in service sends the person to its hosted page, or limits native sign-in for now.
function needsHostedPage(answer: { status: number; body: Record<string, unknown> }): boolean {
  return answer.body.error === "redirect_to_web" || answer.status === 429;
}

function challengeFailed(body: Record<string, unknown>): LovableAuthError {
  return new LovableAuthError(
    "sign_in_failed",
    text(body.error_description) ?? text(body.error) ?? "Sign-in did not complete.",
  );
}

// The App Attest fields for one sign-in: a fresh key, attested with the server's nonce as the challenge. Empty
// where the device cannot attest, such as a simulator or a build without the App Attest capability.
async function attestApp(nonce: string): Promise<Record<string, string>> {
  const attest = async (): Promise<Record<string, string>> => {
    const AppIntegrity = await loadAppIntegrity();
    if (!AppIntegrity?.isSupported) return {};
    const keyId = await AppIntegrity.generateKeyAsync();
    const attestation = await AppIntegrity.attestKeyAsync(keyId, nonce);
    return { app_attest_key_id: keyId, app_attest_attestation: attestation };
  };
  const timeout = new Promise<Record<string, string>>((resolve) =>
    setTimeout(() => resolve({}), ATTESTATION_TIMEOUT_MS),
  );
  return Promise.race([attest().catch(() => ({})), timeout]);
}

// The Android key attestation for one sign-in: the chain of a fresh Keystore key, attested with the server's nonce
// as the challenge. Empty where the build or the device cannot attest.
async function attestAndroidKey(Google: GoogleSignInModule, nonce: string): Promise<Record<string, string>> {
  if (typeof Google.attestKeyAsync !== "function") return {};
  const attest = Google.attestKeyAsync(nonce).then((chain) => ({ android_key_attestation: chain.join(",") }));
  const timeout = new Promise<Record<string, string>>((resolve) =>
    setTimeout(() => resolve({}), ATTESTATION_TIMEOUT_MS),
  );
  return Promise.race([attest.catch(() => ({})), timeout]);
}

/**
 * The `expo-apple-authentication` module while signInWithApple() can show Apple's sheet, else null.
 *
 * Render its `AppleAuthenticationButton` while it is set: the module loads here, after launch, so an app without
 * the package or its native code never imports it. signIn() offers Apple on the hosted page everywhere.
 */
export function useAppleSignIn(): AppleAuthentication | null {
  const [apple, setApple] = useState<AppleAuthentication | null>(null);
  useEffect(() => {
    let current = true;
    loadNativeApple()
      .catch(() => null)
      .then((native) => {
        if (current) setApple(native?.Apple ?? null);
      });
    return () => {
      current = false;
    };
  }, []);
  return apple;
}

/**
 * Signs the user in with the native Sign in with Apple sheet, without a browser.
 *
 * Resolves with the user, or with null when the person closes the sheet. Where the sheet is not available, or the
 * sign-in service needs its hosted page (an account to sign in to first, sign-up turned off, App Attest required
 * from a device that cannot attest), it continues as signIn(), so call it directly from the tap handler as well.
 */
export async function signInWithApple(): Promise<LovableAuthUser | null> {
  if (isWeb) return signIn();
  const native = await loadNativeApple();
  if (!native) return signInWith(null, "login");
  const { Apple, AuthSession, endpoints, challengeEndpoint, bundleId } = native;
  const store = await loadSessionStore();
  // Generates the PKCE pair; the request itself is never sent.
  const request = new AuthSession.AuthRequest({ clientId: CLIENT_ID, redirectUri: redirectUri(), scopes: SCOPES });
  await request.getAuthRequestConfigAsync();
  const started = await postForm(challengeEndpoint, {
    client_id: CLIENT_ID,
    response_type: "code",
    provider: APPLE_PROVIDER,
    scope: SCOPES.join(" "),
    resource: BACKEND_AUDIENCE,
    code_challenge: request.codeChallenge ?? "",
    code_challenge_method: "S256",
  });
  if (needsHostedPage(started)) return signInWith(null, "login");
  const authSession = text(started.body.auth_session);
  const nonce = text(started.body.nonce);
  if (started.body.error !== "insufficient_authorization" || !authSession || !nonce)
    throw challengeFailed(started.body);
  // Never rejects. Runs while Apple's sheet shows, unless the project requires App Attest: then a device that
  // cannot attest goes to the hosted page before the sheet, instead of after it.
  const attesting = attestApp(nonce);
  if (started.body.app_attest_required === true && !(await attesting).app_attest_key_id)
    return signInWith(null, "login");

  let credential: Awaited<ReturnType<AppleAuthentication["signInAsync"]>>;
  try {
    // The server issued the nonce for this sign-in alone and checks it in the token as is.
    credential = await Apple.signInAsync({
      requestedScopes: [Apple.AppleAuthenticationScope.FULL_NAME, Apple.AppleAuthenticationScope.EMAIL],
      nonce,
    });
  } catch (cause) {
    if ((cause as { code?: unknown } | null)?.code === "ERR_REQUEST_CANCELED") return null;
    // Such as a build without the Sign in with Apple capability: the hosted page still offers Apple.
    return signInWith(null, "login");
  }
  if (!credential.identityToken) {
    throw new LovableAuthError("sign_in_failed", "Sign in with Apple returned no identity token.");
  }
  // Apple sends the name only the first time the person signs in to this app, never inside the token.
  const name: Record<string, string> = {};
  if (credential.fullName?.givenName) name.given_name = credential.fullName.givenName;
  if (credential.fullName?.familyName) name.family_name = credential.fullName.familyName;
  const finished = await postForm(challengeEndpoint, {
    client_id: CLIENT_ID,
    response_type: "code",
    auth_session: authSession,
    apple_identity_token: credential.identityToken,
    bundle_id: bundleId,
    ...name,
    ...(await attesting),
  });
  if (needsHostedPage(finished)) return signInWith(null, "login");
  const code = text(finished.body.authorization_code);
  if (!code) throw challengeFailed(finished.body);

  // A code from the challenge endpoint carries no redirect URI, so the token request sends none.
  const redeemed = await postForm(endpoints.tokenEndpoint ?? `${ISSUER}/token`, {
    grant_type: "authorization_code",
    client_id: CLIENT_ID,
    code,
    code_verifier: request.codeVerifier ?? "",
  });
  if (redeemed.status !== 200 || !text(redeemed.body.access_token)) throw challengeFailed(redeemed.body);
  return saveSession(store, AuthSession.TokenResponse.fromQueryParams(redeemed.body));
}

type NativeGoogle = {
  Google: GoogleSignInModule;
  AuthSession: typeof AuthSessionModule;
  endpoints: AuthSessionModule.DiscoveryDocument;
  challengeEndpoint: string;
};

// Null where signInWithGoogle() opens the hosted page instead.
async function loadNativeGoogle(): Promise<NativeGoogle | null> {
  if (!isLovableAuthConfigured()) return null;
  const Google = await loadGoogleSignIn();
  if (!Google) return null;
  const AuthSession = await loadAuthSession();
  const endpoints = await loadDiscovery(AuthSession);
  const metadata = (endpoints.discoveryDocument ?? {}) as Record<string, unknown>;
  const challengeEndpoint = text(metadata.authorization_challenge_endpoint);
  const providers = metadata.lovable_native_providers_supported;
  if (!challengeEndpoint || !Array.isArray(providers) || !providers.includes(GOOGLE_PROVIDER)) return null;
  return { Google, AuthSession, endpoints, challengeEndpoint };
}

/**
 * Whether signInWithGoogle() can show Google's account sheet: on Android, in a build with the skill's Google
 * module, where the sign-in service offers it.
 *
 * Render the app's Google button while it is true. signIn() offers Google on the hosted page everywhere.
 */
export function useGoogleSignIn(): boolean {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let current = true;
    loadNativeGoogle()
      .catch(() => null)
      .then((native) => {
        if (current) setAvailable(native !== null);
      });
    return () => {
      current = false;
    };
  }, []);
  return available;
}

/**
 * Signs the user in with Google's account sheet on Android, without a browser.
 *
 * Resolves with the user, or with null when the person closes the sheet. Where the sheet is not available or
 * fails, or the sign-in service needs its hosted page (an account to sign in to first, sign-up turned off, key
 * attestation required from a device that cannot attest), it continues as signIn(), so call it directly from the
 * tap handler as well.
 */
export async function signInWithGoogle(): Promise<LovableAuthUser | null> {
  if (isWeb) return signIn();
  const native = await loadNativeGoogle();
  if (!native) return signInWith(null, "login");
  const { Google, AuthSession, endpoints, challengeEndpoint } = native;
  const store = await loadSessionStore();
  // Generates the PKCE pair; the request itself is never sent.
  const request = new AuthSession.AuthRequest({ clientId: CLIENT_ID, redirectUri: redirectUri(), scopes: SCOPES });
  await request.getAuthRequestConfigAsync();
  const started = await postForm(challengeEndpoint, {
    client_id: CLIENT_ID,
    response_type: "code",
    provider: GOOGLE_PROVIDER,
    scope: SCOPES.join(" "),
    resource: BACKEND_AUDIENCE,
    code_challenge: request.codeChallenge ?? "",
    code_challenge_method: "S256",
  });
  if (needsHostedPage(started)) return signInWith(null, "login");
  const authSession = text(started.body.auth_session);
  const nonce = text(started.body.nonce);
  // The project's Google web client: Google issues the ID token for it.
  const googleClientId = text(started.body.google_client_id);
  if (started.body.error !== "insufficient_authorization" || !authSession || !nonce || !googleClientId)
    throw challengeFailed(started.body);
  // Never rejects. Runs while Google's sheet shows, unless the project requires key attestation: then a device
  // that cannot attest goes to the hosted page before the sheet, instead of after it.
  const attesting = attestAndroidKey(Google, nonce);
  if (started.body.android_key_attestation_required === true && !(await attesting).android_key_attestation)
    return signInWith(null, "login");

  let idToken: string | null;
  try {
    // The server issued the nonce for this sign-in alone and checks it in the token as is.
    idToken = await Google.signInAsync(googleClientId, nonce);
  } catch (cause) {
    // Such as no Android client in Google Cloud for this build's signing certificate: the hosted page still works.
    console.warn("Sign in with Google failed; continuing on the hosted sign-in page.", cause);
    return signInWith(null, "login");
  }
  if (idToken === null) return null;
  const finished = await postForm(challengeEndpoint, {
    client_id: CLIENT_ID,
    response_type: "code",
    auth_session: authSession,
    google_id_token: idToken,
    ...(await attesting),
  });
  if (needsHostedPage(finished)) return signInWith(null, "login");
  const code = text(finished.body.authorization_code);
  if (!code) throw challengeFailed(finished.body);

  // A code from the challenge endpoint carries no redirect URI, so the token request sends none.
  const redeemed = await postForm(endpoints.tokenEndpoint ?? `${ISSUER}/token`, {
    grant_type: "authorization_code",
    client_id: CLIENT_ID,
    code,
    code_verifier: request.codeVerifier ?? "",
  });
  if (redeemed.status !== 200 || !text(redeemed.body.access_token)) throw challengeFailed(redeemed.body);
  return saveSession(store, AuthSession.TokenResponse.fromQueryParams(redeemed.body));
}

/** Revokes the refresh token at the sign-in service, then removes the session from the device. */
export function signOut(): Promise<void> {
  settledChange = sessionChanges += 1;
  return replaceSession(async () => {
    const store = await loadSessionStore();
    const refreshToken = await store.get(REFRESH_TOKEN_KEY);
    // A page still open in the browser must not sign the person back in.
    await forgetBrowserSignIns(store);
    // Covers a return link that arrived during the lines above.
    settledChange = sessionChanges;
    try {
      if (refreshToken) {
        const AuthSession = await loadAuthSession();
        await AuthSession.revokeAsync(
          { clientId: CLIENT_ID, token: refreshToken, tokenTypeHint: AuthSession.TokenTypeHint.RefreshToken },
          await loadDiscovery(AuthSession),
        );
      }
    } catch {
      // Offline or refused: the device still forgets the session below.
    } finally {
      await forget(store);
    }
  });
}

async function refresh(): Promise<string | null> {
  const [AuthSession, store] = await Promise.all([loadAuthSession(), loadSessionStore()]);
  const refreshToken = await store.get(REFRESH_TOKEN_KEY);
  if (!refreshToken) {
    await forget(store);
    return null;
  }
  const endpoints = await loadDiscovery(AuthSession);
  let tokens: AuthSessionModule.TokenResponse;
  try {
    tokens = await AuthSession.refreshAsync({ clientId: CLIENT_ID, refreshToken }, endpoints);
  } catch (cause) {
    // The service ended the session (revoked, expired or reused refresh token): the user signs in again.
    if (cause instanceof AuthSession.TokenError && cause.code === "invalid_grant") {
      await forget(store);
      return null;
    }
    throw new LovableAuthError("network", "Could not refresh the session.", { cause });
  }
  if (tokens.refreshToken) await store.set(REFRESH_TOKEN_KEY, tokens.refreshToken);
  remember(tokens);
  return tokens.accessToken;
}

/**
 * Returns an access token for the signed-in user, refreshed when it is about to expire, or null when
 * nobody is signed in. Concurrent callers share one refresh request.
 */
export async function getAccessToken(): Promise<string | null> {
  await restore();
  if (replacing > 0 || session.status !== "signedIn") return null;
  if (accessToken && accessToken.expiresAt - EXPIRY_MARGIN_MS > Date.now()) return accessToken.value;
  refreshing ??= refresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const snapshot = () => session;

/**
 * The current session, updated on sign-in and sign-out.
 *
 * `error` on a signed-out session says why the saved sign-in could not be read, or why a sign-in that signIn() no
 * longer waited for, or a sign-in popup that lost its preview, could not finish; show it to the user.
 */
export function useLovableSession(): LovableSession {
  useEffect(() => {
    void restore();
  }, []);
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

// On import, since a sign-in gate in a layout can keep the oauth-callback route from rendering. restore() waits for
// the link that opened the app when no session is saved.
if (isAndroid) Linking.addEventListener("url", ({ url }) => void receiveReturnLink(url));
const launchSignIn = isAndroid ? receiveReturnLink(Linking.getLinkingURL()) : null;
