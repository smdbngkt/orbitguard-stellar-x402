// One-command demo: start the paid API, let the agent buy one insight
// (settles on Stellar testnet), then watch the guard refuse the premium
// tier that is priced above the agent's per-call cap.
import { spawn } from "node:child_process";

const run = (args) => new Promise((resolve, reject) => {
  const p = spawn("node", args, { stdio: "inherit" });
  p.on("exit", c => c === 0 ? resolve() : reject(new Error(`${args.join(" ")} exited ${c}`)));
});

const server = spawn("node", ["src/server.mjs"], { stdio: ["ignore", "pipe", "inherit"] });
await new Promise(r => server.stdout.on("data", d => { process.stdout.write(d); r(); }));

try {
  console.log("\n=== 1) Agent buys /api/insight ($0.01) ===");
  await run(["src/agent.mjs", "/api/insight"]);
  console.log("\n=== 2) Agent tries /api/premium-brief ($0.50) — guard should refuse ===");
  await run(["src/agent.mjs", "/api/premium-brief"]);
  console.log("\nDemo done. Receipts in receipts.jsonl");
} finally {
  server.kill();
}
