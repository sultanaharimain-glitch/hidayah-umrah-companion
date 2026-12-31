import { describe, expect, it } from "vitest";

import { announcementRecipients } from "@/lib/api-schemas/karin";

describe("kabar dari tim", () => {
  it("hanya jamaah terkonfirmasi atau sedang berangkat yang menerima, tiap akun sekali", () => {
    expect(
      announcementRecipients([
        { user_id: "a", status: "confirmed" },
        { user_id: "a", status: "departed" },
        { user_id: "b", status: "pending" },
        { user_id: "c", status: "cancelled" },
        { user_id: "d", status: "completed" },
        { user_id: "e", status: "departed" },
      ]),
    ).toEqual(["a", "e"]);
  });
});
