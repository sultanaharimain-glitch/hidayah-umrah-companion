import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";

// Route modules import the Supabase singleton during test collection. Supply
// non-secret test-only values so unit tests do not depend on CI/deployment
// environment variables or contact a real Supabase project.
vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:54321");
vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "test-publishable-key");
vi.stubEnv("SUPABASE_URL", "http://127.0.0.1:54321");
vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "test-publishable-key");

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});
