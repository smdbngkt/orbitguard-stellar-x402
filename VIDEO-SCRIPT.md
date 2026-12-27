# Demo video script — OrbitGuard (2 minutes, screen recording + voiceover)

Format: terminal full-screen, large font. Record `npm run demo` live; cut
waiting time. English voiceover, subtitles burned in (SRT below).

| Time | On screen | Voiceover |
|---|---|---|
| 0:00–0:15 | Title card: "OrbitGuard — agents got wallets. This is the seatbelt." | "In 2026, x402 went live on Stellar, so AI agents can finally pay for APIs per request. But who stops an agent from overspending?" |
| 0:15–0:35 | `npm run demo` starts; API banner + agent policy lines | "OrbitGuard pairs a paid API with a buyer agent. The human sets the policy first: five cents max per call, twenty cents a day, one allowed payee, testnet only." |
| 0:35–1:00 | `402 Payment Required`, price line, "guard approved $0.01" | "The agent asks for a network insight. The API answers 402 with the price. Before signing anything, the guard checks the price against policy — approved." |
| 1:00–1:25 | `200` brief JSON + settlement + explorer link; open explorer tx | "The agent signs a Soroban authorization, the facilitator settles on Stellar testnet in seconds, and the brief comes back. Here's the transaction on the explorer — real settlement, no account, no API key." |
| 1:25–1:45 | Premium attempt: `GUARD REFUSED: price $0.5 exceeds per-call cap $0.05` | "Now the premium tier at fifty cents. Same agent, same wallet — but the guard refuses before any signature. No spend, and the refusal is logged with its reason." |
| 1:45–2:00 | `receipts.jsonl` + repo README | "Every decision lands in an auditable receipt log. OrbitGuard: hard caps, allowlists, and receipts for agent payments on Stellar. Clone it and run one command." |

## Subtitles (SRT, paste into editor)

```srt
1
00:00:00,000 --> 00:00:15,000
In 2026, x402 went live on Stellar, so AI agents can pay for APIs per request. But who stops an agent from overspending?

2
00:00:15,000 --> 00:00:35,000
OrbitGuard pairs a paid API with a buyer agent. The human sets policy first: five cents max per call, twenty cents a day, one allowed payee.

3
00:00:35,000 --> 00:01:00,000
The API answers 402 with the price. Before signing, the guard checks it against policy — approved.

4
00:01:00,000 --> 00:01:25,000
The facilitator settles on Stellar testnet in seconds. Real settlement, no account, no API key.

5
00:01:25,000 --> 00:01:45,000
The fifty-cent premium tier? Refused before any signature — and logged with its reason.

6
00:01:45,000 --> 00:02:00,000
Hard caps, allowlists, and receipts for agent payments on Stellar. One command to run it.
```
