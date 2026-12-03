// Run: npm test   (or: node --test lib/expiry.test.mjs)
// Node 22.18+ can import .ts files directly.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, daysLeft, expiryLabel, sortByExpiry, todayISO, urgency } from "./expiry.ts";

const T = "2026-12-04";

test("daysLeft counts whole days", () => {
  assert.equal(daysLeft("2026-12-04", T), 0);
  assert.equal(daysLeft("2026-12-06", T), 2);
  assert.equal(daysLeft("2026-12-01", T), -3);
  assert.equal(daysLeft("2027-01-01", T), 28); // across a month and a year
  assert.equal(daysLeft(null, T), null);
  assert.equal(daysLeft("not a date", T), null);
});

test("urgency follows the README colours", () => {
  assert.equal(urgency({ expiresOn: "2026-12-01" }, T), "red"); // expired
  assert.equal(urgency({ expiresOn: "2026-12-06" }, T), "red"); // 2 days
  assert.equal(urgency({ expiresOn: "2026-12-07" }, T), "yellow"); // 3 days
  assert.equal(urgency({ expiresOn: "2026-12-09" }, T), "yellow"); // 5 days
  assert.equal(urgency({ expiresOn: "2026-12-10" }, T), "green"); // 6 days
  assert.equal(urgency({ expiresOn: null }, T), "unknown");
});

test("sortByExpiry: soonest first, no date last, ties by name", () => {
  const items = [
    { name: "rice", expiresOn: null },
    { name: "milk", expiresOn: "2026-12-05" },
    { name: "eggs", expiresOn: "2026-12-10" },
    { name: "bread", expiresOn: "2026-12-05" },
    { name: "old tofu", expiresOn: "2026-12-02" },
  ];
  assert.deepEqual(
    sortByExpiry(items, T).map((i) => i.name),
    ["old tofu", "bread", "milk", "eggs", "rice"],
  );
  assert.equal(items[0].name, "rice"); // input not changed
});

test("expiryLabel reads like a person", () => {
  assert.equal(expiryLabel("2026-12-02", T), "expired 2 days ago");
  assert.equal(expiryLabel("2026-12-03", T), "expired yesterday");
  assert.equal(expiryLabel("2026-12-04", T), "expires today");
  assert.equal(expiryLabel("2026-12-05", T), "expires tomorrow");
  assert.equal(expiryLabel("2026-12-08", T), "in 4 days");
  assert.equal(expiryLabel(null, T), "no date");
});

test("addDays and todayISO", () => {
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(todayISO(new Date(2026, 11, 4, 23, 59)), "2026-12-04");
});
