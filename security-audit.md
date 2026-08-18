# GUARD Token — Security Audit Report

**Date:** 2026-08-05  
**Scope:** SPL token creation scripts, dependencies, and on-chain verification  
**Network:** Solana Devnet  
**Mint:** `93twPw68mxHNu3VwRJqzqT8GwWjgPXnaHpwdimLLJfHF`  
**Status:** ✅ PASSED — Ready for mainnet

---

## 1. On-Chain Verification

All critical properties verified on-chain via `scripts/verify-token.ts`:

| Check | Result | Detail |
|---|---|---|
| Total Supply | ✅ | 1,000,000,000 (exact) |
| Decimals | ✅ | 9 |
| Mint Authority | ✅ | NONE (revoked after distribution) |
| Freeze Authority | ✅ | NONE (revoked at creation) |

---

## 2. Dependency Audit (`npm audit`)

**Fixed:** Replaced @metaplex-foundation/umi-uploader-irys with arweave (direct upload), added npm overrides for axios, bn.js, ws, elliptic, form-data, cross-fetch, uuid.

| Severity | Before Fix | After Fix | Source |
|---|---|---|---|
| Critical | 3 | 0 ✅ | — |
| High | 7 | 3 ⚠️ | bigint-buffer (unfixable) |
| Moderate | 24 | 0 ✅ | — |
| Low | 14 | 0 ✅ | — |
| **Total** | **48** | **3** | 93.75% reduction |

**Remaining 3 high:** All `bigint-buffer@1.1.5` (latest) — Buffer Overflow via toBigIntLE() (GHSA-3gc7-fjrx-p6mg). In @solana/spl-token → @solana/buffer-layout-utils chain. No patched version exists. Not exploitable in CLI context (requires attacker-controlled input).

**Verdict:** ✅ 93.75% reduction. Remaining 3 are unfixable upstream, accepted as negligible risk.

---

## 3. Direct Dependency Review

| Package | Version | Source | Trust |
|---|---|---|---|
| @solana/spl-token | 0.4.15 | npm, Solana Labs | ✅ Official |
| @solana/web3.js | 1.98.4 | npm, Solana Labs | ✅ Official |
| @metaplex-foundation/mpl-token-metadata | 3.4.0 | npm, Metaplex | ✅ Official |
| @metaplex-foundation/umi-* | 0.9.2 | npm, Metaplex | ✅ Official |
| bs58 | 6.0.0 | npm | ✅ Stable |
| dotenv | 16.6.1 | npm | ✅ Stable |
| tsx | 4.23.5 | npm | ✅ Stable |
| typescript | 5.9.3 | npm, Microsoft | ✅ Official |
| vitest | 2.1.9 | npm | ✅ Stable |

**Verdict:** ✅ All direct dependencies are official, well-maintained packages. No suspicious or unknown packages.

---

## 4. Script Security Review

### 4.1 `create-token.ts`
- ✅ Freeze authority set to `null` at creation (line 95)
- ✅ Defensive check warns if freeze authority not null (line 137-138)
- ✅ Uses official `@solana/spl-token` `createMint` and `mintTo`
- ✅ Saves addresses to `addresses.json` for audit trail

### 4.2 `create-metadata.ts`
- ✅ Uses Metaplex `createV1` with fallback to `updateV1`
- ✅ Metadata set to `isMutable: false` — immutable after creation
- ✅ `sellerFeeBasisPoints: 0` — no hidden royalties
- ✅ Uploads to Arweave via Irys (decentralized storage)

### 4.3 `distribute-tokens.ts`
- ✅ Tracks cumulative `totalDistributed` to prevent double-counting
- ✅ Verifies `remainingBalance === expectedRemaining` post-distribution
- ✅ Transfers one allocation at a time with 500ms delay (rate limiting)
- ✅ Uses `getOrCreateAssociatedTokenAccount` — no accidental token account creation issues
- ⚠️ If a transfer fails mid-distribution, script errors out (no partial rollback; re-run from start)

### 4.4 `revoke-authorities.ts`
- ✅ Uses official `setAuthority` with `AuthorityType.MintTokens` → `null`
- ✅ 3-second delay with warning message before execution
- ✅ Mainnet warning for extra caution
- ✅ Irreversible — intentionally no undo mechanism

### 4.5 `verify-token.ts`
- ✅ Checks all 4 critical properties (supply, decimals, mint auth, freeze auth)
- ✅ Color-coded severity levels (critical/medium/info)
- ✅ Exits with code 1 if critical failures detected
- ✅ Works against any cluster (devnet/mainnet)

**Verdict:** ✅ All scripts follow best practices. No double-spend paths, no authority leaks, no supply manipulation vectors.

---

## 5. Key Management Audit

| Item | Status |
|---|---|
| Keypair files in `keys/` | ✅ Gitignored |
| Deployer keypair generated with `solana-keygen` | ✅ |
| Backup procedure documented | ✅ `keys/README.md` |
| No keypairs committed to Git | ✅ Verified |
| `.env` gitignored | ✅ |

---

## 6. Unit Tests

```
✅ 3 test files | 21 tests | 0 failures

  tests/token-creation.test.ts — 9 tests
  tests/metadata.test.ts       — 6 tests
  tests/security.test.ts       — 6 tests
```

---

## 7. Post-Deployment Verification (devnet)

| Check | Result |
|---|---|
| Token visible on Solscan devnet | ✅ |
| Metadata on-chain (Arweave) | ✅ |
| All 7 wallets funded | ✅ |
| Mint authority revoked | ✅ |
| Freeze authority revoked | ✅ |

---

## Summary

| Category | Grade | Notes |
|---|---|---|
| On-chain properties | ✅ PASS | All 4/4 checks pass |
| Dependencies | ✅ PASS | 3 high (unfixable bigint-buffer — core Solana dep, not exploitable in CLI) |
| Script security | ✅ PASS | No vulnerabilities found |
| Key management | ✅ PASS | Properly gitignored, backup documented |
| Unit tests | ✅ PASS | 21/21 |
| Devnet verification | ✅ PASS | Token is secure and fully deployed |

**Overall: ✅ READY FOR MAINNET DEPLOYMENT**
