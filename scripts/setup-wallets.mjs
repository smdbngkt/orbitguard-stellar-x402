// One-time testnet setup: create payer + payee keypairs, fund via Friendbot,
// add USDC trustlines, and buy a little testnet USDC with XLM on the testnet DEX.
// Secrets are written only to .env.local (gitignored). Public keys are printed.
import { writeFileSync, existsSync } from "node:fs";
import {
  Keypair, Networks, TransactionBuilder, Operation, Asset, Horizon,
} from "@stellar/stellar-sdk";

const HORIZON = "https://horizon-testnet.stellar.org";
const USDC = new Asset("USDC", "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5");
const server = new Horizon.Server(HORIZON);
const envUrl = new URL("../.env.local", import.meta.url);

if (existsSync(envUrl)) {
  console.error(".env.local already exists — refusing to overwrite wallets.");
  process.exit(1);
}

async function friendbot(pub) {
  const r = await fetch(`https://friendbot.stellar.org?addr=${pub}`);
  if (!r.ok) throw new Error(`friendbot ${r.status} for ${pub}`);
}

async function submit(kp, ops) {
  const account = await server.loadAccount(kp.publicKey());
  const b = new TransactionBuilder(account, { fee: "1000", networkPassphrase: Networks.TESTNET });
  for (const op of ops) b.addOperation(op);
  const tx = b.setTimeout(60).build();
  tx.sign(kp);
  return server.submitTransaction(tx);
}

const payer = Keypair.random();
const payee = Keypair.random();
// Persist secrets first so a later failure never strands funded accounts.
writeFileSync(envUrl,
  `PAYER_SECRET=${payer.secret()}\nPAYEE_SECRET=${payee.secret()}\n` +
  `PAYER_PUBLIC=${payer.publicKey()}\nPAYEE_PUBLIC=${payee.publicKey()}\n`,
  { mode: 0o600 });
console.log("payer (agent):", payer.publicKey());
console.log("payee (api):  ", payee.publicKey());

await friendbot(payer.publicKey());
await friendbot(payee.publicKey());
console.log("funded via Friendbot");

await submit(payer, [Operation.changeTrust({ asset: USDC })]);
await submit(payee, [Operation.changeTrust({ asset: USDC })]);
console.log("USDC trustlines set");

// Buy 2 testnet USDC with XLM via path payment (strict receive).
try {
  const res = await submit(payer, [Operation.pathPaymentStrictReceive({
    sendAsset: Asset.native(), sendMax: "500", destination: payer.publicKey(),
    destAsset: USDC, destAmount: "2", path: [],
  })]);
  console.log("bought 2 testnet USDC, tx:", res.hash);
} catch (e) {
  console.log("DEX buy failed:", e?.response?.data?.extras?.result_codes ?? e.message);
  console.log("Fallback: fund payer USDC at https://faucet.circle.com (Stellar Testnet)");
}

const acct = await server.loadAccount(payer.publicKey());
console.log("payer balances:", acct.balances.map(b =>
  `${b.asset_type === "native" ? "XLM" : b.asset_code}=${b.balance}`).join(" "));
console.log("wrote .env.local (gitignored, mode 600)");
