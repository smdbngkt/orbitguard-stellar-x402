// Resume helper: ensure USDC trustlines + payer testnet USDC balance (DEX buy).
import "dotenv/config";
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
config({ path: fileURLToPath(new URL("../.env.local", import.meta.url)), quiet: true });
import { Keypair, Networks, TransactionBuilder, Operation, Asset, Horizon } from "@stellar/stellar-sdk";

const USDC = new Asset("USDC", "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5");
const server = new Horizon.Server("https://horizon-testnet.stellar.org");
const payer = Keypair.fromSecret(process.env.PAYER_SECRET);
const payee = Keypair.fromSecret(process.env.PAYEE_SECRET);

async function submit(kp, ops, label) {
  for (let i = 1; i <= 4; i++) {
    try {
      const account = await server.loadAccount(kp.publicKey());
      const b = new TransactionBuilder(account, { fee: "1000", networkPassphrase: Networks.TESTNET });
      for (const op of ops) b.addOperation(op);
      const tx = b.setTimeout(60).build();
      tx.sign(kp);
      const res = await server.submitTransaction(tx);
      console.log(label, "tx:", res.hash);
      return res;
    } catch (e) {
      const codes = e?.response?.data?.extras?.result_codes;
      console.log(label, `attempt ${i} failed:`, codes ?? e.message);
      if (codes) throw e;
      await new Promise(r => setTimeout(r, 3000 * i));
    }
  }
  throw new Error(label + " failed after retries");
}

for (const [name, kp] of [["payer", payer], ["payee", payee]]) {
  const acct = await server.loadAccount(kp.publicKey());
  const has = acct.balances.some(b => b.asset_code === "USDC");
  console.log(name, kp.publicKey(), "USDC trustline:", has);
  if (!has) await submit(kp, [Operation.changeTrust({ asset: USDC })], `${name} trustline`);
}

let acct = await server.loadAccount(payer.publicKey());
let usdc = Number(acct.balances.find(b => b.asset_code === "USDC")?.balance ?? 0);
console.log("payer USDC:", usdc);
if (usdc < 1) {
  await submit(payer, [Operation.pathPaymentStrictReceive({
    sendAsset: Asset.native(), sendMax: "500", destination: payer.publicKey(),
    destAsset: USDC, destAmount: "2", path: [],
  })], "buy 2 USDC");
  acct = await server.loadAccount(payer.publicKey());
  usdc = Number(acct.balances.find(b => b.asset_code === "USDC")?.balance ?? 0);
  console.log("payer USDC now:", usdc);
}
