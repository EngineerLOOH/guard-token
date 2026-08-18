# LP Creation & Lock Procedure

## Overview

This is the **post-presale** operation. Once PinkSale presale closes, GUARD/USDC
liquidity is deployed on Raydium and locked for 12 months.

The procedure is split into 4 sequential steps. Each step has a **designated
signer multisig** (Squads) so that no single key ever controls the LP, the
GUARD side, or the USDC side unaided.

## Wallets involved

| Role | Address (devnet → mainnet) | Signers | Purpose |
|---|---|---|---|
| **LP_OWNER** | Squads multisig (TBD mainnet) | 3-of-5 (TBD) | Creates and owns the Raydium LP position |
| **LP_LOCKER** | Squads multisig (TBD mainnet) | 3-of-5 (TBD) | Locks the LP NFT for 12 months via Streamflow |
| **GUARD_LP_SOURCE** | `4BB57rRph4MPDcVVQMrfMdQpsr3yZfU7i2LGoc1hxXjT` (devnet) | n/a — receives 118.75M GUARD at distribution | Provides the GUARD side of the pair |
| **USDC_TREASURY** | Squads multisig (TBD mainnet) | 3-of-5 (TBD) | Provides the USDC side of the pair |

> **Why multisigs for both LP_OWNER and LP_LOCKER?** A single-signer LP
> wallet is the #1 post-launch rug-pull vector. A second multisig for the
> locker ensures that even if LP_OWNER is compromised, the locked LP
> tokens can't be redeemed early.

## Step 1 — Funding (within 24h of presale close)

PinkSale ends the presale and credits the GUARD sale proceeds to the
PinkSale presale wallet (`FezP2oZdzixt7SAUDaHuYNZgWDwvrtsfi56Gds4cU4p6`).

PinkSale's auto-liquidity path deposits a portion of the raised USDC + the
matching GUARD into Raydium automatically (PinkSale parameter:
`liquidityPercent: 100`). This document covers the **fallback manual path**
if PinkSale's auto-LP fails or for the additional 118.75M GUARD that lives
in `GUARD_LP_SOURCE`.

## Step 2 — Create LP (manual path)

**Who:** LP_OWNER multisig signer.
**Where:** https://raydium.io/liquidity/create/

Inputs:
- Base token: GUARD (mint `93twPw68mxHNu3VwRJqzqT8GwWjgPXnaHpwdimLLJfHF`)
- Quote token: USDC (mainnet USDC: `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`)
- Amount GUARD: 118.75M (from `GUARD_LP_SOURCE` ATA, owned by LP_OWNER)
- Amount USDC: matched 1:1 (from `USDC_TREASURY`)
- Initial price: $0.001 / GUARD (matches PinkSale presale price)
- Price range: full-range (Raydium v2 constant product, no CLMM concentration)

Sign the transaction with the **LP_OWNER** multisig.

Save:
- Transaction signature (broadcast on-chain)
- LP token mint address (the receipt NFT, NOT the SOL-wrapped LP token)
- LP token account address (owned by LP_OWNER)

## Step 3 — Lock the LP NFT

**Who:** LP_LOCKER multisig signer.
**Where:** https://app.streamflow.finance/locking (or Bonfida equivalent)

Inputs:
- LP token mint address (from Step 2)
- LP token account address (from Step 2)
- Lock duration: 12 months (365 days, or 31,536,000 seconds)
- Beneficiary: LP_OWNER multisig (so the LP can be claimed back after the lock)

Sign with LP_LOCKER. The Streamflow program takes custody of the LP NFT;
LP_OWNER cannot withdraw before the unlock slot.

Verify on-chain via Streamflow UI: confirm the lock transaction is
**immutable** (no early-unlock path) and **time-locked** (unlock timestamp
= TGE + 365 days).

## Step 4 — Announce and monitor

- Post the LP creation tx signature on social channels.
- Post the LP lock tx signature.
- Submit to DexScreener, CoinGecko, CoinMarketCap.
- Add the LP mint address to `Source code/docs/LAUNCH.md` post-launch.
- Run `npm run verify-token` against mainnet (will check MintAuth=Frozen +
  FreezeAuth=None; per-wallet balance check confirms 118.75M landed at
  LP_OWNER before the Streamflow lock).

## Failure modes

| Failure | Recovery |
|---|---|
| PinkSale auto-LP creates at wrong price | Skip Step 2's manual path; rely on PinkSale auto-LP; cancel the LP_OWNER multisig transaction. |
| LP_OWNER transaction fails mid-flight | Retry with bumped priority fee. USDC and GUARD remain in their respective treasuries. |
| LP_LOCKER streamflow lock fails | Lock manually via Bonfida instead. Both are CertiK-audited. |
| Streamflow paused | Use Bonfida exclusively. Bonfida's liquidity lock is the historical Solana standard. |

## Pre-launch checklist (before Aug 20)

- [ ] `LP_OWNER` Squads multisig deployed on mainnet with 3-of-5 signers
- [ ] `LP_LOCKER` Squads multisig deployed on mainnet with 3-of-5 signers
      (different signers than LP_OWNER's wallet — separation of concerns)
- [ ] `USDC_TREASURY` Squads multisig deployed on mainnet, pre-funded with
      the matching USDC amount (~118.75k USDC at hard cap)
- [ ] All 3 multisig signer sets documented in
      `pinksale-multisig-holders.md`
- [ ] Signer rotation procedure documented (what happens if a signer
      loses their key)
- [ ] Streamflow UI tested with devnet LP creation → lock → unlock cycle
- [ ] LP-creation runbook dry-run performed on devnet end-to-end