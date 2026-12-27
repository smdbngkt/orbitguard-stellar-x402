# DoraHacks BUIDL draft — Stellar Hacks: Full Orbit

Deadline: **29 Dec 2026, 20:00 UTC** (30 Dec 03:00 WIB). DoraHacks countdown is the official clock.
Platform: https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail

## Project name
OrbitGuard — Budget-Guarded x402 Agent Payments

## Tagline (one line)
Agents got wallets in 2026. OrbitGuard is the seatbelt: a spend-policy guard
that approves or refuses every x402 payment before the agent signs.

## Description (paste-ready)

AI agents can pay for APIs now — x402 went live on Stellar this year. But who
stops an agent from overspending, paying the wrong address, or draining its
wallet on a $0.50 call it was never approved for?

OrbitGuard is a working pay-per-call API and autonomous buyer agent pair,
connected by x402 (`exact` scheme) and settled on Stellar testnet through the
Built on Stellar facilitator. The API sells a live Stellar network snapshot
brief for $0.01 per call. The agent reads the 402 price, checks it against a
human-set spend policy — per-call cap, daily budget, payee allowlist, network
allowlist — and only then signs the Soroban authorization entry. When the same
agent tries the $0.50 premium tier, the guard refuses before any signature:
`price $0.5 exceeds per-call cap $0.05`. Every decision, paid or refused, is
written to an auditable receipt log with the settlement tx hash.

Proof on testnet: agent GBPJH3WM74G7LLONELF23SSOZTGZOCQMHNLN4ZY4KHAZCATMNR6JO5G4
paid API GB4AFBMMSH7SVIQVTR5M52WJT4JANYOZM34FWES7WMXPMM5PNWWU3D4S $0.01 USDC,
settled in tx 1125ed294ca755137cbdf9f3f192164262603ab4edfc44d61ee0206c32533b13.

Judges: clone, `npm install`, `npm run setup`, add a free facilitator testnet
key, `npm run demo`. One command shows the paid call settle and the premium
call get refused. Guard policy is unit-tested (`npm test`).

Honest status: testnet only, brief content is a simple live Horizon snapshot,
guard is enforced client-side today; on-chain policy via smart-account
delegation is the roadmap.

## Fields checklist
- [ ] Public GitHub repo link (push this folder, confirm .env.local NOT included)
- [ ] Demo video link (optional per rules; script in VIDEO-SCRIPT.md)
- [ ] Tx hash in description: 1125ed294ca755137cbdf9f3f192164262603ab4edfc44d61ee0206c32533b13
- [ ] Team/payee: owner is payee; if we win, Didit ID+selfie check and W-8BEN within 14 days of notice (Official Rules §7)
- [ ] Stellar address for prize (owner-controlled, memo if exchange) — only if asked after winning

## Eligibility verified (Official Rules, dorahacks.io/hackathon/stellar-hacks-full-orbit/rules)
- Indonesia is not excluded (exclusions: Cuba, Iran, North Korea, Syria,
  Russian-controlled Ukraine, comprehensive-sanctions regions; 18+).
- Submission: public repo + runs on Stellar testnet/mainnet with tx hashes +
  clear run instructions. Demo video optional.
- Judging /100: Working product 30, Innovation 25, Market fit 25, Code quality 20.
  Only work done during the submission period (14–29 Dec 2026) is scored.
- Prizes top 10 paid in XLM: $3,000 / $2,000 / $1,250 / $1,000 / $750 / $400×5.
