# Keypair Storage

**⚠️ NEVER commit these files to Git. They are excluded via `.gitignore`.**

## Backup Procedure

1. After generating the deployer keypair, immediately back it up:
   - **Primary:** Hardware wallet (Ledger) as a derived account
   - **Secondary:** Paper backup stored in a secure physical location
   - **Tertiary:** Shamir Secret Sharing (split into 3-of-5 shares, distributed to trusted parties)

2. Distribution wallet keypairs:
   - Store alongside deployer keypair
   - Consider multisig (e.g., Squads) for high-value wallets (Team, Treasury, CEX Reserve)

3. Never:
   - Store keypairs in cloud storage (Google Drive, Dropbox, iCloud)
   - Send keypairs via email, messaging apps, or any internet-connected channel
   - Enter keypair private keys on any website
