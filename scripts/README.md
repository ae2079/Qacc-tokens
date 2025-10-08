# Token Configuration Scripts

This directory contains scripts to generate and manage token configurations from report files.

## Scripts

### 1. `generate-configs.js`

Main script that generates token configurations from report files and combines Season 1 and Season 2 data.

**Usage:**
```bash
node scripts/generate-configs.js
```

**What it does:**
- Scans all report files in `reports/Season 1/` and `reports/Season 2/`
- Fetches real token symbols and names from the blockchain
- Extracts token information (addresses, vesting details, etc.)
- Combines Season 1 and Season 2 tokens for the same projects
- Generates TypeScript configuration files with correct token symbols
- Creates unlock streams based on vesting data
- Sets default team (6.4M) and arb bot (1,013,333) amounts
- Generates a summary report

**Output:**
- `src/config/tokenConfigs.generated.ts` - Generated configurations
- `src/config/generation-summary.json` - Summary report
- `src/config/token-address-to-symbol.json` - Token address to symbol mapping
- `src/config/token-info.json` - Detailed token information

### 2. `fetch-token-names.js`

Standalone script to fetch token names and symbols from the blockchain.

**Usage:**
```bash
node scripts/fetch-token-names.js
```

**What it does:**
- Fetches token symbols, names, and decimals from the blockchain
- Creates mapping files for use by other scripts
- Useful for updating token information when needed

## Generated Configuration Structure

Each generated configuration includes:

```typescript
{
  ticker: string,                // Token symbol from blockchain (e.g., "AKA")
  tokenAddress: string,          // ERC-20 token contract address
  bondingCurveAddress: string,   // Bonding curve contract address
  teamAmount: number,            // Team token amount (default: 6,400,000)
  arbBotAmount: number,          // Arb bot token amount (default: 1,013,333)
  unlockStreams: [               // Array of unlock streams
    {
      totalAmount: number,       // Total tokens in this stream
      startDate: string,         // Start date (YYYY-MM-DD)
      endDate: string,           // End date (YYYY-MM-DD)
      startTimestamp: number,    // Start timestamp
      endTimestamp: number,      // End timestamp
      dailyUnlockRate: number,   // Tokens unlocked per day
      cliffEndDate: string,      // Cliff end date
      cliffEndTimestamp: number  // Cliff end timestamp
    }
  ],
  metadata: {                    // Additional metadata
    projectName: string,         // Original project name
    tokenName: string,           // Token name from blockchain
    tokenSymbol: string,         // Token symbol from blockchain
    tokenDecimals: number,       // Token decimals from blockchain
    seasons: string[],           // Array of seasons (Season 1, Season 2)
    batches: string[],           // Array of batch numbers
    orchestrator: string,        // Orchestrator contract address
    collateralToken: string,     // Collateral token address
    mintWrapper: string,         // Mint wrapper address
    safe: string,                // Safe contract address
    nft: string,                 // NFT contract address
    vestingStart: string,        // Vesting start date/time
    vestingCliff: number,        // Cliff duration in seconds
    vestingEnd: string,          // Vesting end date/time
    totalIssuanceAllocation: number, // Total issuance allocation
    participantCount: number,    // Number of participants
    generatedAt: string          // Generation timestamp
  }
}
```

## Workflow

1. **Generate configurations** from report files (includes all functionality):
   ```bash
   node scripts/generate-configs.js
   ```

2. **Update token information** (if needed):
   ```bash
   node scripts/fetch-token-names.js
   ```

3. **Use configurations** in your application:
   ```typescript
   import { generatedTokenConfigs } from './config/tokenConfigs.generated';
   ```

## Report File Structure

The scripts expect report files with the following structure:

```json
{
  "projectName": "PROJECT_NAME",
  "batchNr": "1",
  "queries": {
    "addresses": {
      "orchestrator": "0x...",
      "bondingCurve": "0x...",
      "issuanceToken": "0x...",
      "collateralToken": "0x...",
      "mintWrapper": "0x...",
      "paymentRouter": "0x..."
    }
  },
  "inputs": {
    "projectConfig": {
      "SAFE": "0x...",
      "ORCHESTRATOR": "0x...",
      "NFT": "0x..."
    },
    "batchConfig": {
      "VESTING_DETAILS": {
        "START": 1730196000,
        "CLIFF": 31536000,
        "END": 1793268000
      }
    }
  }
}
```

## Notes

- The scripts automatically handle both Season 1 and Season 2 report formats
- Season 1 and Season 2 tokens are automatically combined for the same projects
- Token symbols are fetched from the blockchain for accuracy
- Unlock streams are calculated based on vesting details (cliff + linear vesting)
- Team and arb bot amounts are set to defaults (6.4M and 1,013,333 respectively)
- The generated configurations are compatible with the TokenService API
- Token information is cached in JSON files for efficiency
