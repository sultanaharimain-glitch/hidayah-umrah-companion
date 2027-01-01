import { describe, expect, it } from "vitest";

import { isTeam } from "@/lib/roles.server";

describe("peran tim", () => {
  it("admin dan staf adalah tim; agen dan jamaah bukan", () => {
    expect(isTeam(new Set(["admin"]))).toBe(true);
    expect(isTeam(new Set(["staff", "agent"]))).toBe(true);
    expect(isTeam(new Set(["agent", "jamaah"]))).toBe(false);
    expect(isTeam(new Set())).toBe(false);
  });
});
