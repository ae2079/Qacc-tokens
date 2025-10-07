import { PolygonService, TokenContractInfo } from './PolygonService';
import { ContractConfigService } from './ContractConfigService';

export interface CirculatingSupplyConfig {
  tokenAddress: string;
  lockedAddresses?: string[];
  burnedAddresses?: string[];
  treasuryAddresses?: string[];
  teamAddresses?: string[];
  customExclusions?: Array<{
    address: string;
    reason: string;
    percentage?: number; // If only a percentage should be excluded
  }>;
}

export interface CirculatingSupplyResult {
  tokenInfo: TokenContractInfo;
  totalSupply: string;
  circulatingSupply: string;
  lockedAmount: string;
  burnedAmount: string;
  treasuryAmount: string;
  teamAmount: string;
  customExclusions: Array<{
    address: string;
    amount: string;
    reason: string;
  }>;
  calculationDetails: {
    totalExcluded: string;
    circulatingPercentage: number;
    excludedPercentage: number;
  };
  timestamp: string;
}

export class CirculatingSupplyService {
  private polygonService: PolygonService;
  private contractConfigService: ContractConfigService;

  constructor() {
    this.polygonService = new PolygonService();
    this.contractConfigService = new ContractConfigService();
  }

  /**
   * Calculate circulating supply for a token based on configuration
   */
  async calculateCirculatingSupply(tokenTicker: string): Promise<CirculatingSupplyResult> {
    try {
      console.log(`Calculating circulating supply for token: ${tokenTicker}`);

      // Get token configuration
      const tokenConfig = this.contractConfigService.getTokenConfig(tokenTicker);
      
      if (!tokenConfig) {
        throw new Error(`No configuration found for token: ${tokenTicker}`);
      }

      // Get token information
      const tokenInfo = await this.polygonService.getTokenInfo(tokenConfig.contractAddress);
      
      // Get total supply from bonding curve contract
      const totalSupply = await this.polygonService.getVirtualCollateralSupply(tokenConfig.bondingCurveAddress);
      let totalExcluded = BigInt(0);

      // Calculate locked amounts
      const lockedAmount = await this.calculateLockedAmount(tokenConfig.contractAddress, tokenConfig.circulatingSupplyConfig.lockedAddresses || []);
      totalExcluded += BigInt(lockedAmount);

      // Calculate burned amounts
      const burnedAmount = await this.calculateBurnedAmount(tokenConfig.contractAddress, tokenConfig.circulatingSupplyConfig.burnedAddresses || []);
      totalExcluded += BigInt(burnedAmount);

      // Calculate treasury amounts
      const treasuryAmount = await this.calculateTreasuryAmount(tokenConfig.contractAddress, tokenConfig.circulatingSupplyConfig.treasuryAddresses || []);
      totalExcluded += BigInt(treasuryAmount);

      // Calculate team amounts
      const teamAmount = await this.calculateTeamAmount(tokenConfig.contractAddress, tokenConfig.circulatingSupplyConfig.teamAddresses || []);
      totalExcluded += BigInt(teamAmount);

      // Calculate custom exclusions
      const customExclusions = await this.calculateCustomExclusions(tokenConfig.contractAddress, tokenConfig.circulatingSupplyConfig.customExclusions || []);
      customExclusions.forEach(exclusion => {
        totalExcluded += BigInt(exclusion.amount);
      });

      // Calculate circulating supply
      const circulatingSupply = (BigInt(totalSupply) - totalExcluded).toString();

      // Calculate percentages
      const totalSupplyBigInt = BigInt(totalSupply);
      const circulatingPercentage = totalSupplyBigInt > 0 
        ? (Number(circulatingSupply) / Number(totalSupply)) * 100 
        : 0;
      const excludedPercentage = totalSupplyBigInt > 0 
        ? (Number(totalExcluded.toString()) / Number(totalSupply)) * 100 
        : 0;

      return {
        tokenInfo,
        totalSupply,
        circulatingSupply,
        lockedAmount,
        burnedAmount,
        treasuryAmount,
        teamAmount,
        customExclusions,
        calculationDetails: {
          totalExcluded: totalExcluded.toString(),
          circulatingPercentage: Number(circulatingPercentage.toFixed(2)),
          excludedPercentage: Number(excludedPercentage.toFixed(2))
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error calculating circulating supply:', error);
      throw new Error(`Failed to calculate circulating supply: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Calculate locked token amounts
   */
  private async calculateLockedAmount(tokenAddress: string, lockedAddresses: string[]): Promise<string> {
    if (lockedAddresses.length === 0) return '0';

    try {
      const balances = await this.polygonService.getMultipleTokenBalances(tokenAddress, lockedAddresses);
      const totalLocked = balances.reduce((sum, balance) => sum + BigInt(balance.balance), BigInt(0));
      return totalLocked.toString();
    } catch (error) {
      console.error('Error calculating locked amount:', error);
      return '0';
    }
  }

  /**
   * Calculate burned token amounts
   */
  private async calculateBurnedAmount(tokenAddress: string, burnedAddresses: string[]): Promise<string> {
    if (burnedAddresses.length === 0) return '0';

    try {
      const balances = await this.polygonService.getMultipleTokenBalances(tokenAddress, burnedAddresses);
      const totalBurned = balances.reduce((sum, balance) => sum + BigInt(balance.balance), BigInt(0));
      return totalBurned.toString();
    } catch (error) {
      console.error('Error calculating burned amount:', error);
      return '0';
    }
  }

  /**
   * Calculate treasury token amounts
   */
  private async calculateTreasuryAmount(tokenAddress: string, treasuryAddresses: string[]): Promise<string> {
    if (treasuryAddresses.length === 0) return '0';

    try {
      const balances = await this.polygonService.getMultipleTokenBalances(tokenAddress, treasuryAddresses);
      const totalTreasury = balances.reduce((sum, balance) => sum + BigInt(balance.balance), BigInt(0));
      return totalTreasury.toString();
    } catch (error) {
      console.error('Error calculating treasury amount:', error);
      return '0';
    }
  }

  /**
   * Calculate team token amounts
   */
  private async calculateTeamAmount(tokenAddress: string, teamAddresses: string[]): Promise<string> {
    if (teamAddresses.length === 0) return '0';

    try {
      const balances = await this.polygonService.getMultipleTokenBalances(tokenAddress, teamAddresses);
      const totalTeam = balances.reduce((sum, balance) => sum + BigInt(balance.balance), BigInt(0));
      return totalTeam.toString();
    } catch (error) {
      console.error('Error calculating team amount:', error);
      return '0';
    }
  }

  /**
   * Calculate custom exclusions
   */
  private async calculateCustomExclusions(
    tokenAddress: string, 
    customExclusions: Array<{ address: string; reason: string; percentage?: number }>
  ): Promise<Array<{ address: string; amount: string; reason: string }>> {
    if (customExclusions.length === 0) return [];

    try {
      const addresses = customExclusions.map(exclusion => exclusion.address);
      const balances = await this.polygonService.getMultipleTokenBalances(tokenAddress, addresses);

      return balances.map((balance, index) => {
        const exclusion = customExclusions[index];
        let amount = balance.balance;

        // If percentage is specified, calculate partial exclusion
        if (exclusion.percentage && exclusion.percentage < 100) {
          const partialAmount = (BigInt(balance.balance) * BigInt(exclusion.percentage)) / BigInt(100);
          amount = partialAmount.toString();
        }

        return {
          address: balance.address,
          amount,
          reason: exclusion.reason
        };
      });
    } catch (error) {
      console.error('Error calculating custom exclusions:', error);
      return [];
    }
  }

  /**
   * Get formatted circulating supply with token decimals
   */
  async getFormattedCirculatingSupply(tokenTicker: string): Promise<{
    circulatingSupply: string;
    totalSupply: string;
    formattedCirculatingSupply: string;
    formattedTotalSupply: string;
    tokenInfo: TokenContractInfo;
  }> {
    const result = await this.calculateCirculatingSupply(tokenTicker);
    
    const formattedCirculatingSupply = this.polygonService.formatTokenAmount(
      result.circulatingSupply, 
      result.tokenInfo.decimals
    );
    
    const formattedTotalSupply = this.polygonService.formatTokenAmount(
      result.totalSupply, 
      result.tokenInfo.decimals
    );

    return {
      circulatingSupply: result.circulatingSupply,
      totalSupply: result.totalSupply,
      formattedCirculatingSupply,
      formattedTotalSupply,
      tokenInfo: result.tokenInfo
    };
  }
}
