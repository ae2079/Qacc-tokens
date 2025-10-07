import { PolygonService, TokenContractInfo } from './PolygonService';
import { ContractConfigService } from './ContractConfigService';

export interface UnlockStream {
  totalAmount: string; // Total amount to be unlocked
  startDate: string; // Start date in ISO format (e.g., "2024-01-01T00:00:00Z")
  endDate: string; // End date in ISO format (e.g., "2025-01-01T00:00:00Z")
  description?: string; // Optional description of the stream
}

export interface CirculatingSupplyConfig {
  tokenAddress: string;
  lockedAddresses?: string[];
  burnedAddresses?: string[];
  treasuryAddresses?: string[];
  teamAmount?: string; // Manual team token amount (to be excluded)
  arbBotAmount?: string; // Manual arb bot token amount (to be added)
  unlockStreams?: UnlockStream[]; // Unlock streams for calculating locked tokens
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
  teamAmount: string; // Manual team amount from config
  arbBotAmount: string; // Manual arb bot amount from config
  streamBasedLockedAmount: string; // Locked amount calculated from unlock streams
  unlockStreams: Array<{
    totalAmount: string;
    lockedAmount: string;
    unlockedAmount: string;
    startDate: string;
    endDate: string;
    description?: string;
  }>;
  customExclusions: Array<{
    address: string;
    amount: string;
    reason: string;
  }>;
  calculationDetails: {
    totalExcluded: string;
    totalAdded: string;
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
      
      // Calculate amounts to be excluded from circulating supply
      let totalExcluded = BigInt(0);
      let totalAdded = BigInt(0);

      // Get manual team amount (to be excluded)
      const teamAmount = this.getTeamAmount(tokenConfig.circulatingSupplyConfig.teamAmount);
      totalExcluded += BigInt(teamAmount);

      // Get manual arb bot amount (to be added to circulating supply)
      const arbBotAmount = this.getArbBotAmount(tokenConfig.circulatingSupplyConfig.arbBotAmount);
      totalAdded += BigInt(arbBotAmount);

      // Calculate locked amounts from unlock streams
      const streamResult = this.calculateStreamBasedLockedAmount(tokenConfig.circulatingSupplyConfig.unlockStreams || []);
      const streamBasedLockedAmount = streamResult.totalLocked;
      totalExcluded += BigInt(streamBasedLockedAmount);

      // Calculate other locked amounts (from addresses)
      const lockedAmount = await this.calculateLockedAmount(tokenConfig.contractAddress, tokenConfig.circulatingSupplyConfig.lockedAddresses || []);
      totalExcluded += BigInt(lockedAmount);

      // Calculate burned amounts
      const burnedAmount = await this.calculateBurnedAmount(tokenConfig.contractAddress, tokenConfig.circulatingSupplyConfig.burnedAddresses || []);
      totalExcluded += BigInt(burnedAmount);

      // Calculate treasury amounts
      const treasuryAmount = await this.calculateTreasuryAmount(tokenConfig.contractAddress, tokenConfig.circulatingSupplyConfig.treasuryAddresses || []);
      totalExcluded += BigInt(treasuryAmount);

      // Calculate custom exclusions
      const customExclusions = await this.calculateCustomExclusions(tokenConfig.contractAddress, tokenConfig.circulatingSupplyConfig.customExclusions || []);
      customExclusions.forEach(exclusion => {
        totalExcluded += BigInt(exclusion.amount);
      });

      // Calculate circulating supply: totalSupply - teamAmount + arbBotAmount - lockedAmounts
      const circulatingSupply = (BigInt(totalSupply) - totalExcluded + totalAdded).toString();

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
        arbBotAmount,
        streamBasedLockedAmount,
        unlockStreams: streamResult.streamDetails,
        customExclusions,
        calculationDetails: {
          totalExcluded: totalExcluded.toString(),
          totalAdded: totalAdded.toString(),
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
   * Get manual team amount from config
   */
  private getTeamAmount(teamAmount?: string): string {
    return teamAmount || '0';
  }

  /**
   * Get manual arb bot amount from config
   */
  private getArbBotAmount(arbBotAmount?: string): string {
    return arbBotAmount || '0';
  }

  /**
   * Calculate locked tokens based on unlock streams
   */
  private calculateStreamBasedLockedAmount(unlockStreams: UnlockStream[]): {
    totalLocked: string;
    streamDetails: Array<{
      totalAmount: string;
      lockedAmount: string;
      unlockedAmount: string;
      startDate: string;
      endDate: string;
      description?: string;
    }>;
  } {
    if (unlockStreams.length === 0) {
      return {
        totalLocked: '0',
        streamDetails: []
      };
    }

    const currentTime = new Date();
    let totalLocked = BigInt(0);
    const streamDetails: Array<{
      totalAmount: string;
      lockedAmount: string;
      unlockedAmount: string;
      startDate: string;
      endDate: string;
      description?: string;
    }> = [];

    for (const stream of unlockStreams) {
      const streamResult = this.calculateStreamLockedAmount(stream, currentTime);
      totalLocked += BigInt(streamResult.lockedAmount);
      
      streamDetails.push({
        totalAmount: stream.totalAmount,
        lockedAmount: streamResult.lockedAmount,
        unlockedAmount: streamResult.unlockedAmount,
        startDate: stream.startDate,
        endDate: stream.endDate,
        description: stream.description
      });
    }

    return {
      totalLocked: totalLocked.toString(),
      streamDetails
    };
  }

  /**
   * Calculate locked amount for a single unlock stream at current time
   */
  private calculateStreamLockedAmount(stream: UnlockStream, currentTime: Date): {
    lockedAmount: string;
    unlockedAmount: string;
  } {
    const startDate = new Date(stream.startDate);
    const endDate = new Date(stream.endDate);
    const totalAmount = BigInt(stream.totalAmount);

    // If current time is before start date, all tokens are locked
    if (currentTime < startDate) {
      return {
        lockedAmount: stream.totalAmount,
        unlockedAmount: '0'
      };
    }

    // If current time is after end date, all tokens are unlocked
    if (currentTime >= endDate) {
      return {
        lockedAmount: '0',
        unlockedAmount: stream.totalAmount
      };
    }

    // Calculate linear unlock progress
    const totalDuration = endDate.getTime() - startDate.getTime();
    const elapsedTime = currentTime.getTime() - startDate.getTime();
    const progress = elapsedTime / totalDuration;

    // Calculate unlocked amount (linear unlock)
    const unlockedAmount = (totalAmount * BigInt(Math.floor(progress * 10000))) / BigInt(10000);
    const lockedAmount = totalAmount - unlockedAmount;

    return {
      lockedAmount: lockedAmount.toString(),
      unlockedAmount: unlockedAmount.toString()
    };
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
