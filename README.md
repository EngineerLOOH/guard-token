# GUARD Utility Token (GUARD)

**Token Standard:** Classic SPL Token  
**Total Supply:** 1,000,000,000 (1 Billion)  
**Decimals:** 9  
**Network:** Solana Mainnet  

## Allocation

| Category | % | Tokens |
|---|---|---|
| 🚀 Presale (PinkSale) | 50% | 500,000,000 |
| 💧 Launch Liquidity | 11.875% | 118,750,000 |
| 👥 Team (3 founders, vested) | 15% | 150,000,000 |
| 🏦 Secondary CEX Reserve | 7.5% | 75,000,000 |
| 🛠️ Product Development | 5% | 50,000,000 |
| 📊 Treasury & Operations | 5% | 50,000,000 |
| 📢 Marketing & Community | 5.625% | 56,250,000 |

## On-Chain Addresses

| Address | Value |
|---|---|
| Mint | `TBD` |
| Metadata | `TBD` |
| Presale Wallet | `TBD` |
| LP Wallet | `TBD` |
| Team Wallet | `TBD` |
| CEX Reserve Wallet | `TBD` |
| Development Wallet | `TBD` |
| Treasury Wallet | `TBD` |
| Marketing Wallet | `TBD` |

## Commands

```bash
# Install dependencies
npm install

# Create token on devnet (test first!)
SOLANA_CLUSTER=devnet npm run create-token

# Create metadata (after token created)
npm run create-metadata

# Run security verification
npm run verify-token

# Distribute tokens to allocation wallets
npm run distribute

# Revoke mint authority (post-distribution)
npm run revoke

# Run tests
npm test
```

## Security

- Mint authority: held by deployer, revoked after full distribution
- Freeze authority: revoked at creation (set to None)
- All keypairs stored in `keys/` — gitignored
- Verify with: `npm run verify-token`
