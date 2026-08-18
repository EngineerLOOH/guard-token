/**
 * revoke-authorities.ts — Revokes the mint authority for the GUARD token.
 *
 * This is the final, irreversible step that makes the token supply fixed forever.
 * Only run after ALL distribution is complete and verified.
 *
 * Usage:
 *   npx tsx scripts/revoke-authorities.ts
 */

import "dotenv/config";
import { setAuthority, AuthorityType } from "@solana/spl-token";
import { Connection, clusterApiUrl, Keypair, PublicKey } from "@solana/web3.js";
import path from "node:path";
import fs from "node:fs";

// ── Config ──────────────────────────────────────────────────────────────────

const CLUSTER = (process.env.SOLANA_CLUSTER || "devnet") as "devnet" | "mainnet-beta";
const RPC_URL =
  CLUSTER === "mainnet-beta"
    ? process.env.SOLANA_RPC_MAINNET || clusterApiUrl("mainnet-beta")
    : process.env.SOLANA_RPC_DEVNET || clusterApiUrl("devnet");

// ── Helpers ─────────────────────────────────────────────────────────────────

function loadKeypair(filePath: string): Keypair {
  const secretKey = Uint8Array.from(JSON.parse(fs.readFileSync(filePath, "utf-8")));
  return Keypair.fromSecretKey(secretKey);
}

function loadAddresses(): { mint: string } {
  return JSON.parse(fs.readFileSync(path.resolve("./addresses.json"), "utf-8"));
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log("🚨 WARNING: This will PERMANENTLY revoke mint authority.");
  console.log("   The token supply will be FIXED FOREVER.");
  console.log("   This action CANNOT be undone.\n");

  if (CLUSTER === "mainnet-beta") {
    console.log("🔴 YOU ARE ON MAINNET.");
    console.log("   Verify all distribution is complete before proceeding.\n");
  }

  // Require 3-second confirmation delay
  console.log("Proceeding in 3 seconds... Ctrl+C to abort.");
  await new Promise((r) => setTimeout(r, 3000));

  const addresses = loadAddresses();
  const connection = new Connection(RPC_URL, "confirmed");
  const mint = new PublicKey(addresses.mint);

  const deployer = loadKeypair(
    path.resolve(process.env.DEPLOYER_KEYPAIR_PATH || "./keys/deployer.json")
  );

  console.log(`\n👤 Current mint authority: ${deployer.publicKey.toBase58()}`);
  console.log(`🪙 Mint: ${mint.toBase58()}`);

  // Revoke mint authority
  console.log("\n📋 Revoking mint authority...");
  const sig = await setAuthority(
    connection,
    deployer,
    mint,
    deployer,
    AuthorityType.MintTokens,
    null // Set to null = revoke
  );

  console.log(`✅ Mint authority revoked! Tx: ${sig}`);
  console.log("\n🔒 Token supply is now permanently fixed at 1,000,000,000 GUARD.");
  console.log("   No more tokens can ever be minted.");
}

main().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
