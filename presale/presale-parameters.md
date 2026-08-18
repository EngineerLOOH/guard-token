# Presale Parameters — GUARD Token (PinkSale)

## Overview
- **Platform:** PinkSale (pinksale.finance)
- **Chain:** Solana
- **Token:** GUARD (Classic SPL)
- **Total Supply:** 1,000,000,000

## Presale Allocation
- **Tokens for Presale:** 500,000,000 GUARD (50% of supply)
- **Presale Price:** $0.001 per GUARD
- **Accepted Currencies:** USDC, SOL
- **PinkSale Fee:** 5% of raised funds

## Caps
- **Soft Cap:** 250,000 USDC (250M GUARD sold)
- **Hard Cap:** 500,000 USDC (500M GUARD sold)
- **Min Buy:** TBD (set in PinkSale config)
- **Max Buy per Wallet:** TBD (set in PinkSale config)

## Presale Buyer Vesting (handled by PinkSale)
- **TGE Unlock:** 20% at Token Generation Event
- **Monthly Unlock:** 10% per month for 8 months
- **Full Unlock:** Month 9 (8 months after TGE)

| Period | Release | Cumulative |
|---|---|---|
| **TGE (Day 0)** | 20% | 20% |
| **Month 1** | 10% | 30% |
| **Month 2** | 10% | 40% |
| **Month 3** | 10% | 50% |
| **Month 4** | 10% | 60% |
| **Month 5** | 10% | 70% |
| **Month 6** | 10% | 80% |
| **Month 7** | 10% | 90% |
| **Month 8** | 10% | 100% |

- **PinkSale Parameters:** TGE 20%, Cycle 30 days, Cycle Release 10%
- **Mechanism:** Send 500M GUARD to PinkSale presale wallet. PinkSale handles ALL claiming, vesting, and distribution. Presale buyers log into PinkSale's claim page to claim tokens when each tranche unlocks.

## Team Vesting (PinkLock — final choice)
- **Allocation:** 150,000,000 GUARD (15%) — 50M per founder × 3 founders
- **Lock/Cliff:** 12 months (0% released in first 12 months)
- **Linear Vest:** 24 months (months 13–36, ≈4.17% per month)
- **PinkLock Parameters:** TGE Date = listing + 12mo, TGE 0%, Cycle 30 days, Cycle Release 4.17%
- **Mechanism:** 3 × PinkSale PinkLock vesting contracts (CertiK-audited). Founders manually click "Unlock" on PinkLock when each cycle ends. Missed cycles accumulate — claimable in one transaction later.
- **Multisig holders (Squads):** TBD — populate before mainnet deploy. The team.json keypair should be transferred to a 2-of-3 Squads multisig so no single founder can claim unilaterally.
- **Earlier Streamflow reference removed:** A prior draft mentioned Streamflow auto-release; that has been deliberately abandoned in favour of PinkLock. Single source of truth.

## Liquidity
- **LP Allocation:** 118,750,000 GUARD (11.875%)
- **Hard cap scenario:** 118,750 USDC paired with 118.75M GUARD
- **Soft cap scenario:** 59,375 USDC paired with 59.375M GUARD
- **LP Pair:** GUARD/USDC on Raydium
- **LP Lock:** 12 months — locked manually on Raydium after LP creation
- **Process:** Manual — create LP position on Raydium after presale ends, then lock

## Timeline
- **Presale Start:** August 20, 2026
- **Presale End:** TBD (set in PinkSale config)
- **TGE + LP Launch:** Within 24–48 hours after presale ends
- **Trading Starts:** Immediately after LP is live on Raydium

## Post-Presale
- Unsold tokens (if any): Return to Treasury
- LP tokens locked: Verify and announce lock transaction on Raydium
- Team tokens: 12-month PinkLock → 24-month linear vest via PinkLock (3 streams, manual claim by founder)
