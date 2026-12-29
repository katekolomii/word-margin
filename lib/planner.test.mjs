// Run with `npm run test:unit` (Node 22.18+ runs the TypeScript import as is).
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  addWeeks,
  fromISODate,
  getMonday,
  parseWeekStart,
  toISODate,
} from "./planner.ts";

const ZONES = ["Europe/Kyiv", "America/New_York", "UTC"];
const originalTZ = process.env.TZ;

function inZone(tz, fn) {
  process.env.TZ = tz;
  return fn();
}

afterEach(() => {
  if (originalTZ === undefined) delete process.env.TZ;
  else process.env.TZ = originalTZ;
});

for (const client of ZONES) {
  for (const server of ZONES) {
    test(`client ${client}, server ${server}: same week on both sides`, () => {
      const cases = [
        [[2026, 11, 30, 12], "2026-12-28", "2027-01-04"], // across New Year
        [[2026, 11, 28, 0], "2026-12-28", "2027-01-04"], // Monday midnight
        [[2027, 0, 3, 23, 59], "2026-12-28", "2027-01-04"], // Sunday night
        [[2026, 2, 8, 12], "2026-03-02", "2026-03-09"], // New York DST starts
        [[2026, 2, 29, 12], "2026-03-23", "2026-03-30"], // Kyiv DST starts
        [[2026, 9, 25, 12], "2026-10-19", "2026-10-26"], // Kyiv DST ends
        [[2026, 10, 1, 12], "2026-10-26", "2026-11-02"], // New York DST ends
      ];
      for (const [local, start, end] of cases) {
        const sent = inZone(client, () =>
          toISODate(getMonday(new Date(...local))),
        );
        assert.equal(sent, start);
        assert.deepEqual(
          inZone(server, () => parseWeekStart(sent)),
          { start, end },
        );
      }
    });
  }
}

for (const tz of ZONES) {
  test(`${tz}: stepping through a year of weeks always sends a Monday`, () => {
    inZone(tz, () => {
      let monday = fromISODate("2026-01-05");
      for (let i = 0; i < 52; i++) {
        const week = parseWeekStart(toISODate(monday));
        assert.ok(week);
        monday = addWeeks(monday, 1);
        assert.equal(toISODate(monday), week.end);
      }
    });
  });
}

test("rejects anything that is not a real Monday in YYYY-MM-DD", () => {
  const invalid = [
    undefined,
    null,
    20261228,
    ["2026-12-28"],
    "",
    "garbage",
    "2026-12-27T22:00:00.000Z", // what the client used to send
    "2026-12-28T00:00:00.000Z",
    "2026-12-28\n",
    " 2026-12-28",
    "2026-6-1",
    "12/28/2026",
    "2026-13-07",
    "2026-00-05",
    "2026-02-30", // rolls over to a Monday (Mar 2)
    "2027-02-29", // rolls over to a Monday (Mar 1)
    "0001-01-01",
    "2026-12-27", // Sunday
    "2026-12-30", // Wednesday
  ];
  for (const value of invalid) {
    assert.equal(parseWeekStart(value), null, JSON.stringify(value));
  }
});
