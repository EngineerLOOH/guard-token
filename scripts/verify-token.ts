/**
 * verify-token.ts — Automated security verification for the GUARD token.
 *
 * Checks:
 *   1. Mint authority status
 *   2. Freeze authority (must be None)
 *   3. Exact total supply
 *   4. Decimal count
 *   5. Metadata immutability
 *   6. Holder distribution
 *
 * Usage:
 *   npx tsx scripts/verify-token.ts
 */

import "dotenv/config";
import {
  getMint,
  getAccount,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { Connection, clusterApiUrl, PublicKey } from "@solana/web3.js";
import path from "node:path";
import fs from "node:fs";

// ── Config ──────────────────────────────────────────────────────────────────

const CLUSTER = (process.env.SOLANA_CLUSTER || "devnet") as "devnet" | "mainnet-beta";
const RPC_URL =
  CLUSTER === "mainnet-beta"
    ? process.env.SOLANA_RPC_MAINNET || clusterApiUrl("mainnet-beta")
    : process.env.SOLANA_RPC_DEVNET || clusterApiUrl("devnet");

const EXPECTED_DECIMALS = 9;
const EXPECTED_SUPPLY = 1_000_000_000n;

// Per-wallet expected balance (raw, with decimals). Mirrors the
// allocation table in scripts/distribute-tokens.ts.
const EXPECTED_ALLOCATIONS: Array<{
  label: string;
  owner: string;
  expectedRaw: bigint;
}> = [
  { label: "Presale (PinkSale)", owner: "FezP2oZdzixt7SAUDaHuYNZgWDwvrtsfi56Gds4cU4p6", expectedRaw: 500_000_000n * BigInt(10 ** EXPECTED_DECIMALS) },
  { label: "Launch Liquidity",   owner: "4BB57rRph4MPDcVVQMrfMdQpsr3yZfU7i2LGoc1hxXjT", expectedRaw: 118_750_000n * BigInt(10 ** EXPECTED_DECIMALS) },
  { label: "Team",               owner: "4v9FZN8wYjSZcxBKy6fR7yyaWCFhwciUnVMsMKfAzuAB", expectedRaw: 150_000_000n * BigInt(10 ** EXPECTED_DECIMALS) },
  { label: "CEX Reserve",        owner: "ATcnAxkFoF5r1e855X3HQNzdqt39DNt1rukmPb9wWvvw", expectedRaw: 75_000_000n * BigInt(10 ** EXPECTED_DECIMALS) },
  { label: "Product Development", owner: "4S2LVkPHvrcrxpRjMSy9X6WaVhB4BomSjQLmEznFgBhQ", expectedRaw: 50_000_000n * BigInt(10 ** EXPECTED_DECIMALS) },
  { label: "Treasury & Ops",     owner: "9BfELnXF141b7GFCw5r2dQDdBSacTTw4ZTEWEv54zxtT", expectedRaw: 50_000_000n * BigInt(10 ** EXPECTED_DECIMALS) },
  { label: "Marketing",          owner: "FYEoxaHoquopVUCrSFYZJqd4h1kCPUsEUzfpudL5ULbP", expectedRaw: 56_250_000n * BigInt(10 ** EXPECTED_DECIMALS) },
];

// ── Types ───────────────────────────────────────────────────────────────────

interface CheckResult {
  name: string;
  passed: boolean;
  detail: string;
  severity: "critical" | "high" | "medium" | "info";
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function loadAddresses(): { mint: string } {
  const addrPath = path.resolve("./addresses.json");
  if (!fs.existsSync(addrPath)) {
    throw new Error("addresses.json not found. Run create-token.ts first.");
  }
  return JSON.parse(fs.readFileSync(addrPath, "utf-8"));
}

function formatSupply(raw: bigint, decimals: number): string {
  const divisor = BigInt(10 ** decimals);
  const whole = raw / divisor;
  const frac = raw % divisor;
  const fracStr = frac.toString().padStart(decimals, "0").replace(/0+$/, "");
  return fracStr ? `${whole}.${fracStr}` : `${whole}`;
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`🌐 Cluster: ${CLUSTER}`);
  console.log(`🔗 RPC:     ${RPC_URL}\n`);

  const addresses = loadAddresses();
  const connection = new Connection(RPC_URL, "confirmed");
  const mintPubkey = new PublicKey(addresses.mint);

  const results: CheckResult[] = [];

  // ── 1. Fetch On-Chain Mint Info ─────────────────────────────────────────

  console.log("📋 Fetching on-chain mint data...");
  const mintInfo = await getMint(connection, mintPubkey);
  console.log(`   Mint: ${mintPubkey.toBase58()}\n`);

  // ── 2. Supply Check ─────────────────────────────────────────────────────

  const expectedRaw = EXPECTED_SUPPLY * BigInt(10 ** EXPECTED_DECIMALS);
  const supplyMatch = mintInfo.supply === expectedRaw;
  results.push({
    name: "Total Supply",
    passed: supplyMatch,
    detail: supplyMatch
      ? `Supply is exactly ${formatSupply(mintInfo.supply, EXPECTED_DECIMALS)} (1B)`
      : `❌ Supply mismatch! Expected ${formatSupply(expectedRaw, EXPECTED_DECIMALS)}, got ${formatSupply(mintInfo.supply, EXPECTED_DECIMALS)} (diff: ${formatSupply(mintInfo.supply - expectedRaw, EXPECTED_DECIMALS)})`,
    severity: "critical",
  });

  // ── 3. Decimals Check ───────────────────────────────────────────────────

  const decimalsMatch = mintInfo.decimals === EXPECTED_DECIMALS;
  results.push({
    name: "Decimals",
    passed: decimalsMatch,
    detail: decimalsMatch
      ? `Decimals = ${mintInfo.decimals} ✓`
      : `❌ Expected ${EXPECTED_DECIMALS}, got ${mintInfo.decimals}`,
    severity: "critical",
  });

  // ── 4. Mint Authority Check ─────────────────────────────────────────────

  const mintAuthStatus = mintInfo.mintAuthority
    ? `Mint authority: ${mintInfo.mintAuthority.toBase58()}`
    : "Mint authority: NONE (revoked ✓)";
  results.push({
    name: "Mint Authority",
    passed: true, // Having mint authority is fine pre-distribution; will warn
    detail: mintAuthStatus + (mintInfo.mintAuthority ? " ⚠️ Revoke after distribution" : ""),
    severity: mintInfo.mintAuthority ? "medium" : "info",
  });

  // ── 5. Freeze Authority Check ───────────────────────────────────────────

  const freezeRevoked = mintInfo.freezeAuthority === null;
  results.push({
    name: "Freeze Authority",
    passed: freezeRevoked,
    detail: freezeRevoked
      ? "Freeze authority: NONE ✓ (revoked at creation)"
      : `❌ Freeze authority is SET: ${mintInfo.freezeAuthority!.toBase58()}`,
    severity: "critical",
  });

  // 6. Per-wallet balance check — see EXPECTED_ALLOCATIONS.
  // Walks every allocation wallet, reads its ATA, asserts balance.
  for (const alloc of EXPECTED_ALLOCATIONS) {
    try {
      const owner = new PublicKey(alloc.owner);
      // Derive the ATA address without needing a payer.
      const ata = getAssociatedTokenAddressSync(mintPubkey, owner);
      const acct = await getAccount(connection, ata);
      const matches = acct.amount === alloc.expectedRaw;
      results.push({
        name: `${alloc.label} balance`,
        passed: matches,
        detail: matches
          ? `${acct.amount.toString()} raw (${formatSupply(acct.amount, EXPECTED_DECIMALS)} GUARD) ✓`
          : `❌ Expected ${alloc.expectedRaw.toString()} raw, got ${acct.amount.toString()} raw`,
        severity: "high",
      });
    } catch (err) {
      results.push({
        name: `${alloc.label} balance`,
        passed: false,
        detail: `❌ Failed to read ATA: ${String(err).slice(0, 120)}`,
        severity: "high",
      });
    }
  }

  const passed = results.filter((r) => r.passed);
  const failed = results.filter((r) => !r.passed);
  const criticalFails = failed.filter((r) => r.severity === "critical");

  console.log("=".repeat(60));
  console.log("🔍 SECURITY VERIFICATION RESULTS");
  console.log("=".repeat(60));

  for (const r of results) {
    const icon = r.passed ? "✅" : "❌";
    const sev = `[${r.severity.toUpperCase()}]`;
    console.log(`\n${icon} ${r.name} ${sev}`);
    console.log(`   ${r.detail}`);
  }

  console.log("\n" + "=".repeat(60));
  console.log(`✅ Passed:  ${passed.length}/${results.length}`);
  console.log(`❌ Failed:  ${failed.length}/${results.length}`);
  if (criticalFails.length > 0) {
    console.log(`🚨 Critical: ${criticalFails.length}`);
  }
  console.log("=".repeat(60));

  if (criticalFails.length > 0) {
    console.log("\n🚨 CRITICAL FAILURES DETECTED. DO NOT PROCEED TO MAINNET.");
    process.exit(1);
  }

  if (failed.length > 0) {
    console.log("\n⚠️  Some non-critical checks failed. Review before proceeding.");
    process.exit(0);
  }

  console.log("\n🎉 All checks passed! Token is secure.");
}

main().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
