import { TokenConfig } from '../services/ContractConfigService';

/**
 * Example token configurations for Polygon network
 * Replace these with your actual token configurations
 */

export const exampleTokenConfigs: TokenConfig[] = [
  {
    ticker: 'USDC',
    name: 'USD Coin',
    contractAddress: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174', // USDC on Polygon
    bondingCurveAddress: '0x0000000000000000000000000000000000000000', // Replace with actual bonding curve address
    network: 'polygon',
    circulatingSupplyConfig: {
      tokenAddress: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
      lockedAddresses: [
        // Add addresses that hold locked USDC tokens
      ],
      burnedAddresses: [
        '0x000000000000000000000000000000000000dEaD', // Common burn address
      ],
      treasuryAddresses: [
        // Add treasury addresses
      ],
      teamAmount: '1000000000000000000000000', // Manual team amount (1M tokens) - to be excluded
      arbBotAmount: '500000000000000000000000', // Manual arb bot amount (500K tokens) - to be added
      unlockStreams: [
        {
          totalAmount: '2000000000000000000000000', // 2M tokens total
          startDate: '2024-01-01T00:00:00Z', // Start date
          endDate: '2025-01-01T00:00:00Z', // End date (1 year linear unlock)
          description: 'Team vesting schedule'
        },
        {
          totalAmount: '1000000000000000000000000', // 1M tokens total
          startDate: '2024-06-01T00:00:00Z', // Start date
          endDate: '2026-06-01T00:00:00Z', // End date (2 year linear unlock)
          description: 'Advisor vesting schedule'
        }
      ],
      customExclusions: [
        // Add custom exclusions with reasons
        // {
        //   address: '0x1234567890123456789012345678901234567890',
        //   reason: 'Vesting contract - 50% locked',
        //   percentage: 50
        // }
      ]
    }
  },
  {
    ticker: 'MATIC',
    name: 'Polygon',
    contractAddress: '0x0000000000000000000000000000000000001010', // Native MATIC
    bondingCurveAddress: '0x0000000000000000000000000000000000000000', // Replace with actual bonding curve address
    network: 'polygon',
    circulatingSupplyConfig: {
      tokenAddress: '0x0000000000000000000000000000000000001010',
      lockedAddresses: [
        // Add addresses that hold locked MATIC tokens
      ],
      burnedAddresses: [
        '0x000000000000000000000000000000000000dEaD',
      ],
      treasuryAddresses: [
        // Add treasury addresses
      ],
      teamAmount: '2000000000000000000000000', // Manual team amount (2M tokens) - to be excluded
      arbBotAmount: '1000000000000000000000000', // Manual arb bot amount (1M tokens) - to be added
      unlockStreams: [
        {
          totalAmount: '5000000000000000000000000', // 5M tokens total
          startDate: '2024-03-01T00:00:00Z', // Start date
          endDate: '2027-03-01T00:00:00Z', // End date (3 year linear unlock)
          description: 'Long-term vesting schedule'
        }
      ],
      customExclusions: [
        // Add custom exclusions
      ]
    }
  }
];

/**
 * How to add your token configuration:
 * 
 * 1. Create a new TokenConfig object
 * 2. Set the ticker, name, contract address, and bonding curve address
 * 3. Configure the circulatingSupplyConfig with:
 *    - tokenAddress: The contract address of your token
 *    - lockedAddresses: Addresses that hold locked tokens (vesting, staking, etc.)
 *    - burnedAddresses: Addresses that hold burned tokens
 *    - treasuryAddresses: Treasury/company addresses
 *    - teamAmount: Manual team token amount (to be excluded from circulating supply)
 *    - arbBotAmount: Manual arb bot token amount (to be added to circulating supply)
 *    - unlockStreams: Array of unlock streams for calculating locked tokens
 *    - customExclusions: Custom exclusions with optional percentage
 * 4. Add the configuration to the ContractConfigService
 */

/**
 * Example of how to add a token configuration programmatically:
 * 
 * const myTokenConfig: TokenConfig = {
 *   ticker: 'MYTOKEN',
 *   name: 'My Token',
 *   contractAddress: '0x1234567890123456789012345678901234567890',
 *   bondingCurveAddress: '0x9876543210987654321098765432109876543210',
 *   network: 'polygon',
 *   circulatingSupplyConfig: {
 *     tokenAddress: '0x1234567890123456789012345678901234567890',
 *     lockedAddresses: [
 *       '0x1111111111111111111111111111111111111111', // Vesting contract
 *       '0x2222222222222222222222222222222222222222', // Staking contract
 *     ],
 *     burnedAddresses: [
 *       '0x000000000000000000000000000000000000dEaD',
 *     ],
 *     treasuryAddresses: [
 *       '0x3333333333333333333333333333333333333333', // Treasury wallet
 *     ],
 *     teamAmount: '1500000000000000000000000', // Manual team amount (1.5M tokens) - to be excluded
 *     arbBotAmount: '750000000000000000000000', // Manual arb bot amount (750K tokens) - to be added
 *     unlockStreams: [
 *       {
 *         totalAmount: '3000000000000000000000000', // 3M tokens total
 *         startDate: '2024-01-01T00:00:00Z',
 *         endDate: '2025-01-01T00:00:00Z',
 *         description: 'Team vesting schedule'
 *       }
 *     ],
 *     customExclusions: [
 *       {
 *         address: '0x6666666666666666666666666666666666666666',
 *         reason: 'Partnership allocation - 25% locked',
 *         percentage: 25
 *       }
 *     ]
 *   }
 * };
 * 
 * // Add to service
 * tokenService.addTokenConfig(myTokenConfig);
 */
