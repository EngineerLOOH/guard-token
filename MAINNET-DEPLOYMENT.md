# GUARD Token — Mainnet Deployment: Exact Steps

Read this line by line. Do each step exactly as written.
Every file path is absolute. Every command is copy-paste ready.

---

## BEFORE YOU START

Open ONE PowerShell terminal. Navigate to:
```
cd d:\GUARD\guard-token
```

Keep this terminal open for the entire process.

---

## PART A — PREPARE (do all of this now, before touching mainnet)

### A1. Get a mainnet RPC URL

Open your browser. Go to https://dev.helius.xyz

Click "Sign Up" (free tier). Create an account.

After signup, copy your RPC URL. It looks like:
`https://mainnet.helius-rpc.com/?api-key=xxxx-xxxx-xxxx-xxxx`

Open this file in VS Code:
```
d:\GUARD\guard-token\.env
```

On line 3, replace the existing URL with yours:
```
SOLANA_RPC_MAINNET=https://mainnet.helius-rpc.com/?api-key=xxxx-xxxx-xxxx-xxxx
```

Press Ctrl+S to save.

---

### A2. Generate the deployer keypair

In your PowerShell terminal (at `d:\GUARD\guard-token`), copy and paste this exact command:
```powershell
solana-keygen new --outfile ./keys/mainnet-deployer.json --no-bip39-passphrase --force
```

Press Enter.

The terminal prints:
```
pubkey: XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```
Copy that pubkey. Write it on paper:
```
DEPLOYER PUBKEY: ________________________________
```

The terminal also prints 12 seed words. Write them on paper. Put them in a safe.

The keypair file is now at:
```
d:\GUARD\guard-token\keys\mainnet-deployer.json
```

---

### A3. Fund the deployer with SOL

Open your exchange (Binance, Coinbase, Kraken).

Buy 0.2 SOL.

Click Withdraw / Send. Paste the deployer pubkey from A2 as the destination address. Send exactly 0.2 SOL.

Wait 2 minutes. In your PowerShell terminal:
```powershell
solana balance PASTE_YOUR_DEPLOYER_PUBKEY_HERE --url mainnet-beta
```

Press Enter. Must show a number above 0.0.

---

### A4. Generate the Arweave wallet

In your PowerShell terminal (`d:\GUARD\guard-token`), run:
```powershell
npx -y arweave key-gen > ./keys/arweave-mainnet.json
```

File created at:
```
d:\GUARD\guard-token\keys\arweave-mainnet.json
```

Run this to see your Arweave address:
```powershell
node -e "const k=require('./keys/arweave-mainnet.json');const A=require('arweave');const a=A.init({host:'arweave.net',port:443,protocol:'https'});a.wallets.getAddress(k).then(x=>console.log(x))"
```

Copy the address it prints.

Open your exchange. Search for "AR" (Arweave). Buy 0.005 AR. Withdraw to the Arweave address above.

Open `d:\GUARD\guard-token\.env`. Add this line at the very bottom:
```
ARWEAVE_KEYPAIR_PATH=./keys/arweave-mainnet.json
```

Ctrl+S to save.

---

### A5. Generate the 5 distribution wallets

Run these 5 commands ONE AT A TIME in your PowerShell terminal (`d:\GUARD\guard-token`):

```powershell
solana-keygen new --outfile ./keys/mainnet-liquidity.json --no-bip39-passphrase --force
```
After it prints the pubkey and 12 seed words, WRITE THEM ON PAPER. Label: "Liquidity Wallet".

```powershell
solana-keygen new --outfile ./keys/mainnet-cex-reserve.json --no-bip39-passphrase --force
```
WRITE ON PAPER. Label: "CEX Reserve Wallet".

```powershell
solana-keygen new --outfile ./keys/mainnet-development.json --no-bip39-passphrase --force
```
WRITE ON PAPER. Label: "Development Wallet".

```powershell
solana-keygen new --outfile ./keys/mainnet-treasury.json --no-bip39-passphrase --force
```
WRITE ON PAPER. Label: "Treasury Wallet".

```powershell
solana-keygen new --outfile ./keys/mainnet-marketing.json --no-bip39-passphrase --force
```
WRITE ON PAPER. Label: "Marketing Wallet".

The files are at:
```
d:\GUARD\guard-token\keys\mainnet-liquidity.json
d:\GUARD\guard-token\keys\mainnet-cex-reserve.json
d:\GUARD\guard-token\keys\mainnet-development.json
d:\GUARD\guard-token\keys\mainnet-treasury.json
d:\GUARD\guard-token\keys\mainnet-marketing.json
```

---

### A6. Get founder wallet addresses

Ask each founder to open their Phantom wallet, tap their address bar to copy it, and send it to you via Telegram/Signal/WhatsApp.

Write them here:
```
Founder 1 (CEO):  ________________________________
Founder 2 (CTO):  ________________________________
Founder 3 (COO):  ________________________________
```

---

### A7. Get the PinkSale presale address

Open browser. Go to https://www.pinksale.finance

Connect with a Solana wallet. Click "Launchpads", then "Create Presale". Select Solana chain. Fill in the wizard with your presale parameters (price $0.001, soft cap 250k USDC, hard cap 500k USDC, vesting 20% TGE + 10%/mo x8).

At the end, PinkSale provides a "presale pool address".

Write it here:
```
PinkSale Presale: ________________________________
```

---

### A8. Place your token logo

Find your GUARD logo. Must be a PNG, 1000x1000 pixels recommended.

Copy it to this exact location (overwrite whatever is there):
```
d:\GUARD\guard-token\metadata\token-logo.png
```

Drag the file from File Explorer into VS Code to confirm it's there.

---

### A9. Set Solana CLI to mainnet

In PowerShell (`d:\GUARD\guard-token`), run:
```powershell
solana config set --url mainnet-beta
```
```powershell
solana config set --keypair ./keys/mainnet-deployer.json
```

Verify:
```powershell
solana balance
```
Must show your SOL balance. Not "0 SOL".

---

### A10. Verify .env file

Open `d:\GUARD\guard-token\.env` in VS Code.

It must contain these exact lines (with YOUR values for the URLs):
```
SOLANA_CLUSTER=mainnet-beta
SOLANA_RPC_DEVNET=https://api.devnet.solana.com
SOLANA_RPC_MAINNET=https://mainnet.helius-rpc.com/?api-key=YOUR_KEY_HERE
DEPLOYER_KEYPAIR_PATH=./keys/mainnet-deployer.json
ARWEAVE_KEYPAIR_PATH=./keys/arweave-mainnet.json
TOKEN_DECIMALS=9
TOKEN_SUPPLY=1000000000
GUARD_TOKEN_MINT=
GUARD_TOKEN_METADATA=
```

---

### CHECKPOINT — Confirm every single item:

```
[ ] .env line 3: Helius RPC URL (my actual URL, not the example)
[ ] .env line 6: ARWEAVE_KEYPAIR_PATH=./keys/arweave-mainnet.json
[ ] solana balance shows my SOL (not zero)
[ ] keys/mainnet-deployer.json exists in VS Code file explorer
[ ] keys/arweave-mainnet.json exists
[ ] keys/mainnet-liquidity.json exists + seed on paper
[ ] keys/mainnet-cex-reserve.json exists + seed on paper
[ ] keys/mainnet-development.json exists + seed on paper
[ ] keys/mainnet-treasury.json exists + seed on paper
[ ] keys/mainnet-marketing.json exists + seed on paper
[ ] 3 founder addresses written in A6 above
[ ] PinkSale address written in A7 above
[ ] metadata/token-logo.png is my actual GUARD logo
[ ] solana config get shows url = mainnet-beta
```

---

## PART B — DEPLOY

All commands in PowerShell at `d:\GUARD\guard-token`.
Do not skip steps. Do not change the order.

---

### B1. Create the token mint

```powershell
npm run create-token
```

Wait for `GUARD TOKEN CREATED SUCCESSFULLY`.

The terminal prints `Mint: XXXXX`. Copy it:
```
GUARD MINT: ________________________________
```

Open: https://solscan.io/token/YOUR_MINT
Should show Supply 1,000,000,000, Decimals 9.

---

### B2. Create on-chain metadata

```powershell
npm run create-metadata
```

Wait for `GUARD TOKEN METADATA CREATED`.

Copy the Arweave URL from the output:
```
METADATA URI: ________________________________
```

Refresh Solscan — token now shows name "GUARD".

---

### B3. Verify token state

```powershell
npm run verify-token
```

Must say `4/4 passed`.

---

### B4. Create PinkLock vesting for founders

Browser: https://www.pinksale.finance/pinklock/create

Connect with your deployer wallet (Phantom with mainnet-deployer.json imported).

Fill this form exactly, repeat 3 times:

```
Token Address:          Paste GUARD MINT from B1
Owner Address:          Paste Founder 1 from A6
Amount:                 50000000
[X] Enable Vesting:     CHECK THE BOX
TGE Date:               Launch date + 12 months, in UTC
TGE Percent:            0
Cycle:                  30
Cycle Release Percent:  4.17
Title:                  GUARD Team Vesting - Founder 1
```

Click [Approve]. Phantom pops up. Click Approve.
Click [Lock]. Phantom pops up. Click Confirm.

Repeat for Founder 2 and Founder 3 (change Owner Address and Title only).

Write the 3 PinkLock contract addresses:
```
PinkLock Founder 1: ________________________________
PinkLock Founder 2: ________________________________
PinkLock Founder 3: ________________________________
```

150,000,000 GUARD now locked in PinkLock.

---

### B5. Edit the distribution script

Open this file in VS Code:
```
d:\GUARD\guard-token\scripts\distribute-tokens.ts
```

Scroll to the `ALLOCATIONS` array (around line 45).

For each entry, change `keypairFile` to the actual wallet address string.

Example: Change `keypairFile: "presale.json"` to `keypairFile: "THE_PINKSALE_ADDRESS_FROM_A7"`.

Do this for all 6 entries: presale, liquidity, cex-reserve, development, treasury, marketing.

Delete the `team` entry completely (those 150M are already in PinkLock from B4).

Save (Ctrl+S).

---

### B6. Distribute tokens

```powershell
npm run distribute
```

6 transfers execute. Each prints a transaction ID.

After it finishes, check every wallet on Solscan:
https://solscan.io/account/PASTE_EACH_ADDRESS

| Wallet | Must Show |
|---|---|
| PinkSale (A7) | 500,000,000 GUARD |
| Liquidity (A5) | 118,750,000 GUARD |
| CEX Reserve (A5) | 75,000,000 GUARD |
| Development (A5) | 50,000,000 GUARD |
| Treasury (A5) | 50,000,000 GUARD |
| Marketing (A5) | 56,250,000 GUARD |
| PinkLock x3 (B4) | 50,000,000 each |

---

### B7. Revoke mint authority

VERIFY EVERY BALANCE ON SOLSCAN FIRST. THIS CANNOT BE UNDONE.

```powershell
npm run revoke
```

Wait for `Mint authority revoked`. No more GUARD will ever exist.

---

### B8. Final verification

```powershell
npm run verify-token
```

Must show `11/11 passed`.

Key line: `Mint authority: NONE (revoked)`.

---

### B9. Register

Open in browser:
- https://solscan.io/token/YOUR_MINT
- https://birdeye.so/ (search your mint, click Add Token)

Open Phantom wallet, paste your mint address. GUARD appears with logo.

---

## AFTER PRESALE ENDS

Open https://raydium.io/liquidity/create

```
Token A: GUARD (paste mint from B1)
Token B: USDC
Amount A: 118750000
Amount B: USDC amount from presale proceeds
```

Create the LP. Then lock LP tokens for 12 months.

---

## DONE

Delete the deployer keypair. It has zero tokens and zero power.
```
Delete: d:\GUARD\guard-token\keys\mainnet-deployer.json
```

Keep all other keypairs and seed phrases in a physical safe.
