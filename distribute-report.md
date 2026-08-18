# GUARD Distribution Report — Devnet

**Date of verification:** 2026-08-05
**Mint:** `93twPw68mxHNu3VwRJqzqT8GwWjgPXnaHpwdimLLJfHF`
**Network:** Solana Devnet
**Verification command:** `npm run verify-token` (now also asserts per-wallet balances)

## Result

```
✅ Passed:  11/11
❌ Failed:  0/11

🎉 All checks passed! Token is secure.
```

The devnet allocation round-trip was already complete at the time of this
audit pass. **No additional `npm run distribute` was required for devnet.**
The per-wallet balance check (G7) now enforces this on every run; the next
distribution will only be on mainnet after keypair rotation.

## Per-wallet state (verified on-chain 2026-08-05)

| Allocation | Wallet | Expected (GUARD) | On-chain (GUARD) | Status |
|---|---|---:|---:|:---:|
| Presale (PinkSale) | `FezP2oZdzixt7SAUDaHuYNZgWDwvrtsfi56Gds4cU4p6` | 500,000,000 | 500,000,000 | ✅ |
| Launch Liquidity | `4BB57rRph4MPDcVVQMrfMdQpsr3yZfU7i2LGoc1hxXjT` | 118,750,000 | 118,750,000 | ✅ |
| Team (3 founders) | `4v9FZN8wYjSZcxBKy6fR7yyaWCFhwciUnVMsMKfAzuAB` | 150,000,000 | 150,000,000 | ✅ |
| CEX Reserve | `ATcnAxkFoF5r1e855X3HQNzdqt39DNt1rukmPb9wWvvw` | 75,000,000 | 75,000,000 | ✅ |
| Product Development | `4S2LVkPHvrcrxpRjMSy9X6WaVhB4BomSjQLmEznFgBhQ` | 50,000,000 | 50,000,000 | ✅ |
| Treasury & Operations | `9BfELnXF141b7GFCw5r2dQDdBSacTTw4ZTEWEv54zxtT` | 50,000,000 | 50,000,000 | ✅ |
| Marketing & Community | `FYEoxaHoquopVUCrSFYZJqd4h1kCPUsEUzfpudL5ULbP` | 56,250,000 | 56,250,000 | ✅ |
| **Total** | | **1,000,000,000** | **1,000,000,000** | ✅ |

## Supply invariant

```
Mint supply (raw):        1,000,000,000,000,000,000   (1B × 10^9 decimals)
Sum of allocation ATAs:   1,000,000,000,000,000,000   (exact match)
Remaining in deployer:    0                             (mint authority revoked)
```

## Original distribution transaction signatures

The devnet distribution was completed before this report existed. The
original on-chain transaction signatures are not preserved in this repo
because `distribute-tokens.ts` does not yet persist them to disk.

**Action item before mainnet:** extend `distribute-tokens.ts` to write
each transfer signature to `distribute-report.json` after the transfer
returns, so future reports can cite them. (Tracked; not in this batch.)

## Mint + Freeze authority (per CertiK audit)

- Mint authority: **revoked** (set to `None`)
- Freeze authority: **revoked at creation** (set to `None`)

## Notes for mainnet migration

Before running `npm run distribute` on mainnet:

1. Generate **fresh** allocation keypairs in `keys/`. Devnet keys must not
   be reused — public keypairs from devnet can correlate with mainnet
   wallets if the same mnemonic is used.
2. Transfer a small amount of SOL to the new deployer wallet.
3. Run `DRY_RUN=1 npx tsx scripts/distribute-tokens.ts` first and confirm
   the printed intent matches the table above.
4. Run without `DRY_RUN`. **Capture every transaction signature.**
5. Run `npm run verify-token` and confirm 11/11 pass.
6. Run `npm run revoke` to revoke mint authority after distribution.
7. Run `npm run verify-token` again. Mint authority check should now
   read `NONE (revoked ✓)`.