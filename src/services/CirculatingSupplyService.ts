import { PolygonService } from './PolygonService';
import { ContractConfigService } from './ContractConfigService';

export interface UnlockStream {
  totalAmount: string; // Total amount to be unlocked (in wei as string)
  startDate: string; // Start date in ISO format (e.g., "2024-01-01T00:00:00Z")
  endDate: string; // End date in ISO format (e.g., "2025-01-01T00:00:00Z")
  startTimestamp: number;
  endTimestamp: number;
  dailyUnlockRate: number;
  cliffEndDate: string;
  cliffEndTimestamp: number;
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
  totalSupply: string;
  circulatingSupply: string;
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

      // Get total supply from bonding curve contract (getVirtualIssuanceSupply returns amount in wei)
      const totalSupply = await this.polygonService.getVirtualIssuanceSupply(tokenConfig.bondingCurveAddress);
      
      // Calculate amounts to be excluded from circulating supply
      let totalExcluded = BigInt(0);
      let totalAdded = BigInt(0);

      // Get manual team amount (to be excluded) - already in wei
      const teamAmount = tokenConfig.teamAmount;
      totalExcluded += BigInt(teamAmount);

      // Get manual arb bot amount (to be added to circulating supply) - already in wei
      const arbBotAmount = tokenConfig.arbBotAmount;
      totalAdded += BigInt(arbBotAmount);

      // Calculate locked amounts from unlock streams
      const streamResult = this.calculateStreamBasedLockedAmount(tokenConfig.unlockStreams || []);
      const streamBasedLockedAmount = streamResult.totalLocked;
      totalExcluded += BigInt(streamBasedLockedAmount);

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
        totalSupply,
        circulatingSupply,
        teamAmount: teamAmount.toString(),
        arbBotAmount: arbBotAmount.toString(),
        streamBasedLockedAmount,
        unlockStreams: streamResult.streamDetails,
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
        totalAmount: stream.totalAmount.toString(),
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
    // stream.totalAmount is already in wei as string
    const totalAmount = BigInt(stream.totalAmount);

    // If current time is before start date, all tokens are locked
    if (currentTime < startDate) {
      return {
        lockedAmount: totalAmount.toString(),
        unlockedAmount: '0'
      };
    }

    // If current time is after end date, all tokens are unlocked
    if (currentTime >= endDate) {
      return {
        lockedAmount: '0',
        unlockedAmount: totalAmount.toString()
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
   * Get formatted circulating supply with token decimals
   */
  async getFormattedCirculatingSupply(tokenTicker: string): Promise<{
    circulatingSupply: string;
    totalSupply: string;
    formattedCirculatingSupply: string;
    formattedTotalSupply: string;
  }> {
    const result = await this.calculateCirculatingSupply(tokenTicker);
    
    // Get token info separately for formatting
    const tokenConfig = this.contractConfigService.getTokenConfig(tokenTicker);
    if (!tokenConfig) {
      throw new Error(`Token configuration not found for ${tokenTicker}`);
    }
    
    const tokenInfo = await this.polygonService.getTokenInfo(tokenConfig.tokenAddress);
    
    const formattedCirculatingSupply = this.polygonService.formatTokenAmount(
      result.circulatingSupply, 
      tokenInfo.decimals
    );
    
    const formattedTotalSupply = this.polygonService.formatTokenAmount(
      result.totalSupply, 
      tokenInfo.decimals
    );

    return {
      circulatingSupply: result.circulatingSupply,
      totalSupply: result.totalSupply,
      formattedCirculatingSupply,
      formattedTotalSupply
    };
  }
}
