import { Request, Response } from 'express';
import { TokenService } from '../services/TokenService';

export class TokenController {
  private tokenService: TokenService;

  constructor() {
    this.tokenService = new TokenService();
  }

  /**
   * Get circulating supply for a token
   */
  async getCirculatingSupply(req: Request, res: Response): Promise<void> {
    try {
      const { tokenTicker } = req.params;
      const circulatingSupply = await this.tokenService.getCirculatingSupply(tokenTicker);
      
      res.json({
        success: true,
        data: {
          tokenTicker,
          circulatingSupply,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error getting circulating supply:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch circulating supply',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Get total supply for a token
   */
  async getTotalSupply(req: Request, res: Response): Promise<void> {
    try {
      const { tokenTicker } = req.params;
      const totalSupply = await this.tokenService.getTotalSupply(tokenTicker);
      
      res.json({
        success: true,
        data: {
          tokenTicker,
          totalSupply,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error getting total supply:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch total supply',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}
