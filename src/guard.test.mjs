import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPayment, sumToday } from "./guard.mjs";

const policy = {
  maxPerCallUsd: 0.05, dailyBudgetUsd: 0.20,
  allowedPayees: ["GPAYEE"], allowedNetworks: ["stellar:testnet"],
};
const req = (amount, payTo = "GPAYEE", network = "stellar:testnet") =>
  ({ amount: String(amount), payTo, network });

test("approves a $0.01 call within policy", () => {
  assert.equal(checkPayment(req(100000), policy, 0).ok, true);
});
test("refuses a $0.50 call above the per-call cap", () => {
  const v = checkPayment(req(5000000), policy, 0);
  assert.equal(v.ok, false);
  assert.match(v.reason, /per-call cap/);
});
test("refuses a payee outside the allowlist", () => {
  assert.equal(checkPayment(req(100000, "GSTRANGER"), policy, 0).ok, false);
});
test("refuses mainnet when policy is testnet-only", () => {
  assert.equal(checkPayment(req(100000, "GPAYEE", "stellar:pubnet"), policy, 0).ok, false);
});
test("refuses when the daily budget would be exceeded", () => {
  assert.equal(checkPayment(req(100000), policy, 0.195).ok, false);
});
test("sumToday only counts today's settled receipts", () => {
  const now = new Date("2026-12-26T10:00:00Z");
  const receipts = [
    { ts: "2026-12-26T09:00:00Z", status: "settled", amountUsd: 0.01 },
    { ts: "2026-12-26T09:05:00Z", status: "refused", amountUsd: 0.50 },
    { ts: "2026-12-25T09:00:00Z", status: "settled", amountUsd: 0.01 },
  ];
  assert.equal(sumToday(receipts, now), 0.01);
});
