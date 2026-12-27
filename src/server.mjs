// OrbitGuard paid API: sells a live Stellar network snapshot per request,
// paid with x402 (exact scheme) settled on Stellar testnet via the
// Built on Stellar facilitator. No accounts, no API keys for buyers.
import express from "express";
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { paymentMiddlewareFromConfig } from "@x402/express";
import { HTTPFacilitatorClient } from "@x402/core/server";
import { ExactStellarScheme } from "@x402/stellar/exact/server";

config({ path: fileURLToPath(new URL("../.env.local", import.meta.url)), quiet: true });

const PORT = process.env.PORT ?? 3001;
const NETWORK = "stellar:testnet";
const PAY_TO = process.env.PAYEE_PUBLIC;
const FACILITATOR_URL = process.env.FACILITATOR_URL ?? "https://channels.openzeppelin.com/x402/testnet";
if (!PAY_TO) { console.error("PAYEE_PUBLIC missing — run npm run setup first"); process.exit(1); }

const facilitator = new HTTPFacilitatorClient({
  url: FACILITATOR_URL,
  createAuthHeaders: async () => {
    const h = process.env.FACILITATOR_API_KEY
      ? { Authorization: `Bearer ${process.env.FACILITATOR_API_KEY}` } : {};
    return { verify: h, settle: h, supported: h };
  },
});

const app = express();
app.use(express.json());

app.get("/", (_req, res) => res.json({
  name: "OrbitGuard Paid API",
  network: NETWORK,
  payTo: PAY_TO,
  routes: {
    "GET /api/insight": "$0.01 — live Stellar testnet snapshot brief",
    "GET /api/premium-brief": "$0.50 — same brief, premium tier (guard demo)",
  },
}));

app.use(paymentMiddlewareFromConfig(
  {
    "GET /api/insight": {
      accepts: { scheme: "exact", price: "$0.01", network: NETWORK, payTo: PAY_TO },
      description: "Live Stellar network snapshot brief",
    },
    "GET /api/premium-brief": {
      accepts: { scheme: "exact", price: "$0.50", network: NETWORK, payTo: PAY_TO },
      description: "Premium brief (priced above the demo agent's per-call cap)",
    },
  },
  facilitator,
  [{ network: NETWORK, server: new ExactStellarScheme() }],
));

async function snapshot() {
  const [ledgerRes, feeRes] = await Promise.all([
    fetch("https://horizon-testnet.stellar.org/ledgers?order=desc&limit=1"),
    fetch("https://horizon-testnet.stellar.org/fee_stats"),
  ]);
  const ledger = (await ledgerRes.json())._embedded.records[0];
  const fees = await feeRes.json();
  return {
    latestLedger: ledger.sequence,
    closedAt: ledger.closed_at,
    successfulTx: ledger.successful_transaction_count,
    failedTx: ledger.failed_transaction_count,
    baseFeeStroops: ledger.base_fee_in_stroops,
    feeChargedP50: fees.fee_charged?.p50,
    feeChargedP99: fees.fee_charged?.p99,
  };
}

async function brief(tier) {
  const s = await snapshot();
  return {
    tier,
    brief: `Stellar testnet at ledger ${s.latestLedger}: ` +
      `${s.successfulTx} successful / ${s.failedTx} failed tx in the last ledger, ` +
      `median fee charged ${s.feeChargedP50} stroops (p99 ${s.feeChargedP99}). ` +
      `Network is healthy for agent micropayments.`,
    snapshot: s,
    generatedAt: new Date().toISOString(),
  };
}

app.get("/api/insight", async (_req, res) => res.json(await brief("standard")));
app.get("/api/premium-brief", async (_req, res) => res.json(await brief("premium")));

app.listen(Number(PORT), () =>
  console.log(`OrbitGuard API on http://localhost:${PORT} (payTo ${PAY_TO})`));
