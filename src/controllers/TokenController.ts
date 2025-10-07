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

  /**
   * Get detailed circulating supply information
   */
  async getDetailedCirculatingSupply(req: Request, res: Response): Promise<void> {
    try {
      const { tokenTicker } = req.params;
      const detailedInfo = await this.tokenService.getDetailedCirculatingSupply(tokenTicker);
      
      res.json({
        success: true,
        data: detailedInfo
      });
    } catch (error) {
      console.error('Error getting detailed circulating supply:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch detailed circulating supply',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }


  /**
   * Get all token configurations
   */
  async getAllTokenConfigs(_req: Request, res: Response): Promise<void> {
    try {
      const configs = this.tokenService.getAllTokenConfigs();
      
      res.json({
        success: true,
        data: {
          totalTokens: configs.length,
          tokens: configs.map(config => ({
            ticker: config.ticker,
            name: config.name,
            contractAddress: config.contractAddress,
            bondingCurveAddress: config.bondingCurveAddress,
            network: config.network
          }))
        }
      });
    } catch (error) {
      console.error('Error getting token configurations:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch token configurations',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Add or update token configuration
   */
  async addTokenConfig(req: Request, res: Response): Promise<void> {
    try {
      const config = req.body;
      
      // Basic validation
      if (!config.ticker || !config.name || !config.contractAddress || !config.bondingCurveAddress) {
        res.status(400).json({
          success: false,
          error: 'Missing required fields: ticker, name, contractAddress, bondingCurveAddress'
        });
        return;
      }

      this.tokenService.addTokenConfig(config);
      
      res.json({
        success: true,
        message: `Token configuration added for ${config.ticker}`,
        data: {
          ticker: config.ticker,
          name: config.name,
          contractAddress: config.contractAddress,
          bondingCurveAddress: config.bondingCurveAddress,
          network: config.network || 'polygon'
        }
      });
    } catch (error) {
      console.error('Error adding token configuration:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to add token configuration',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }


}
