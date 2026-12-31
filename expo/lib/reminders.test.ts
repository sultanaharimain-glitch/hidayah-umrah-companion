import { expect, test } from "bun:test";

import { departureReminders } from "./reminders";

const booking = (status: string, departureDate = "2027-02-14") => ({
  id: "b1",
  packageName: "Umrah Reguler 9 Hari",
  departureDate,
  status,
});

test("pendaftaran terkonfirmasi diingatkan 30, 7, 3, 1 hari sebelum dan di hari berangkat", () => {
  const list = departureReminders([booking("confirmed")], new Date(2027, 0, 1, 9));
  expect(list.map((r) => r.id)).toEqual(["b1-h30", "b1-h7", "b1-h3", "b1-h1", "b1-h0"]);
  expect(list[0]!.at).toEqual(new Date(2027, 0, 15, 8));
  expect(list[3]!.at).toEqual(new Date(2027, 1, 13, 8));
  expect(list[4]!.at).toEqual(new Date(2027, 1, 14, 6));
});

test("pengingat yang waktunya sudah lewat tidak dibuat", () => {
  const list = departureReminders([booking("confirmed")], new Date(2027, 1, 10, 12));
  expect(list.map((r) => r.id)).toEqual(["b1-h3", "b1-h1", "b1-h0"]);
});

test("tanggal keberangkatan tidak valid diabaikan", () => {\n  for (const departureDate of ["2027-02-31", "2027-13-01", "2027-00-10", "14-02-2027"]) {\n    expect(departureReminders([{ ...booking("confirmed"), departureDate }], new Date(2027, 0, 1))).toEqual([]);\n  }\n});\n\ntest("pendaftaran yang belum terkonfirmasi, batal atau sudah berangkat tidak diingatkan", () => {
  for (const status of ["pending", "cancelled", "departed", "completed"]) {
    expect(departureReminders([booking(status)], new Date(2027, 0, 1))).toEqual([]);
  }
});

test("tanggal keberangkatan yang tidak valid atau tidak sesuai format diabaikan", () => {
  const invalid = ["2027-02-31", "2027-13-01", "2027-00-10", "14-02-2027", "tanggal-belum-ditentukan"];
  for (const departureDate of invalid) {
    expect(departureReminders([booking("confirmed", departureDate)], new Date(2027, 0, 1))).toEqual([]);
  }
});

test("tanggal ISO dengan informasi waktu tetap diterima", () => {
  const list = departureReminders(
    [booking("confirmed", "2027-02-14T00:00:00.000Z")],
    new Date(2027, 0, 1, 9),
  );
  expect(list).toHaveLength(5);
});
