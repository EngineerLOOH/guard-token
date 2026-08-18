# PinkSale + PinkLock Signer Multisig Holders

**Authority:** This file lists the signers for the multisigs that custody:
- The 150M GUARD team allocation (3 × 50M per founder)
- The 118.75M GUARD LP allocation
- Any post-distribution recovery operations

**Why a multisig:** The deployer keypair is a single point of compromise. Once the
mint authority is revoked (already done on devnet), the remaining on-chain
operations only require signer control over the allocation wallets — but a
single-signer custody of 268M+ GUARD is unacceptable for a public token.

**Recommended setup:** Squads multisig (squads.so) on Solana. Threshold 2-of-3 for
each founder's vesting stream, 2-of-3 for the LP and recovery wallets.

---

## PinkLock Vesting Signers (Team)

Each founder's 50M GUARD is held in a separate PinkLock vesting stream.

| Stream | Amount | Signers | Threshold |
|---|---|---|---|
| Founder 1 stream | 50,000,000 GUARD | TBD, TBD, TBD | 2 / 3 |
| Founder 2 stream | 50,000,000 GUARD | TBD, TBD, TBD | 2 / 3 |
| Founder 3 stream | 50,000,000 GUARD | TBD, TBD, TBD | 2 / 3 |

**PinkLock operationally:** Once the PinkLock stream is created, founders claim
their own vested tranche by signing with the multisig — no third-party claim
required. Missed cycles accumulate and remain claimable.

## LP and Recovery Signers

| Wallet | Amount | Signers | Threshold |
|---|---|---|---|
| LP creation / lock | 118,750,000 GUARD | TBD, TBD, TBD | 2 / 3 |
| Treasury | 50,000,000 GUARD | TBD, TBD, TBD | 2 / 3 |
| Marketing | 56,250,000 GUARD | TBD, TBD, TBD | 2 / 3 |

---

## Action Items Before Mainnet

- [ ] **Signers confirmed** — fill in the TBDs above with real public keys once
      the three multisig members agree on participation.
- [ ] **Squads deployed** — create the Squads instances via
      `app.squads.so`, export the multisig PDA public keys into
      `keys/multisigs/*.json` (gitignored).
- [ ] **Distribute-tokens.ts updated** — replace `keys/{team,liquidity,marketing}.json`
      destinations with the new multisig addresses.
- [ ] **Dry-run on devnet** — `DRY_RUN=1 npm run distribute` against devnet
      to confirm the script targets the multisig addresses correctly.
- [ ] **Operational runbook** — document the post-launch claim + LP-creation
      procedure in `presale/operations-runbook.md` (not yet created).