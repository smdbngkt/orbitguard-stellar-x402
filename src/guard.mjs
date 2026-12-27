// OrbitGuard spend policy: the checks an autonomous agent runs BEFORE it
// signs an x402 payment authorization. Pure functions, unit-tested.
//
// Policy shape:
//   {
//     maxPerCallUsd: 0.05,          // refuse any single call above this
//     dailyBudgetUsd: 0.20,         // refuse once today's spend would exceed
//     allowedPayees: ["G..."],      // empty = allow any payee
//     allowedNetworks: ["stellar:testnet"],
//   }

export const USDC_DECIMALS = 7;

export function baseUnitsToUsd(amount, decimals = USDC_DECIMALS) {
  return Number(amount) / 10 ** decimals;
}

/**
 * Decide whether the agent may pay one x402 payment requirement.
 * @param {object} req  One entry of paymentRequired.accepts[]
 * @param {object} policy
 * @param {number} spentTodayUsd  Sum of today's settled receipts.
 * @returns {{ok:true, amountUsd:number} | {ok:false, reason:string, amountUsd:number}}
 */
export function checkPayment(req, policy, spentTodayUsd = 0) {
  const amountUsd = baseUnitsToUsd(req.amount);
  if (policy.allowedNetworks?.length && !policy.allowedNetworks.includes(req.network)) {
    return { ok: false, amountUsd, reason: `network ${req.network} not in allowlist` };
  }
  if (policy.allowedPayees?.length && !policy.allowedPayees.includes(req.payTo)) {
    return { ok: false, amountUsd, reason: `payee ${req.payTo} not in allowlist` };
  }
  if (amountUsd > policy.maxPerCallUsd) {
    return {
      ok: false, amountUsd,
      reason: `price $${amountUsd} exceeds per-call cap $${policy.maxPerCallUsd}`,
    };
  }
  if (spentTodayUsd + amountUsd > policy.dailyBudgetUsd) {
    return {
      ok: false, amountUsd,
      reason: `daily budget $${policy.dailyBudgetUsd} would be exceeded ` +
        `(spent $${spentTodayUsd.toFixed(4)} + $${amountUsd})`,
    };
  }
  return { ok: true, amountUsd };
}

export function sumToday(receipts, now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  return receipts
    .filter(r => r.ts?.startsWith(day) && r.status === "settled")
    .reduce((s, r) => s + r.amountUsd, 0);
}
