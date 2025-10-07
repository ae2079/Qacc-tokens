# Polygon Token Circulating Supply API

This API provides comprehensive circulating supply calculation for tokens on the Polygon network using smart contract data.

## Features

- **Real-time Circulating Supply Calculation**: Calculate circulating supply using formula: totalSupply - teamAmount + arbBotAmount - lockedAmounts
- **Polygon Network Integration**: Built with ethers.js for Polygon blockchain interaction
- **Bonding Curve Integration**: Uses bonding curve contracts for accurate total supply via `getVirtualCollateralSupply`
- **Manual Amount Configuration**: Specify team and arb bot amounts directly in config files
- **Unlock Stream Simulation**: Calculate locked tokens from unlock streams with start/end dates
- **Flexible Configuration**: Support for custom exclusions and percentage-based exclusions
- **Multiple Token Support**: Manage multiple token configurations
- **Comprehensive API**: RESTful endpoints for token supply operations

## Setup

### 1. Environment Configuration

Create a `.env` file based on `env.example`:

```bash
cp env.example .env
```

Update the `.env` file with your Polygon RPC configuration:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Blockchain Configuration - Polygon Network
POLYGON_RPC_URL=https://polygon-rpc.com
POLYGON_API_KEY=your_polygon_api_key_here

# Alternative RPC providers (choose one):
# POLYGON_RPC_URL=https://rpc-mainnet.maticvigil.com
# POLYGON_RPC_URL=https://polygon-mainnet.infura.io/v3/YOUR_PROJECT_ID
# POLYGON_RPC_URL=https://polygon-mainnet.g.alchemy.com/v2/YOUR_API_KEY
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Build and Run

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

## API Endpoints

### Token Supply Endpoints

#### Get Circulating Supply
```http
GET /api/tokens/circulating-supply/:tokenTicker
```

**Response:**
```json
{
  "success": true,
  "data": {
    "tokenTicker": "MYTOKEN",
    "circulatingSupply": "750000000000000000000000000",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

#### Get Total Supply
```http
GET /api/tokens/supply/:tokenTicker
```

#### Get Detailed Circulating Supply
```http
GET /api/tokens/detailed-supply/:tokenTicker
```

**Response:**
```json
{
  "success": true,
  "data": {
    "tokenInfo": {
      "address": "0x1234...",
      "symbol": "MYTOKEN",
      "name": "My Token",
      "decimals": 18,
      "totalSupply": "1000000000000000000000000000"
    },
    "totalSupply": "1000000000000000000000000000",
    "circulatingSupply": "750000000000000000000000000",
    "lockedAmount": "100000000000000000000000000",
    "burnedAmount": "50000000000000000000000000",
    "treasuryAmount": "75000000000000000000000000",
    "teamAmount": "25000000000000000000000000",
    "customExclusions": [
      {
        "address": "0x6666...",
        "amount": "25000000000000000000000000",
        "reason": "Partnership allocation - 25% locked"
      }
    ],
    "calculationDetails": {
      "totalExcluded": "250000000000000000000000000",
      "circulatingPercentage": 75.0,
      "excludedPercentage": 25.0
    },
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```


### Configuration Endpoints

#### Get All Token Configurations
```http
GET /api/tokens/configs
```


## Bonding Curve Integration

This API uses bonding curve smart contracts to get the most accurate total supply for tokens. Instead of using the standard ERC-20 `totalSupply()` method, it calls the `getVirtualCollateralSupply()` method on the bonding curve contract.

### Why Bonding Curve Contracts?

- **Accurate Supply**: Bonding curve contracts track the virtual collateral supply, which represents the actual economic supply
- **Real-time Updates**: The virtual supply updates as tokens are bought/sold through the bonding curve
- **Economic Reality**: Reflects the true circulating supply based on market activity

### Circulating Supply Calculation

The API calculates circulating supply using the following formula:

```
Circulating Supply = Total Supply - Team Amount + Arb Bot Amount - Locked Amounts
```

Where:
- **Total Supply**: From bonding curve contract (`getVirtualCollateralSupply`)
- **Team Amount**: Manually specified amount to exclude
- **Arb Bot Amount**: Manually specified amount to add
- **Locked Amounts**: Calculated from addresses and report files

### Unlock Stream Configuration

The API calculates locked tokens using unlock streams with start and end dates. Each stream represents a linear unlock schedule:

**Unlock Stream Format:**
```typescript
{
  totalAmount: "2000000000000000000000000", // Total tokens to unlock
  startDate: "2024-01-01T00:00:00Z",       // Start date (ISO format)
  endDate: "2025-01-01T00:00:00Z",         // End date (ISO format)
  description: "Team vesting schedule"      // Optional description
}
```

**Calculation Logic:**
- **Before start date**: All tokens are locked
- **After end date**: All tokens are unlocked
- **Between dates**: Linear unlock based on time elapsed

**Example with multiple streams:**
```typescript
unlockStreams: [
  {
    totalAmount: "2000000000000000000000000", // 2M tokens
    startDate: "2024-01-01T00:00:00Z",
    endDate: "2025-01-01T00:00:00Z",
    description: "Team vesting (1 year)"
  },
  {
    totalAmount: "1000000000000000000000000", // 1M tokens
    startDate: "2024-06-01T00:00:00Z",
    endDate: "2026-06-01T00:00:00Z",
    description: "Advisor vesting (2 years)"
  }
]
```

### Required Configuration

Each token configuration must include:
- `contractAddress`: The ERC-20 token contract address
- `bondingCurveAddress`: The bonding curve contract address
- `circulatingSupplyConfig`: Configuration for calculating circulating supply

## Adding Your Token Configuration

### 1. Programmatic Addition

```typescript
import { TokenService } from './src/services/TokenService';

const tokenService = new TokenService();

const myTokenConfig = {
  ticker: 'MYTOKEN',
  name: 'My Token',
  contractAddress: '0x1234567890123456789012345678901234567890',
  bondingCurveAddress: '0x9876543210987654321098765432109876543210',
  network: 'polygon' as const,
  circulatingSupplyConfig: {
    tokenAddress: '0x1234567890123456789012345678901234567890',
    lockedAddresses: [
      '0x1111111111111111111111111111111111111111', // Vesting contract
      '0x2222222222222222222222222222222222222222', // Staking contract
    ],
    burnedAddresses: [
      '0x000000000000000000000000000000000000dEaD', // Burn address
    ],
    treasuryAddresses: [
      '0x3333333333333333333333333333333333333333', // Treasury wallet
    ],
    teamAmount: '1500000000000000000000000', // Manual team amount (1.5M tokens) - to be excluded
    arbBotAmount: '750000000000000000000000', // Manual arb bot amount (750K tokens) - to be added
    unlockStreams: [
      {
        totalAmount: '3000000000000000000000000', // 3M tokens total
        startDate: '2024-01-01T00:00:00Z',
        endDate: '2025-01-01T00:00:00Z',
        description: 'Team vesting schedule'
      }
    ],
    customExclusions: [
      {
        address: '0x6666666666666666666666666666666666666666',
        reason: 'Partnership allocation - 25% locked',
        percentage: 25 // Only exclude 25% of this address's balance
      }
    ]
  }
};

tokenService.addTokenConfig(myTokenConfig);
```

## Configuration Types

### CirculatingSupplyConfig

- **tokenAddress**: The contract address of your token
- **lockedAddresses**: Array of addresses holding locked tokens (vesting, staking, etc.)
- **burnedAddresses**: Array of addresses holding burned tokens
- **treasuryAddresses**: Array of treasury/company addresses
- **teamAddresses**: Array of team member addresses
- **customExclusions**: Array of custom exclusions with optional percentage

### Custom Exclusions

```typescript
{
  address: string;        // The address to exclude
  reason: string;        // Reason for exclusion
  percentage?: number;    // Optional: only exclude this percentage (1-100)
}
```

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": "Error type",
  "message": "Detailed error message"
}
```

Common HTTP status codes:
- `200`: Success
- `400`: Bad Request (invalid parameters)
- `404`: Token configuration not found
- `500`: Internal Server Error

## Development

### Project Structure

```
src/
├── config/
│   └── tokenConfigs.example.ts    # Example configurations
├── controllers/
│   └── TokenController.ts         # API controllers
├── middleware/
│   ├── errorHandler.ts           # Error handling middleware
│   └── validation.ts             # Request validation
├── routes/
│   └── tokenRoutes.ts           # API routes
├── services/
│   ├── CirculatingSupplyService.ts  # Circulating supply calculation
│   ├── ContractConfigService.ts     # Configuration management
│   ├── PolygonService.ts           # Polygon blockchain interaction
│   └── TokenService.ts             # Main token service
└── index.ts                     # Application entry point
```

### Adding New Features

1. **New Token Types**: Extend the `TokenConfig` interface
2. **Custom Calculations**: Add methods to `CirculatingSupplyService`
3. **New Endpoints**: Add routes in `tokenRoutes.ts` and methods in `TokenController.ts`
4. **Additional Networks**: Extend `PolygonService` or create new network services

## Production Considerations

1. **RPC Rate Limits**: Use premium RPC providers for production
2. **Caching**: Implement Redis caching for frequently accessed data
3. **Monitoring**: Add logging and monitoring for blockchain interactions
4. **Security**: Implement authentication and rate limiting
5. **Error Recovery**: Add retry logic for blockchain calls

## Support

For questions or issues:
1. Check the example configurations in `src/config/tokenConfigs.example.ts`
2. Review the API documentation above
3. Test with the health check endpoint: `GET /health`
