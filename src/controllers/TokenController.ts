import { Request, Response } from 'express';
import { TokenService } from '../services/TokenService';

export class TokenController {
  private tokenService: TokenService;

  constructor() {
    this.tokenService = new TokenService();
  }

  /**
   * Get token supply in wei format
   */
  async getTotalSupply(req: Request, res: Response): Promise<void> {
    try {
      const { tokenTicker } = req.params;
      const result = await this.tokenService.getDetailedCirculatingSupply(tokenTicker);
      
      res.json({
        totalSupply: result.totalSupply,
        circulating: result.circulatingSupply
      });
    } catch (error) {
      console.error('Error getting token supply:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get token supply',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Get detailed token supply in decimal format for debugging
   */
  async getDetailedTokenSupply(req: Request, res: Response): Promise<void> {
    try {
      const { tokenTicker } = req.params;
      const result = await this.tokenService.getDetailedCirculatingSupply(tokenTicker);
      
      // Helper function to convert wei to decimal
      const weiToDecimal = (weiAmount: string | number): string => {
        const weiStr = weiAmount.toString();
        const weiBigInt = BigInt(weiStr);
        const divisor = BigInt('1000000000000000000'); // 1e18
        const quotient = weiBigInt / divisor;
        const remainder = weiBigInt % divisor;
        const decimal = Number(quotient) + Number(remainder) / Number(divisor);
        return decimal.toFixed(18);
      };
      
      const detailedResponse = {
        tokenTicker,
        timestamp: new Date().toISOString(),
        amounts: {
          totalSupply: {
            wei: result.totalSupply,
            decimal: weiToDecimal(result.totalSupply)
          },
          circulatingSupply: {
            wei: result.circulatingSupply,
            decimal: weiToDecimal(result.circulatingSupply)
          },
          teamAmount: {
            wei: result.teamAmount,
            decimal: weiToDecimal(result.teamAmount)
          },
          arbBotAmount: {
            wei: result.arbBotAmount,
            decimal: weiToDecimal(result.arbBotAmount)
          },
          streamBasedLockedAmount: {
            wei: result.streamBasedLockedAmount,
            decimal: weiToDecimal(result.streamBasedLockedAmount)
          }
        },
        calculation: {
          totalExcluded: {
            wei: result.calculationDetails.totalExcluded,
            decimal: weiToDecimal(result.calculationDetails.totalExcluded)
          },
          totalAdded: {
            wei: result.calculationDetails.totalAdded,
            decimal: weiToDecimal(result.calculationDetails.totalAdded)
          },
          circulatingPercentage: result.calculationDetails.circulatingPercentage,
          excludedPercentage: result.calculationDetails.excludedPercentage
        },
        unlockStreams: result.unlockStreams.map(stream => ({
          totalAmount: {
            wei: stream.totalAmount,
            decimal: weiToDecimal(stream.totalAmount)
          },
          lockedAmount: {
            wei: stream.lockedAmount,
            decimal: weiToDecimal(stream.lockedAmount)
          },
          unlockedAmount: {
            wei: stream.unlockedAmount,
            decimal: weiToDecimal(stream.unlockedAmount)
          },
          startDate: stream.startDate,
          endDate: stream.endDate,
          description: stream.description
        }))
      };
      
      res.json(detailedResponse);
    } catch (error) {
      console.error('Error getting detailed token supply:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get detailed token supply',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}