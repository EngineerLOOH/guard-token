/**
 * distribute-final.ts — Distributes remaining GUARD tokens to the 5 non-presale,
 * non-team wallets on mainnet. Presale (500M → corporate) and team (150M → Streamflow)
 * are already done. Leaves the deployer at exactly 0 GUARD so mint authority can be
 * revoked cleanly.
 *
 * Usage:
 *   npx tsx scripts/distribute-final.ts
 *   DRY_RUN=1 npx tsx scripts/distribute-final.ts   (rehearsal, no tx)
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

const CLUSTER = (process.env.SOLANA_CLUSTER || "devnet") as "devnet" | "mainnet-beta";
const RPC_URL =
  CLUSTER === "mainnet-beta"
    ? process.env.SOLANA_RPC_MAINNET || clusterApiUrl("mainnet-beta")
    : process.env.SOLANA_RPC_DEVNET || clusterApiUrl("devnet");

const MINT = new PublicKey("Bj3nekP7RUdiAWQFDJj2gMFLdgbCii3nW9L7skUXnEma");
const DECIMALS = 9;
const ONE_TOKEN = BigInt(10 ** DECIMALS);

interface FinalAlloc {
  name: string;
  recipient: string;
  amount: bigint; // human-readable GUARD amount
}

// Marketing reduced by 285,000 GUARD (3 × 95,000 Streamflow team-lock fees)
const FINAL_ALLOCATIONS: FinalAlloc[] = [
  { name: "Launch Liquidity",     recipient: "7zt8z4eDkA7iDzmCnnDzpvVfbbQUKigcwNmRYxeP8peK", amount: 118_750_000n },
  { name: "CEX Reserve",          recipient: "87mar8zNo8q9vaUMDW14XWQYatSf8Gs5SHMXsEbPNJLF", amount: 75_000_000n },
  { name: "Development",          recipient: "F4H76XHBjRnQatqNQSdbVVt4PCR2VN8TJkKBSiChGDQJ", amount: 50_000_000n },
  { name: "Treasury",             recipient: "CDJ9ZoaYmHoxV2YvyBrnA59ANgpzDU2p974VDM4mc6ZP", amount: 50_000_000n },
  { name: "Marketing",            recipient: "vJM5iDBd6esgUCiGyEd9R6CkBvXsVamhwbnTXEByfhD", amount: 55_965_000n },
];

function loadKeypair(filePath: string): Keypair {
  if (!fs.existsSync(filePath)) throw new Error(`Keypair not found: ${filePath}`);
  const secretKey = Uint8Array.from(JSON.parse(fs.readFileSync(filePath, "utf-8")));
  return Keypair.fromSecretKey(secretKey);
}

function formatAmount(amount: bigint): string {
  return amount.toLocaleString();
}

async function main() {
  const dryRun = process.env.DRY_RUN === "1" || process.env.DRY_RUN === "true";
  console.log(`Cluster: ${CLUSTER}`);
  console.log(`RPC: ${RPC_URL}`);
  if (dryRun) console.log("DRY_RUN=1 — no transactions submitted.\n");

  const connection = new Connection(RPC_URL, "confirmed");
  const deployer = loadKeypair(
    path.resolve(process.env.DEPLOYER_KEYPAIR_PATH || "./keys/mainnet-deployer.json")
  );
  console.log(`Deployer: ${deployer.publicKey.toBase58()}`);

  const deployerATA = await getOrCreateAssociatedTokenAccount(
    connection, deployer, MINT, deployer.publicKey
  );
  const bal = await getAccount(connection, deployerATA.address);
  console.log(`Deployer balance: ${formatAmount(bal.amount / ONE_TOKEN)} GUARD\n`);

  let total = 0n;
  for (const alloc of FINAL_ALLOCATIONS) {
    const raw = alloc.amount * ONE_TOKEN;
    total += raw;
    console.log(`${alloc.name}: ${formatAmount(alloc.amount)} GUARD → ${alloc.recipient}`);
  }
  console.log(`\nTotal to distribute: ${formatAmount(total / ONE_TOKEN)} GUARD`);

  if (dryRun) {
    console.log("DRY RUN complete — nothing sent.");
    return;
  }

  console.log("\nDistributing...\n");
  for (const alloc of FINAL_ALLOCATIONS) {
    const recipient = new PublicKey(alloc.recipient);
    const raw = alloc.amount * ONE_TOKEN;
    const recipientATA = await getOrCreateAssociatedTokenAccount(
      connection, deployer, MINT, recipient
    );
    const sig = await transfer(
      connection, deployer, deployerATA.address, recipientATA.address, deployer, raw
    );
    console.log(`✅ ${alloc.name}: ${formatAmount(alloc.amount)} GUARD → ${sig}`);
    await new Promise((r) => setTimeout(r, 500));
  }

  const after = await getAccount(connection, deployerATA.address);
  console.log(`\nDeployer balance after: ${formatAmount(after.amount / ONE_TOKEN)} GUARD`);
  console.log(after.amount === 0n ? "✅ Deployer is EMPTY — ready to revoke mint authority." : "⚠️ Deployer still has a balance!");
}

main().catch((e) => { console.error(e); process.exit(1); });
