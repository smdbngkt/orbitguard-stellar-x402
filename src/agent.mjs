// OrbitGuard agent: buys one paid API call with x402 on Stellar testnet,
// but only after the spend policy approves it. Every decision (pay or
// refuse) is appended to receipts.jsonl so a human can audit the agent.
//
// Usage: node src/agent.mjs [/api/insight|/api/premium-brief]
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { x402Client, x402HTTPClient } from "@x402/fetch";
import { createEd25519Signer, getNetworkPassphrase } from "@x402/stellar";
import { ExactStellarScheme } from "@x402/stellar/exact/client";
import { checkPayment, sumToday } from "./guard.mjs";

config({ path: fileURLToPath(new URL("../.env.local", import.meta.url)), quiet: true });

const NETWORK = "stellar:testnet";
const BASE = process.env.API_URL ?? "http://localhost:3001";
const path = process.argv[2] ?? "/api/insight";
const receiptsUrl = new URL("../receipts.jsonl", import.meta.url);

// The agent's spend policy. In production this comes from the human owner;
// the agent can never raise its own limits.
const policy = {
  maxPerCallUsd: Number(process.env.MAX_PER_CALL_USD ?? 0.05),
  dailyBudgetUsd: Number(process.env.DAILY_BUDGET_USD ?? 0.20),
  allowedPayees: process.env.PAYEE_PUBLIC ? [process.env.PAYEE_PUBLIC] : [],
  allowedNetworks: [NETWORK],
};

function loadReceipts() {
  if (!existsSync(receiptsUrl)) return [];
  return readFileSync(receiptsUrl, "utf8").trim().split("\n").filter(Boolean)
    .map(l => JSON.parse(l));
}
function record(entry) {
  appendFileSync(receiptsUrl, JSON.stringify(entry) + "\n");
}

async function main() {
  const signer = createEd25519Signer(process.env.PAYER_SECRET, NETWORK);
  const client = new x402Client().register(
    "stellar:*",
    new ExactStellarScheme(signer, { url: "https://soroban-testnet.stellar.org" }),
  );
  const httpClient = new x402HTTPClient(client);
  const url = new URL(path, BASE).toString();
  console.log(`agent ${signer.address}`);
  console.log(`policy: max $${policy.maxPerCallUsd}/call, $${policy.dailyBudgetUsd}/day`);
  console.log(`GET ${url}`);

  const first = await fetch(url);
  console.log(`  -> ${first.status} Payment Required`);
  if (first.status !== 402) {
    console.log(await first.text());
    return;
  }
  const paymentRequired = httpClient.getPaymentRequiredResponse(n => first.headers.get(n));
  const req = paymentRequired.accepts[0];
  console.log(`  price: ${req.amount} base units, payTo ${req.payTo}, network ${req.network}`);

  const spent = sumToday(loadReceipts());
  const verdict = checkPayment(req, policy, spent);
  if (!verdict.ok) {
    console.log(`  GUARD REFUSED: ${verdict.reason}`);
    record({ ts: new Date().toISOString(), path, status: "refused",
             amountUsd: verdict.amountUsd, reason: verdict.reason });
    return;
  }
  console.log(`  guard approved $${verdict.amountUsd} (spent today $${spent.toFixed(4)})`);

  let payload = await client.createPaymentPayload(paymentRequired);
  // Fee = 1 stroop: the facilitator sponsors the real fee (per Stellar docs).
  const passphrase = getNetworkPassphrase(NETWORK);
  try {
    const tx = new Transaction(payload.payload.transaction, passphrase);
    const env = tx.toEnvelope();
    const v1 = typeof env.v1 === "function" ? env.v1() : env.v1;
    const inner = typeof v1?.tx === "function" ? v1.tx() : v1?.tx;
    const ext = typeof inner?.ext === "function" ? inner.ext() : inner?.ext;
    const sorobanData = typeof ext?.sorobanData === "function"
      ? ext.sorobanData() : ext?.sorobanData;
    if (sorobanData) {
      payload = { ...payload, payload: { ...payload.payload,
        transaction: TransactionBuilder.cloneFrom(tx,
          { fee: "1", sorobanData, networkPassphrase: passphrase }).build().toXDR() } };
    }
  } catch { /* fee tweak is best-effort; facilitator sponsors fees anyway */ }

  const paid = await fetch(url, { headers: httpClient.encodePaymentSignatureHeader(payload) });
  const body = await paid.json().catch(() => ({}));
  const settle = httpClient.getPaymentSettleResponse(n => paid.headers.get(n));
  console.log(`  -> ${paid.status}`, JSON.stringify(body, null, 2));
  console.log("  settlement:", JSON.stringify(settle));
  if (settle?.transaction) {
    console.log(`  explorer: https://stellar.expert/explorer/testnet/tx/${settle.transaction}`);
  }
  record({ ts: new Date().toISOString(), path,
           status: paid.status === 200 ? "settled" : "failed",
           amountUsd: verdict.amountUsd, tx: settle?.transaction ?? null,
           payTo: req.payTo });
}

main().catch(e => { console.error("agent failed:", e.message ?? e); process.exit(1); });
