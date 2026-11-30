# StockDrop

**Gift a stock. Keep the upside.**

StockDrop turns Coinbase-issued tokenized stocks on Base into giftable, fully backed ERC-721 cards. Mint with USDC at NAV + 1%, or deposit the stock itself. Gift with a claim link. Redeem 1:1 for the B20 plus stock dividends.

Built for the [Base Stocks Maxxing Season](https://base.org/stocksmaxxing) — **Meme and Community Economies** track.

- **App (Base Sepolia):** https://stockdrop.vercel.app
- **Demo video:** https://cardstock-theta.vercel.app/demo.mp4 (58s launch film with audio)
- **Contract:** [`0x2641CB431D04A2Da62C9674D930d04b0580b0723`](https://sepolia.basescan.org/address/0x2641CB431D04A2Da62C9674D930d04b0580b0723)
- **Repo:** https://github.com/David-glitc/stockdrop
- **Track:** Meme and Community Economies
- **Launchpad:** Stonks Exchange

## Why this fits Stocks Maxxing

| Track idea | StockDrop |
|---|---|
| Giftable stock collectibles | ERC-721 cards with onchain SVG art, serials, messages, claim links |
| Fee-funded stock treasuries | 1% of every USDC mint is swapped into the same B20 and paid to cardholders |
| Holder clubs with real perks | Genesis cards (first 500) + pro-rata stock dividends; no points, no lockups |
| Local-first / consumer | Light theme, editorial layout, 3D card hero, real UI captures |

Judging is **50% traction / 25% product / 25% build in public**. The product is live on testnet, every action is a real Base transaction, and the build log is public and dated.

## How it works

1. **Mint with USDC** — the contract reads the Chainlink NAV feed (staleness-checked), quotes notional + 1% fee, pulls USDC, and mints a card backed by B20 already in the vault.
2. **Mint with stock** — deposit the exact B20 amount. No fee. This is the cleanest backing path.
3. **Gift** — `gift(id, keccak256(secret))` moves the card into escrow. The recipient opens `/gift/{id}`, enters the secret, and `claimGift` transfers the card. Unclaimed gifts return to the sender after 30 days.
4. **Redeem** — burns the card, pays pending dividends, returns the B20. `totalShares` and `claimedDividends` are updated in the same call.
5. **Treasury** — the operator swaps USDC fees into the same stock via a router and increases `dividendPerShare`; `claimDividend(id)` pays the card's share without redeeming.

The card art is generated **onchain** by `tokenURI` (base64 JSON + SVG), so a card renders without a Cardstock server.

## Invariants

- `balance(stock) ≥ totalShares(stock) + unclaimed(stock)` — exposed by `solvency(stock)`.
- Escrowed cards cannot be transferred except by `claimGift` / `reclaimGift`.
- USDC mints require inventory; the contract never mints B20.
- `rescueExcess` can only withdraw the unbacked excess.

13 Foundry tests cover mint, gift/claim/expiry, redeem, dividends, solvency, stale NAV, fee bounds, and rescue.

## Layout

| Path | What |
|---|---|
| `src/StockDrop.sol` | ERC-721 card + B20 vault + USDC fee treasury |
| `src/mocks/` | B20 (8 dec), USDC, NAV feed, router for Base Sepolia |
| `test/StockDrop.t.sol` | 13 tests |
| `script/Deploy.s.sol` | Sepolia deploy + mock inventory |
| `web/` | Next.js 15 app (Three.js 3D card, Motion, Tailwind v4) |
| `docs/` | Product, submission, build log, demo script |

## Run it

```bash
forge test
cd web && npm install && npm run dev
```

The web app reads `deployments/base-sepolia.json`. Set `NEXT_PUBLIC_DEMO_KEY` to a testnet key to enable the demo wallet.

## Deploy

```bash
set -a; source .env; set +a
forge script script/Deploy.s.sol:Deploy --rpc-url "$BASE_SEPOLIA_RPC_URL" --broadcast
```

## Compliance

Non-US only. StockDrop is a non-custodial wrapper: a card is a claim on B20 held by the contract, redeemable 1:1. No voting rights. Testnet assets have no monetary value. Nothing here is investment advice. Builders are responsible for their own legal and regulatory compliance.

## License

MIT
