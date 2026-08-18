/**
 * create-metadata.ts — Creates Metaplex Token Metadata for the GUARD token.
 *
 * Prerequisites:
 *   1. Token mint must already exist (run create-token.ts first)
 *   2. Metadata assets in ./metadata/ folder
 *   3. Metadata JSON uploaded to Arweave (or provide URI directly)
 *
 * Usage:
 *   npx tsx scripts/create-metadata.ts
 */

import "dotenv/config";
import { createV1, updateV1, mplTokenMetadata, TokenStandard } from "@metaplex-foundation/mpl-token-metadata";
import {
  createGenericFile,
  generateSigner,
  keypairIdentity,
  percentAmount,
  publicKey as umiPublicKey,
} from "@metaplex-foundation/umi";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { clusterApiUrl, Keypair } from "@solana/web3.js";
import Arweave from "arweave";
import fs from "node:fs";
import path from "node:path";

// ── Config ──────────────────────────────────────────────────────────────────

const CLUSTER = (process.env.SOLANA_CLUSTER || "devnet") as "devnet" | "mainnet-beta";
const RPC_URL =
  CLUSTER === "mainnet-beta"
    ? process.env.SOLANA_RPC_MAINNET || clusterApiUrl("mainnet-beta")
    : process.env.SOLANA_RPC_DEVNET || clusterApiUrl("devnet");

const KEYPAIR_PATH = path.resolve(
  process.env.DEPLOYER_KEYPAIR_PATH || "./keys/deployer.json"
);

const METADATA_JSON_PATH = path.resolve("./metadata/token-metadata.json");
const LOGO_PATH = path.resolve("./metadata/token-logo.png");

// ── Helpers ─────────────────────────────────────────────────────────────────

function loadKeypairBytes(filePath: string): Uint8Array {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Keypair not found at ${filePath}`);
  }
  return Uint8Array.from(JSON.parse(fs.readFileSync(filePath, "utf-8")));
}

function loadAddresses(): { mint: string } {
  const addrPath = path.resolve("./addresses.json");
  const addresses = JSON.parse(fs.readFileSync(addrPath, "utf-8"));
  if (!addresses.mint) {
    throw new Error("No mint address in addresses.json. Run create-token.ts first.");
  }
  return addresses;
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`🌐 Cluster: ${CLUSTER}`);
  console.log(`🔗 RPC:     ${RPC_URL}`);

  const addresses = loadAddresses();
  console.log(`🪙 Mint:    ${addresses.mint}`);

  // ── Setup UMI ───────────────────────────────────────────────────────────

  const umi = createUmi(RPC_URL).use(mplTokenMetadata());

  // Setup Arweave for direct uploads (replaces Irys — no vulnerable deps)
  const arweave = Arweave.init({
    host: "arweave.net",
    port: 443,
    protocol: "https",
  });

  // Load Arweave wallet for payment (optional — provide via env)
  let arweaveWallet: any = null;
  if (process.env.ARWEAVE_KEYPAIR_PATH) {
    const jwkPath = path.resolve(process.env.ARWEAVE_KEYPAIR_PATH);
    if (fs.existsSync(jwkPath)) {
      arweaveWallet = JSON.parse(fs.readFileSync(jwkPath, "utf-8"));
      const arAddr = await arweave.wallets.getAddress(arweaveWallet);
      const winstonBalance = await arweave.wallets.getBalance(arAddr);
      const arBalance = arweave.ar.winstonToAr(winstonBalance);
      console.log(`📦 Arweave wallet: ${arAddr} (${arBalance} AR)`);
      if (parseFloat(arBalance) < 0.001) {
        console.warn("⚠️  Low AR balance. Upload may fail. Fund your Arweave wallet.");
      }
    }
  } else {
    console.log("📦 Arweave: no wallet configured — metadata must be pre-uploaded or provided via TOKEN_METADATA_URI");
  }

  // Load deployer keypair
  const keypairBytes = loadKeypairBytes(KEYPAIR_PATH);
  const umiKeypair = umi.eddsa.createKeypairFromSecretKey(keypairBytes);
  umi.use(keypairIdentity(umiKeypair));

  console.log(`👤 Authority: ${umiKeypair.publicKey}`);

  // ── Load / Build Metadata ───────────────────────────────────────────────

  let metadataUri: string;

  if (fs.existsSync(METADATA_JSON_PATH)) {
    // Load local metadata JSON
    const metadataJson = JSON.parse(fs.readFileSync(METADATA_JSON_PATH, "utf-8"));

    // Upload logo if it exists
    if (fs.existsSync(LOGO_PATH) && arweaveWallet) {
      console.log("\n📋 Uploading token logo to Arweave...");
      const logoBuffer = fs.readFileSync(LOGO_PATH);
      const logoTx = await arweave.createTransaction({ data: logoBuffer }, arweaveWallet);
      logoTx.addTag("Content-Type", "image/png");
      logoTx.addTag("Project", "guard-token");
      await arweave.transactions.sign(logoTx, arweaveWallet);
      const logoUploader = await arweave.transactions.getUploader(logoTx);
      while (!logoUploader.isComplete) {
        await logoUploader.uploadChunk();
        console.log(`   Uploading logo: ${logoUploader.pctComplete}%`);
      }
      const logoUri = `https://arweave.net/${logoTx.id}`;
      console.log(`✅ Logo uploaded: ${logoUri}`);
      metadataJson.image = logoUri;
    } else if (fs.existsSync(LOGO_PATH) && !arweaveWallet) {
      console.log("⚠️  Logo found but no Arweave wallet — skipping logo upload");
    }

    // Upload metadata JSON to Arweave
    if (arweaveWallet) {
      console.log("\n📋 Uploading metadata JSON to Arweave...");
      const metadataBuffer = Buffer.from(JSON.stringify(metadataJson, null, 2));
      const metaTx = await arweave.createTransaction({ data: metadataBuffer }, arweaveWallet);
      metaTx.addTag("Content-Type", "application/json");
      metaTx.addTag("Project", "guard-token");
      await arweave.transactions.sign(metaTx, arweaveWallet);
      const metaUploader = await arweave.transactions.getUploader(metaTx);
      while (!metaUploader.isComplete) {
        await metaUploader.uploadChunk();
        console.log(`   Uploading metadata: ${metaUploader.pctComplete}%`);
      }
      metadataUri = `https://arweave.net/${metaTx.id}`;
      console.log(`✅ Metadata uploaded: ${metadataUri}`);
    } else {
      console.log("\n⚠️  No Arweave wallet — using pre-uploaded metadata URI");
    }
  } else {
    metadataUri = process.env.TOKEN_METADATA_URI || "";
    if (!metadataUri) {
      throw new Error(
        "No metadata JSON found at " +
          METADATA_JSON_PATH +
          " and no TOKEN_METADATA_URI env var set."
      );
    }
    console.log(`📋 Using provided metadata URI: ${metadataUri}`);
  }

  // ── Create Metadata Account on-chain ────────────────────────────────────

  console.log("\n📋 Creating on-chain metadata account...");
  const mintPublicKey = umiPublicKey(addresses.mint);

  // Try create first, fall back to update if metadata already exists
  let sig;
  try {
    sig = await createV1(umi, {
      mint: mintPublicKey,
      authority: umi.identity,
      name: "GUARD",
      symbol: "GUARD",
      uri: metadataUri,
      sellerFeeBasisPoints: percentAmount(0),
      decimals: 9,
      tokenStandard: TokenStandard.Fungible,
      updateAuthority: umiKeypair.publicKey,
      isMutable: false,
    }).sendAndConfirm(umi);
    console.log(`✅ Metadata created!`);
  } catch (err: any) {
    if (err.message?.includes("uninitialized") || err.code === 199) {
      console.log("   Metadata account already exists, updating...");
      sig = await updateV1(umi, {
        mint: mintPublicKey,
        authority: umi.identity,
        name: "GUARD",
        symbol: "GUARD",
        uri: metadataUri,
        sellerFeeBasisPoints: percentAmount(0),
        tokenStandard: TokenStandard.Fungible,
        isMutable: false,
      }).sendAndConfirm(umi);
      console.log(`✅ Metadata updated!`);
    } else {
      throw err;
    }
  }
  console.log(`   Tx: ${sig.signature}`);

  // ── Save ────────────────────────────────────────────────────────────────

  const addressesPath = path.resolve("./addresses.json");
  const allAddresses = JSON.parse(fs.readFileSync(addressesPath, "utf-8"));
  allAddresses.metadata = metadataUri;
  fs.writeFileSync(addressesPath, JSON.stringify(allAddresses, null, 2));

  console.log("\n" + "=".repeat(60));
  console.log("🎉 GUARD TOKEN METADATA CREATED");
  console.log("=".repeat(60));
  console.log(`   Mint:       ${addresses.mint}`);
  console.log(`   Metadata:   ${metadataUri}`);
  console.log(`   Immutable:  true`);
  console.log("=".repeat(60));
}

main().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
