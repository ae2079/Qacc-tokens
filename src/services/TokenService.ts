import { PolygonService } from './PolygonService';
import { CirculatingSupplyService, CirculatingSupplyResult } from './CirculatingSupplyService';
import { ContractConfigService, TokenConfig } from './ContractConfigService';

export class TokenService {
  private polygonService: PolygonService;
  private circulatingSupplyService: CirculatingSupplyService;
  private contractConfigService: ContractConfigService;

  constructor() {
    this.polygonService = new PolygonService();
    this.circulatingSupplyService = new CirculatingSupplyService();
    this.contractConfigService = new ContractConfigService();
  }

  /**
   * Get circulating supply for a token using Polygon blockchain
   */
  async getCirculatingSupply(tokenTicker: string): Promise<string> {
    try {
      console.log(`Fetching circulating supply for token: ${tokenTicker}`);
      
      // Calculate circulating supply using the token ticker
      const result = await this.circulatingSupplyService.calculateCirculatingSupply(tokenTicker);
      
      return result.circulatingSupply;
    } catch (error) {
      console.error('Error fetching circulating supply:', error);
      throw new Error(`Failed to fetch circulating supply: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get total supply for a token using bonding curve contract
   */
  async getTotalSupply(tokenTicker: string): Promise<string> {
    try {
      console.log(`Fetching total supply for token: ${tokenTicker}`);
      
      // Get token configuration
      const tokenConfig = this.contractConfigService.getTokenConfig(tokenTicker);
      
      if (!tokenConfig) {
        throw new Error(`No configuration found for token: ${tokenTicker}`);
      }

      // Get virtual collateral supply from bonding curve contract
      const virtualSupply = await this.polygonService.getVirtualCollateralSupply(tokenConfig.bondingCurveAddress);
      
      return virtualSupply;
    } catch (error) {
      console.error('Error fetching total supply:', error);
      throw new Error(`Failed to fetch total supply: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get detailed circulating supply information
   */
  async getDetailedCirculatingSupply(tokenTicker: string): Promise<CirculatingSupplyResult> {
    try {
      console.log(`Fetching detailed circulating supply for token: ${tokenTicker}`);
      
      return await this.circulatingSupplyService.calculateCirculatingSupply(tokenTicker);
    } catch (error) {
      console.error('Error fetching detailed circulating supply:', error);
      throw new Error(`Failed to fetch detailed circulating supply: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Add or update token configuration
   */
  addTokenConfig(config: TokenConfig): void {
    this.contractConfigService.addTokenConfig(config);
  }

  /**
   * Get token configuration
   */
  getTokenConfig(tokenTicker: string): TokenConfig | undefined {
    return this.contractConfigService.getTokenConfig(tokenTicker);
  }

  /**
   * Get all token configurations
   */
  getAllTokenConfigs(): TokenConfig[] {
    return this.contractConfigService.getAllTokenConfigs();
  }

}
