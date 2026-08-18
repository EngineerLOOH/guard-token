/**
 * create-token.ts — Creates the GUARD SPL token mint and mints the full supply.
 *
 * Usage:
 *   npx tsx scripts/create-token.ts
 *
 * Environment:
 *   SOLANA_CLUSTER=devnet|mainnet  (default: devnet)
 *   DEPLOYER_KEYPAIR_PATH          (default: ./keys/deployer.json)
 */

import "dotenv/config";
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  getMint,
} from "@solana/spl-token";
import {
  Connection,
  Keypair,
  clusterApiUrl,
  PublicKey,
} from "@solana/web3.js";
import fs from "node:fs";
import path from "node:path";

// ── Config ──────────────────────────────────────────────────────────────────

const CLUSTER = (process.env.SOLANA_CLUSTER || "devnet") as "devnet" | "mainnet-beta";
const RPC_URL =
  CLUSTER === "mainnet-beta"
    ? process.env.SOLANA_RPC_MAINNET || clusterApiUrl("mainnet-beta")
    : process.env.SOLANA_RPC_DEVNET || clusterApiUrl("devnet");
const DECIMALS = parseInt(process.env.TOKEN_DECIMALS || "9", 10);
const TOTAL_SUPPLY = BigInt(process.env.TOKEN_SUPPLY || "1000000000");

const KEYPAIR_PATH = path.resolve(
  process.env.DEPLOYER_KEYPAIR_PATH || "./keys/deployer.json"
);

// ── Helpers ─────────────────────────────────────────────────────────────────

function loadKeypair(filePath: string): Keypair {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Keypair not found at ${filePath}. Generate one first:\n` +
        `  solana-keygen new --outfile ${filePath}`
    );
  }
  const secretKey = Uint8Array.from(JSON.parse(fs.readFileSync(filePath, "utf-8")));
  return Keypair.fromSecretKey(secretKey);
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
  console.log(`🌐 Cluster:  ${CLUSTER}`);
  console.log(`🔗 RPC:      ${RPC_URL}`);
  console.log(`🔑 Keypair:  ${KEYPAIR_PATH}`);
  console.log("");

  const connection = new Connection(RPC_URL, "confirmed");
  const payer = loadKeypair(KEYPAIR_PATH);

  console.log(`👤 Deployer: ${payer.publicKey.toBase58()}`);

  // Check balance
  const balance = await connection.getBalance(payer.publicKey);
  const solBalance = balance / 1e9;
  console.log(`💰 Balance:  ${solBalance.toFixed(4)} SOL`);

  if (CLUSTER === "mainnet-beta" && solBalance < 0.05) {
    throw new Error("Insufficient SOL for mainnet deployment. Need at least 0.05 SOL.");
  }
  if (CLUSTER === "devnet" && solBalance < 1) {
    console.warn("⚠️  Low devnet balance. Airdrop if needed: solana airdrop 2");
  }

  // ── Create Mint ─────────────────────────────────────────────────────────

  console.log("\n📋 Creating token mint...");
  const mint = await createMint(
    connection,
    payer,
    payer.publicKey,     // mint authority
    null,                // freeze authority — NONE (revoked at creation)
    DECIMALS
  );
  console.log(`✅ Mint created: ${mint.toBase58()}`);

  // ── Create Associated Token Account ─────────────────────────────────────

  console.log("\n📋 Creating associated token account...");
  const tokenAccount = await getOrCreateAssociatedTokenAccount(
    connection,
    payer,
    mint,
    payer.publicKey
  );
  console.log(`✅ Token account: ${tokenAccount.address.toBase58()}`);

  // ── Mint Full Supply ────────────────────────────────────────────────────

  const mintAmount = TOTAL_SUPPLY * BigInt(10 ** DECIMALS);
  console.log(
    `\n📋 Minting ${TOTAL_SUPPLY.toString()} tokens (raw: ${mintAmount.toString()})...`
  );

  const mintSig = await mintTo(
    connection,
    payer,
    mint,
    tokenAccount.address,
    payer,
    mintAmount
  );
  console.log(`✅ Minted! Tx: ${mintSig}`);

  // ── Verify ──────────────────────────────────────────────────────────────

  console.log("\n📋 Verifying on-chain state...");
  const mintInfo = await getMint(connection, mint);
  console.log(`   Supply:       ${formatSupply(mintInfo.supply, DECIMALS)}`);
  console.log(`   Decimals:     ${mintInfo.decimals}`);
  console.log(`   Mint Auth:    ${mintInfo.mintAuthority?.toBase58() || "NONE (revoked)"}`);
  console.log(`   Freeze Auth:  ${mintInfo.freezeAuthority?.toBase58() || "NONE ✓"}`);

  if (mintInfo.freezeAuthority !== null) {
    console.warn("⚠️  Freeze authority is NOT revoked! This should be null.");
  }

  // ── Save Addresses ──────────────────────────────────────────────────────

  const addressesPath = path.resolve("./addresses.json");
  const addresses = JSON.parse(fs.readFileSync(addressesPath, "utf-8"));
  addresses.mint = mint.toBase58();
  addresses.deployer = payer.publicKey.toBase58();
  addresses.cluster = CLUSTER;
  addresses.deployedAt = new Date().toISOString();
  fs.writeFileSync(addressesPath, JSON.stringify(addresses, null, 2));
  console.log(`\n📝 Addresses saved to addresses.json`);

  // ── Summary ─────────────────────────────────────────────────────────────

  console.log("\n" + "=".repeat(60));
  console.log("🎉 GUARD TOKEN CREATED SUCCESSFULLY");
  console.log("=".repeat(60));
  console.log(`   Mint:        ${mint.toBase58()}`);
  console.log(`   Supply:      ${TOTAL_SUPPLY.toString()} (${DECIMALS} decimals)`);
  console.log(`   Cluster:     ${CLUSTER}`);
  console.log(`   Solscan:     https://solscan.io/token/${mint.toBase58()}?cluster=${CLUSTER}`);
  console.log("=".repeat(60));
}

main().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
