const bip39 = require('bip39');
const { derivePath } = require('ed25519-hd-key');
const { Keypair } = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');

// The 5 distribution wallets: name, keypair file, recorded seed phrase.
// NOTE: Seed phrases intentionally removed for security. This script was a
// one-time verification utility. Re-add seeds locally (not committed) if
// you ever need to re-verify.
const wallets = [
  { name: 'Liquidity',   file: 'mainnet-liquidity.json',   seed: '' },
  { name: 'CEX Reserve', file: 'mainnet-cex-reserve.json', seed: '' },
  { name: 'Development', file: 'mainnet-development.json', seed: '' },
  { name: 'Treasury',    file: 'mainnet-treasury.json',    seed: '' },
  { name: 'Marketing',   file: 'mainnet-marketing.json',   seed: '' },
];

const keysDir = path.resolve('./keys');

for (const w of wallets) {
  const kp = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(fs.readFileSync(path.join(keysDir, w.file), 'utf-8')))
  );
  const actualPubkey = kp.publicKey.toBase58();

  let derivedPubkey = 'ERROR';
  try {
    const seedBytes = bip39.mnemonicToSeedSync(w.seed, '');
    const d = derivePath("m/44'/501'/0'/0'", seedBytes.toString('hex'));
    derivedPubkey = Keypair.fromSeed(d.key).publicKey.toBase58();
  } catch (e) {
    derivedPubkey = 'INVALID SEED: ' + e.message;
  }

  const match = derivedPubkey === actualPubkey;
  console.log(`${match ? '✅ MATCH' : '❌ MISMATCH'} — ${w.name}`);
  console.log(`   Actual:  ${actualPubkey}`);
  console.log(`   Derived: ${derivedPubkey}`);
  console.log('');
}
