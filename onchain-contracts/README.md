# On-Chain Contracts

**Status:** This directory is intentionally empty.

GUARD is a **classic SPL token**. There is no custom on-chain program:
- No Anchor / native Solana program
- No program-derived addresses (PDAs)
- No bespoke transfer-hook or token-2022 extension logic
- Authority revocation is performed through the standard SPL program
  (`setAuthority`) — see `scripts/revoke-authorities.ts`.

The previous `programs/` directory existed as a stub but served no purpose
and was confusing (suggested an Anchor project that doesn't exist). It has
been renamed to `onchain-contracts/` so that any future custom contract
work has a clear home, while today the only on-chain artefacts are:

- The SPL mint (created by `scripts/create-token.ts`)
- The Metaplex metadata PDA (created by `scripts/create-metadata.ts`)
- The associated token accounts (created on-demand by `scripts/distribute-tokens.ts`)