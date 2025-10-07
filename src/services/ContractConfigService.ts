import { CirculatingSupplyConfig } from './CirculatingSupplyService';

export interface TokenConfig {
  ticker: string;
  name: string;
  contractAddress: string;
  bondingCurveAddress: string;
  network: 'polygon' | 'ethereum' | 'bsc';
  circulatingSupplyConfig: CirculatingSupplyConfig;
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
   * Update circulating supply configuration for a token
   */
  updateCirculatingSupplyConfig(ticker: string, config: CirculatingSupplyConfig): boolean {
    const tokenConfig = this.tokenConfigs.get(ticker.toLowerCase());
    if (tokenConfig) {
      tokenConfig.circulatingSupplyConfig = config;
      return true;
    }
    return false;
  }


  /**
   * Validate token configuration
   */
  validateTokenConfig(config: TokenConfig): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!config.ticker || config.ticker.trim() === '') {
      errors.push('Token ticker is required');
    }

    if (!config.name || config.name.trim() === '') {
      errors.push('Token name is required');
    }

    if (!config.contractAddress || config.contractAddress.trim() === '') {
      errors.push('Contract address is required');
    }

    if (!this.isValidEthereumAddress(config.contractAddress)) {
      errors.push('Invalid contract address format');
    }

    if (!config.bondingCurveAddress || config.bondingCurveAddress.trim() === '') {
      errors.push('Bonding curve address is required');
    }

    if (!this.isValidEthereumAddress(config.bondingCurveAddress)) {
      errors.push('Invalid bonding curve address format');
    }

    if (!config.circulatingSupplyConfig) {
      errors.push('Circulating supply configuration is required');
    }

    if (config.circulatingSupplyConfig && !this.isValidEthereumAddress(config.circulatingSupplyConfig.tokenAddress)) {
      errors.push('Invalid token address in circulating supply configuration');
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
   * Load default configurations (you can add your token configs here)
   */
  private loadDefaultConfigs(): void {
    // Example configuration - replace with your actual token configurations
    // const exampleConfig: TokenConfig = {
    //   ticker: 'EXAMPLE',
    //   name: 'Example Token',
    //   contractAddress: '0x0000000000000000000000000000000000000000', // Replace with actual address
    //   network: 'polygon',
    //   circulatingSupplyConfig: {
    //     tokenAddress: '0x0000000000000000000000000000000000000000', // Replace with actual address
    //     lockedAddresses: [
    //       // Add addresses that hold locked tokens
    //     ],
    //     burnedAddresses: [
    //       // Add addresses that hold burned tokens (like 0x000000000000000000000000000000000000dEaD)
    //     ],
    //     treasuryAddresses: [
    //       // Add treasury addresses
    //     ],
    //     teamAddresses: [
    //       // Add team addresses
    //     ],
    //     customExclusions: [
    //       // Add custom exclusions with reasons
    //     ]
    //   }
    // };

    // Uncomment and modify this line when you have actual token configurations
    // this.addTokenConfig(exampleConfig);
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
      name: string;
      contractAddress: string;
      bondingCurveAddress: string;
      network: string;
    }>;
  } {
    const tokens = Array.from(this.tokenConfigs.values()).map(config => ({
      ticker: config.ticker,
      name: config.name,
      contractAddress: config.contractAddress,
      bondingCurveAddress: config.bondingCurveAddress,
      network: config.network
    }));

    return {
      totalTokens: tokens.length,
      tokens
    };
  }
}
