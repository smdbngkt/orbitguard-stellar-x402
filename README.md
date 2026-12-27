# OrbitGuard — Budget-Guarded x402 Agent Payments on Stellar

**AI agents can pay for APIs now. Who stops them from overspending?**

OrbitGuard is a working pay-per-call API + autonomous buyer agent pair on
Stellar, connected by the [x402 protocol](https://www.x402.org) (`exact`
scheme, v2) and settled through the
[Built on Stellar facilitator](https://developers.stellar.org/docs/build/agentic-payments/x402/built-on-stellar).
The twist is the **spend policy guard**: before the agent signs any payment
authorization, it checks the price against a human-set policy — per-call cap,
daily budget, payee allowlist, network allowlist — and refuses, in writing,
when a call breaks the rules. Every decision lands in an auditable receipt log.

Built for **Stellar Hacks: Full Orbit** (agents got wallets in 2026; this is
the seatbelt).

## What runs

| Piece | File | What it does |
|---|---|---|
| Paid API | `src/server.mjs` | Express API selling a live Stellar network snapshot brief. `GET /api/insight` costs **$0.01**, `GET /api/premium-brief` costs **$0.50**. Unpaid requests get `402 Payment Required` with x402 payment instructions. |
| Buyer agent | `src/agent.mjs` | Requests the endpoint, reads the 402 price, runs the guard, and only then signs a Soroban authorization entry and retries. Settlement is sponsored by the facilitator — the agent needs USDC, not fee XLM. |
| Spend guard | `src/guard.mjs` | Pure policy checks (per-call cap, daily budget, payee + network allowlists), unit-tested in `src/guard.test.mjs`. |
| Receipts | `receipts.jsonl` | One JSON line per decision: `settled` with tx hash, or `refused` with the exact reason. |

## Proof it runs (Stellar testnet)

- Agent (payer): `GBPJH3WM74G7LLONELF23SSOZTGZOCQMHNLN4ZY4KHAZCATMNR6JO5G4`
- API (payee): `GB4AFBMMSH7SVIQVTR5M52WJT4JANYOZM34FWES7WMXPMM5PNWWU3D4S`
- Settled x402 payment ($0.01 USDC):
  [`1125ed294ca755137cbdf9f3f192164262603ab4edfc44d61ee0206c32533b13`](https://stellar.expert/explorer/testnet/tx/1125ed294ca755137cbdf9f3f192164262603ab4edfc44d61ee0206c32533b13),
  [`84384cb80b892c29ebb8a3bdbc4c5f18815b0d5f2edd588bb14d0d0addabe01d`](https://stellar.expert/explorer/testnet/tx/84384cb80b892c29ebb8a3bdbc4c5f18815b0d5f2edd588bb14d0d0addabe01d)
- The same agent **refused** the $0.50 premium tier:
  `GUARD REFUSED: price $0.5 exceeds per-call cap $0.05` — no signature, no spend.

## How to run

Prereqs: Node.js 20+. Everything is testnet; no real funds, no card.

```bash
npm install
npm run setup   # creates testnet payer+payee, Friendbot-funds them,
                # sets USDC trustlines, buys 2 testnet USDC on the DEX.
                # Secrets go to .env.local (gitignored, never commit it).
npm run demo    # one command: API up, agent buys insight, guard refuses premium
npm test        # guard policy unit tests
```

One manual step: the facilitator needs a free testnet API key.
Generate one at https://channels.openzeppelin.com/testnet/gen (no signup)
and add it to `.env.local` as `FACILITATOR_API_KEY=...`.

Run the pieces separately if you prefer:

```bash
npm run server                      # terminal 1
npm run agent -- /api/insight       # terminal 2
npm run agent -- /api/premium-brief # watch the guard refuse
```

### Environment (`.env.local`, see `.env.example`)

| Var | Meaning |
|---|---|
| `PAYER_SECRET` / `PAYEE_SECRET` | Testnet-only keypairs created by `npm run setup` |
| `PAYER_PUBLIC` / `PAYEE_PUBLIC` | Their public addresses |
| `FACILITATOR_API_KEY` | Free testnet key for the Built on Stellar facilitator |
| `MAX_PER_CALL_USD` | Agent per-call cap (default `0.05`) |
| `DAILY_BUDGET_USD` | Agent daily budget (default `0.20`) |

## Why this, why now

x402 and MPP went live on Stellar in 2026, so agents can finally pay per
request without accounts or API keys. The missing piece for real deployment
is not payment — it is **control**: a human owner needs hard caps, allowlists,
and an audit trail before handing an agent a wallet. OrbitGuard is that
control layer, demonstrated end-to-end with real settlement, plus a paid API
template any seller can copy to charge agents per call.

Next steps beyond the hackathon: per-agent sub-wallets with on-chain policy
(Soroban smart-account delegation), receipt anchoring, and a dashboard over
`receipts.jsonl`.

## Honest status

- Testnet only. Mainnet is a config change (facilitator URL + network), not done here.
- The brief content is a live Horizon snapshot, intentionally simple — the
  product is the guard + payment loop, not the data.
- Guard policy is enforced client-side by the agent; a compromised agent
  binary could ignore it. On-chain enforcement is the roadmap item above.

## License

MIT
