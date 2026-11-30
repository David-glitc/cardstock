# Build log

Dated progress for the Stocks Maxxing Season. All times UTC.

## Nov 29, 2026

- Locked the product: giftable, fully backed tokenized-stock cards on Base; Meme and Community Economies track; Stonks Exchange as launchpad.
- Wrote `StockDrop.sol`: ERC-721 + B20 vault + USDC fee treasury + onchain SVG `tokenURI`.
- Wrote 13 Foundry tests: mint with stock/USDC, gift/claim/expiry/reclaim, redeem, dividends, solvency, stale NAV, fee bounds, rescue excess. All pass.
- Deployed to Base Sepolia: StockDrop `0x2641CB431D04A2Da62C9674D930d04b0580b0723`, mock B20 inventory for TSLAc/NVDAc/AMZNc, 10,000 USDC fees.
- Minted Genesis cards #1–#8 (card #8 is the production smoke test).
- Built the Next.js app: home, create, card, gift claim, treasury, build log, metrics API, OG image.
- `npm run typecheck` and `npm run build` pass.
- Deployed the web app to Vercel: https://cardstock-theta.vercel.app (demo: `/demo.mp4`).
- Pushed the public repo: https://github.com/David-glitc/stockdrop.
- Produced a 58 s launch film (1920×1080, 30 fps) with local Kokoro voiceover, an original score and SFX, real UI captures and onchain card art: `/demo.mp4`.

## Nov 30, 2026 (planned)

- Record the 75-second demo.
- Open the testnet to the first cohort via gift links.
- Publish the first daily metrics post.

## Dec 1–4, 2026 (planned)

- Seed 50+ cards through gift links; publish onchain counts daily.
- Tune the treasury cadence; add referral attribution.
- Submit the form by Dec 5, 11:59pm EST.

## Verify

```bash
forge test
cast call 0x2641CB431D04A2Da62C9674D930d04b0580b0723 "totalMinted()(uint256)" --rpc-url https://sepolia.base.org
cast call 0x2641CB431D04A2Da62C9674D930d04b0580b0723 "tokenURI(uint256)(string)" 1 --rpc-url https://sepolia.base.org
curl https://cardstock-theta.vercel.app/api/metrics
```