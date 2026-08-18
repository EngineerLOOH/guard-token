/**
 * distribute-tokens.ts — Distributes GUARD tokens to allocation wallets.
 *
 * Uses the allocation breakdown from the presale page.
 *
 * Usage:
 *   npx tsx scripts/distribute-tokens.ts
 *
 * Prerequisites:
 *   1. Token mint created (create-token.ts)
 *   2. All allocation wallet keypairs generated and placed in keys/
 *   3. Mint authority still held by deployer
 */

import "dotenv/config";
import {
  getOrCreateAssociatedTokenAccount,
  transfer,
  getAccount,
} from "@solana/spl-token";
import { Connection, clusterApiUrl, Keypair, PublicKey } from "@solana/web3.js";
import path from "node:path";
import fs from "node:fs";

// ── Config ──────────────────────────────────────────────────────────────────

const CLUSTER = (process.env.SOLANA_CLUSTER || "devnet") as "devnet" | "mainnet-beta";
const RPC_URL =
  CLUSTER === "mainnet-beta"
    ? process.env.SOLANA_RPC_MAINNET || clusterApiUrl("mainnet-beta")
    : process.env.SOLANA_RPC_DEVNET || clusterApiUrl("devnet");

const DECIMALS = 9;
const TOTAL_SUPPLY = 1_000_000_000n;

// Allocation breakdown (from presale page)
interface Allocation {
  name: string;
  keypairFile: string;
  /** Exact allocation in token base units, computed in BigInt (no float rounding). */
  amount: bigint;
}

const ALLOCATIONS: Allocation[] = [
  { name: "Presale (PinkSale)",      keypairFile: "presale.json",       amount: 0n },
  { name: "Launch Liquidity",        keypairFile: "liquidity.json",     amount: 0n },
  { name: "Team (3 founders)",       keypairFile: "team.json",          amount: 0n },
  { name: "CEX Reserve",             keypairFile: "cex-reserve.json",   amount: 0n },
  { name: "Product Development",     keypairFile: "development.json",   amount: 0n },
  { name: "Treasury & Operations",   keypairFile: "treasury.json",      amount: 0n },
  { name: "Marketing & Community",   keypairFile: "marketing.json",     amount: 0n },
];

// Percentage breakdown — single source of truth, mirrored from the README
// and `presale-parameters.md`. Sum is exactly 100%.
const ALLOCATION_PERCENTAGES: Record<string, number> = {
  "presale.json":      50,
  "liquidity.json":    11.875,
  "team.json":         15,
  "cex-reserve.json":  7.5,
  "development.json":  5,
  "treasury.json":     5,
  "marketing.json":    5.625,
};

// Pre-compute raw amounts in BigInt (no float loss). We use basis points
// (percentage * 100) so 5.625% becomes 562.5 bps — but for accuracy we
// multiply by 1e6 so 5.625 becomes 5_625_000 (6 decimal micro-percent).
const ONE_TOKEN = BigInt(10 ** DECIMALS);
const BPS_DENOM = 1_000_000n; // 6 decimal micro-percent
for (const a of ALLOCATIONS) {
  const pctPct = ALLOCATION_PERCENTAGES[a.keypairFile];
  if (pctPct === undefined) {
    throw new Error(`Allocation for ${a.keypairFile} missing from ALLOCATION_PERCENTAGES`);
  }
  // amount (raw, with decimals) = TOTAL_SUPPLY * pctPct * ONE_TOKEN / 100 / BPS_DENOM
  // i.e. TOTAL_SUPPLY * pctPct * ONE_TOKEN / (100 * BPS_DENOM)
  // We do the *100 separately so the math stays in BigInt.
  const pctNumerator = BigInt(Math.round(pctPct * 1_000_000)); // 5.625 → 5_625_000
  const pctDenominator = 100n * BPS_DENOM; // 100_000_000
  a.amount = (TOTAL_SUPPLY * pctNumerator * ONE_TOKEN) / pctDenominator;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function loadKeypair(filePath: string): Keypair {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Keypair not found: ${filePath}. Generate all allocation wallets first.`);
  }
  const secretKey = Uint8Array.from(JSON.parse(fs.readFileSync(filePath, "utf-8")));
  return Keypair.fromSecretKey(secretKey);
}

function loadAddresses(): { mint: string } {
  const addrPath = path.resolve("./addresses.json");
  return JSON.parse(fs.readFileSync(addrPath, "utf-8"));
}

function formatAmount(raw: bigint): string {
  const divisor = BigInt(10 ** DECIMALS);
  const whole = raw / divisor;
  const frac = raw % divisor;
  return `${whole}.${frac.toString().padStart(DECIMALS, "0")}`;
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`🌐 Cluster: ${CLUSTER}`);
  console.log(`🔗 RPC:     ${RPC_URL}\n`);

  // DRY_RUN=1 prints intended transfers and exits without submitting any
  // transactions. Intended for pre-mainnet rehearsals and CI smoke checks.
  const dryRun = process.env.DRY_RUN === "1" || process.env.DRY_RUN === "true";
  if (dryRun) {
    console.log("🧪 DRY_RUN=1 — no transactions will be submitted.\n");
  }

  const addresses = loadAddresses();
  const connection = new Connection(RPC_URL, "confirmed");
  const mint = new PublicKey(addresses.mint);

  // Load deployer (source of tokens)
  const keysDir = path.resolve("./keys");
  const deployer = loadKeypair(
    path.resolve(process.env.DEPLOYER_KEYPAIR_PATH || path.join(keysDir, "deployer.json"))
  );
  console.log(`👤 Deployer: ${deployer.publicKey.toBase58()}`);

  // Get deployer's token account
  const deployerTokenAccount = await getOrCreateAssociatedTokenAccount(
    connection,
    deployer,
    mint,
    deployer.publicKey
  );

  const deployerBalance = await getAccount(connection, deployerTokenAccount.address);
  console.log(`💰 Deployer balance: ${formatAmount(deployerBalance.amount)} GUARD\n`);

  // ── Distribute ──────────────────────────────────────────────────────────

  console.log("=".repeat(70));
  console.log(dryRun ? "📋 TOKEN DISTRIBUTION (DRY RUN)" : "📦 TOKEN DISTRIBUTION");
  console.log("=".repeat(70));

  let totalDistributed = 0n;

  for (const alloc of ALLOCATIONS) {
    const walletPath = path.join(keysDir, alloc.keypairFile);

    if (!fs.existsSync(walletPath)) {
      console.log(`\n⚠️  SKIPPED: ${alloc.name} — keypair not found at ${walletPath}`);
      continue;
    }

    const wallet = loadKeypair(walletPath);
    const pct = ALLOCATION_PERCENTAGES[alloc.keypairFile] ?? 0;
    console.log(`\n📋 ${alloc.name} (${pct}%)`);
    console.log(`   Wallet: ${wallet.publicKey.toBase58()}`);
    console.log(`   Amount: ${formatAmount(alloc.amount)} GUARD`);

    // DRY_RUN: print the intended transfer and skip.
    if (dryRun) {
      console.log(`   🧪 DRY_RUN — would transfer (no tx submitted)`);
      totalDistributed += alloc.amount;
      continue;
    }

    // Create ATA for recipient
    const recipientATA = await getOrCreateAssociatedTokenAccount(
      connection,
      deployer,
      mint,
      wallet.publicKey
    );

    // Transfer
    const sig = await transfer(
      connection,
      deployer,
      deployerTokenAccount.address,
      recipientATA.address,
      deployer,
      alloc.amount
    );

    console.log(`   ✅ Sent! Tx: ${sig}`);
    totalDistributed += alloc.amount;

    // Small delay to avoid rate limiting
    await new Promise((r) => setTimeout(r, 500));
  }

  // ── Verify ──────────────────────────────────────────────────────────────

  const expectedRemaining = TOTAL_SUPPLY * ONE_TOKEN - totalDistributed;
  console.log("\n" + "=".repeat(70));
  console.log(dryRun ? "📋 DRY-RUN SUMMARY" : "📊 DISTRIBUTION SUMMARY");
  console.log("=".repeat(70));
  console.log(`   Total distributed: ${formatAmount(totalDistributed)} GUARD`);
  console.log(`   Expected remaining in deployer: ${formatAmount(expectedRemaining)} GUARD`);

  if (!dryRun) {
    const remainingBalance = await getAccount(connection, deployerTokenAccount.address);
    console.log(`   Actual remaining in deployer: ${formatAmount(remainingBalance.amount)} GUARD`);
    if (remainingBalance.amount !== expectedRemaining) {
      console.warn(
        `   ⚠️  Expected remaining: ${formatAmount(expectedRemaining)} — MISMATCH!`
      );
    }
  } else {
    console.log(`   (Actual balance not read — DRY_RUN mode)`);
  }

  console.log(
    dryRun
      ? "\n💡 DRY_RUN complete. Re-run without DRY_RUN to execute."
      : "\n💡 Next step: run 'npm run revoke' to revoke mint authority."
  );
}

main().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
