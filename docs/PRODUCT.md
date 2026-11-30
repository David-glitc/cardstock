# StockDrop — product brief

## One line

Gift a tokenized stock like a card. Every card is 1:1 backed by the B20 on Base, redeemable anytime, and every mint feeds a stock treasury that pays cardholders more stock.

## Problem

Tokenized stocks on Base are good collateral and good trading inventory, but they are a bad gift. Sending stock means sending a token amount to an address, with no message, no collectible, no reason to keep it. The social layer is missing.

## Product

A card is an ERC-721 with:

- a stock (B20 address) and a share amount (8 decimals),
- a serial and series (Genesis = first 500),
- a 140-character gift message,
- onchain SVG art rendered from `tokenURI`.

Cards are transferable, giftable by secret link, and redeemable 1:1. The vault holds the B20; the card is a claim on it.

## Flows

### Mint with USDC
`quoteMint` reads the Chainlink NAV (8 decimals, total-return), applies a 1% fee, and converts 8-dec USD to 6-dec USDC. The contract must already hold enough B20 inventory. The USDC stays in the contract as treasury fees.

### Mint with stock
The user approves the B20 and transfers the exact amount. No fee. This is the cleanest backing path.

### Gift
`gift(id, keccak256(secret))` moves the card to the contract. The claim link is `/gift/{id}`; the secret is shared separately. `claimGift` verifies the hash and transfers. `reclaimGift` returns an expired gift to the sender.

### Redeem
Burns the card, pays pending dividends, returns the B20. `totalShares` and `claimedDividends` are updated in the same call.

### Treasury
The operator calls `distribute(stock, poolFee, amountIn, minOut)`. The contract swaps USDC into the stock through a router, then increases `dividendPerShare` by `out * 1e18 / totalShares`. `claimDividend(id)` pays the card's share without redeeming.

## Why the treasury is safe

- It only distributes B20 that is **in excess of card backing** (the swapped fees).
- `solvency(stock)` returns `(balance, backing, unclaimed, shortfall)`.
- `rescueExcess` is bounded by the same invariant.
- The swap is a keeper action with `amountOutMinimum`; the keeper can be an agent.

## Series and perks

- Genesis: first 500 cards. Badge onchain + a share of the first treasury distributions (same pro-rata mechanism).
- Series 1: 501+.
- Holder perks are the dividends themselves; no points, no lockups.

## Track fit

**Meme and Community Economies** — giftable stock collectibles, fee-funded stock treasuries, holder clubs with real perks. Launchpad: Stonks Exchange (narrative incubation, trader-group distribution, GTM intros).

## Judging map

| Criterion | Evidence |
|---|---|
| Traction (50%) | Live Sepolia contract; every mint/gift/claim/redeem is a transaction; `/api/metrics` exposes counts; cohort seed via gift links |
| Product (25%) | Onchain art, escrowed gifting, 1:1 redemption, dividends, solvency view, 13 tests |
| Build in public (25%) | Dated build log, daily metrics, public repo, demo video |

## Non-goals

- No AMM, no leverage, no prediction markets.
- No U.S. users; no trading for U.S. persons.
- No claim of shareholder rights.
- No native token required.

## Risks

- **Regulatory:** a card is a claim on a security; the wrapper does not change the underlying's status. Non-US only, no U.S. trading, no voting rights.
- **Liquidity:** USDC mints require B20 inventory; the operator refills via `rebalance`.
- **Oracle:** NAV can be stale off-hours; `maxStaleness` blocks mints. Redemptions do not use the oracle.
- **Escrow:** 30-day expiry and `reclaimGift` prevent permanent loss.
- **Router:** `minOut` and a keeper-only swap; the router is mock on testnet, Uniswap/Aero on mainnet.

## Mainnet path

1. Deploy with real USDC + a router (Uniswap V3 or Aero) and real B20 feeds.
2. Seed inventory; verify `solvency` for each stock.
3. Run the keeper agent for `rebalance` / `distribute`.
4. Add referral attribution and holder-club perks offchain.
5. Geo-gate and terms.