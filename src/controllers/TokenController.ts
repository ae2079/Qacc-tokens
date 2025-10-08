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
}