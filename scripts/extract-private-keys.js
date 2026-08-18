const { Keypair } = require('@solana/web3.js');
const bs58 = require('bs58').default || require('bs58');
const fs = require('fs');
const path = require('path');

const wallets = [
  { name: 'Liquidity',   file: 'mainnet-liquidity.json' },
  { name: 'CEX Reserve', file: 'mainnet-cex-reserve.json' },
  { name: 'Development', file: 'mainnet-development.json' },
  { name: 'Treasury',    file: 'mainnet-treasury.json' },
  { name: 'Marketing',   file: 'mainnet-marketing.json' },
];

const keysDir = path.resolve('./keys');

for (const w of wallets) {
  const secret = Uint8Array.from(JSON.parse(fs.readFileSync(path.join(keysDir, w.file), 'utf-8')));
  const kp = Keypair.fromSecretKey(secret);
  const pk = bs58.encode(Buffer.from(secret));
  console.log(`${w.name}:`);
  console.log(`  PUBKEY:      ${kp.publicKey.toBase58()}`);
  console.log(`  PRIVATE KEY: ${pk}`);
  console.log('');
}
