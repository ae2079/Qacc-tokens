
export interface UnlockStream {
  totalAmount: string; // Total amount to be unlocked (in wei as string)
  startDate: string;
  endDate: string;
  startTimestamp: number;
  endTimestamp: number;
  dailyUnlockRate: number;
  cliffEndDate: string;
  cliffEndTimestamp: number;
}

export interface TokenConfig {
  ticker: string;
  tokenAddress: string;
  bondingCurveAddress: string;
  teamAmount: string; // Team amount in wei as string
  arbBotAmount: string; // Arb bot amount in wei as string
  unlockStreams: UnlockStream[];
  metadata?: {
    projectName: string;
    tokenName?: string;
    tokenSymbol?: string;
    tokenDecimals?: string;
    seasons: string[];
    batches: string[];
    orchestrator: string;
    collateralToken: string;
    mintWrapper: string;
    safe: string;
    nft: string;
    vestingStart: string;
    vestingCliff: number;
    vestingEnd: string;
    totalIssuanceAllocation: number;
    participantCount: number;
    generatedAt: string;
    combinedFrom: string[];
  };
}

export class ContractConfigService {
  private tokenConfigs: Map<string, TokenConfig> = new Map();

  constructor() {
    this.loadDefaultConfigs();
  }

  /**
   * Add or update a token configuration
   */
  addTokenConfig(config: TokenConfig): void {
    this.tokenConfigs.set(config.ticker.toLowerCase(), config);
    console.log(`Added configuration for token: ${config.ticker}`);
  }

  /**
   * Get token configuration by ticker
   */
  getTokenConfig(ticker: string): TokenConfig | undefined {
    return this.tokenConfigs.get(ticker.toLowerCase());
  }

  /**
   * Get all token configurations
   */
  getAllTokenConfigs(): TokenConfig[] {
    return Array.from(this.tokenConfigs.values());
  }

  /**
   * Remove token configuration
   */
  removeTokenConfig(ticker: string): boolean {
    return this.tokenConfigs.delete(ticker.toLowerCase());
  }



  /**
   * Validate token configuration
   */
  validateTokenConfig(config: TokenConfig): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!config.ticker || config.ticker.trim() === '') {
      errors.push('Token ticker is required');
    }

    if (!config.tokenAddress || config.tokenAddress.trim() === '') {
      errors.push('Token address is required');
    }

    if (!this.isValidEthereumAddress(config.tokenAddress)) {
      errors.push('Invalid token address format');
    }

    if (!config.bondingCurveAddress || config.bondingCurveAddress.trim() === '') {
      errors.push('Bonding curve address is required');
    }

    if (!this.isValidEthereumAddress(config.bondingCurveAddress)) {
      errors.push('Invalid bonding curve address format');
    }

        // Validate amounts (now wei strings)
        if (config.teamAmount && (typeof config.teamAmount !== 'string' || !/^\d+$/.test(config.teamAmount))) {
          errors.push('Team amount must be a valid wei string');
        }
        
        if (config.arbBotAmount && (typeof config.arbBotAmount !== 'string' || !/^\d+$/.test(config.arbBotAmount))) {
          errors.push('Arb bot amount must be a valid wei string');
        }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Check if address is a valid Ethereum address
   */
  private isValidEthereumAddress(address: string): boolean {
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  }

  /**
   * Load default configurations from generated config file
   */
  private loadDefaultConfigs(): void {
    try {
      // Import the generated configurations
      const { generatedTokenConfigs } = require('../config/tokenConfigs.generated');
      
      // Load each configuration
      generatedTokenConfigs.forEach((config: TokenConfig) => {
        this.addTokenConfig(config);
      });
      
      console.log(`Loaded ${generatedTokenConfigs.length} token configurations`);
    } catch (error) {
      console.error('Error loading generated configurations:', error);
      console.log('No generated configurations found, starting with empty config');
    }
  }

  /**
   * Export configurations to JSON
   */
  exportConfigs(): string {
    const configs = Array.from(this.tokenConfigs.values());
    return JSON.stringify(configs, null, 2);
  }

  /**
   * Import configurations from JSON
   */
  importConfigs(jsonConfigs: string): { success: boolean; errors: string[] } {
    try {
      const configs: TokenConfig[] = JSON.parse(jsonConfigs);
      const errors: string[] = [];

      configs.forEach((config, index) => {
        const validation = this.validateTokenConfig(config);
        if (validation.isValid) {
          this.addTokenConfig(config);
        } else {
          errors.push(`Config ${index}: ${validation.errors.join(', ')}`);
        }
      });

      return {
        success: errors.length === 0,
        errors
      };
    } catch (error) {
      return {
        success: false,
        errors: [`Invalid JSON format: ${error instanceof Error ? error.message : 'Unknown error'}`]
      };
    }
  }

  /**
   * Get configuration summary
   */
  getConfigSummary(): {
    totalTokens: number;
    tokens: Array<{
      ticker: string;
      tokenAddress: string;
      bondingCurveAddress: string;
      teamAmount: string;
      arbBotAmount: string;
      unlockStreamsCount: number;
    }>;
  } {
    const tokens = Array.from(this.tokenConfigs.values()).map(config => ({
      ticker: config.ticker,
      tokenAddress: config.tokenAddress,
      bondingCurveAddress: config.bondingCurveAddress,
      teamAmount: config.teamAmount,
      arbBotAmount: config.arbBotAmount,
      unlockStreamsCount: config.unlockStreams.length
    }));

    return {
      totalTokens: tokens.length,
      tokens
    };
  }
}
