import { expect, test } from "bun:test";

import { CITIES, clock, prayerTimes, qiblaBearing, todayAndNext } from "./prayer";

const jakarta = CITIES.find((c) => c.id === "jakarta")!;

test("arah kiblat Jakarta sekitar 295° dari utara", () => {
  expect(Math.round(qiblaBearing(jakarta.lat, jakarta.lng))).toBe(295);
});

test("jadwal Jakarta berurutan dan Dzuhur sekitar tengah hari WIB", () => {
  const slots = prayerTimes(jakarta, 2027, 1, 15);
  for (let i = 1; i < slots.length; i++) expect(slots[i]!.at.getTime()).toBeGreaterThan(slots[i - 1]!.at.getTime());
  expect(clock(jakarta, slots[1]!.at).startsWith("12.")).toBe(true);
  expect(clock(jakarta, slots[0]!.at).startsWith("04.")).toBe(true);
});

test("setelah Isya, waktu berikutnya adalah Subuh esok", () => {
  const slots = prayerTimes(jakarta, 2027, 1, 15);
  const lateNight = new Date(slots[4]!.at.getTime() + 60_000);
  const { next } = todayAndNext(jakarta, lateNight);
  expect(next.key).toBe("subuh");
  expect(next.at.getTime()).toBeGreaterThan(lateNight.getTime());
});
