import "dotenv/config";
import { getOrCreateAssociatedTokenAccount, transfer, getAccount } from "@solana/spl-token";
import { Connection, Keypair, PublicKey, clusterApiUrl } from "@solana/web3.js";
import fs from "node:fs";
import path from "node:path";

const CLUSTER = (process.env.SOLANA_CLUSTER || "devnet") as "devnet" | "mainnet-beta";
const RPC_URL =
  CLUSTER === "mainnet-beta"
    ? process.env.SOLANA_RPC_MAINNET || clusterApiUrl("mainnet-beta")
    : process.env.SOLANA_RPC_DEVNET || clusterApiUrl("devnet");

const MINT = new PublicKey("Bj3nekP7RUdiAWQFDJj2gMFLdgbCii3nW9L7skUXnEma");
const RECIPIENT = new PublicKey(process.env.RECIPIENT_ADDRESS || "");
const AMOUNT = 500_000_000n * 10n ** 9n; // 500M GUARD

const KEYPAIR_PATH = path.resolve(process.env.DEPLOYER_KEYPAIR_PATH || "./keys/mainnet-deployer.json");

function loadKeypair(filePath: string): Keypair {
  const secretKey = Uint8Array.from(JSON.parse(fs.readFileSync(filePath, "utf-8")));
  return Keypair.fromSecretKey(secretKey);
}

async function main() {
  if (!process.env.RECIPIENT_ADDRESS) {
    throw new Error("Set RECIPIENT_ADDRESS env var");
  }
  console.log(`Cluster: ${CLUSTER}`);
  console.log(`RPC: ${RPC_URL}`);
  console.log(`Mint: ${MINT.toBase58()}`);
  console.log(`Recipient: ${RECIPIENT.toBase58()}`);
  console.log(`Amount: 500,000,000 GUARD`);

  const connection = new Connection(RPC_URL, "confirmed");
  const payer = loadKeypair(KEYPAIR_PATH);
  console.log(`Deployer: ${payer.publicKey.toBase58()}`);

  // Get deployer token account
  const deployerATA = await getOrCreateAssociatedTokenAccount(
    connection, payer, MINT, payer.publicKey
  );
  const bal = await getAccount(connection, deployerATA.address);
  console.log(`Deployer balance before: ${(bal.amount / 10n**9n).toString()} GUARD`);

  // Get recipient token account
  const recipientATA = await getOrCreateAssociatedTokenAccount(
    connection, payer, MINT, RECIPIENT
  );
  console.log(`Recipient ATA: ${recipientATA.address.toBase58()}`);

  // Transfer
  console.log("Transferring 500M GUARD...");
  const sig = await transfer(
    connection, payer, deployerATA.address, recipientATA.address, payer, AMOUNT
  );
  console.log(`Transfer tx: ${sig}`);

  const after = await getAccount(connection, deployerATA.address);
  console.log(`Deployer balance after: ${(after.amount / 10n**9n).toString()} GUARD`);

  const recv = await getAccount(connection, recipientATA.address);
  console.log(`Recipient balance: ${(recv.amount / 10n**9n).toString()} GUARD`);
  console.log("DONE");
}

main().catch((e) => { console.error(e); process.exit(1); });
