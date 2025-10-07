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
      teamAddresses: [
        // Add team addresses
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
      teamAddresses: [
        // Add team addresses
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
 *    - teamAddresses: Team member addresses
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
 *     teamAddresses: [
 *       '0x4444444444444444444444444444444444444444', // Team wallet 1
 *       '0x5555555555555555555555555555555555555555', // Team wallet 2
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
