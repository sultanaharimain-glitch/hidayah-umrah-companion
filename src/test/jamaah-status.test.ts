import { describe, expect, it } from "vitest";

import { jamaahStatus } from "@/lib/api-schemas/karin";

describe("status jamaah", () => {
  it("pengguna baru atau yang belum dikonfirmasi adalah calon jamaah", () => {
    expect(jamaahStatus([])).toBe("calon");
    expect(jamaahStatus(["pending", "cancelled"])).toBe("calon");
  });
  it("pendaftaran terkonfirmasi menjadikan pengguna jamaah", () => {
    expect(jamaahStatus(["confirmed"])).toBe("jamaah");
    expect(jamaahStatus(["completed", "departed"])).toBe("jamaah");
  });
  it("perjalanan selesai menjadikan pengguna alumni", () => {
    expect(jamaahStatus(["completed", "pending"])).toBe("alumni");
  });
});
