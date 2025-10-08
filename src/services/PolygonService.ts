import { ethers } from 'ethers';

export interface TokenContractInfo {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  totalSupply?: string;
  circulatingSupply?: string;
}


export class PolygonService {
  private provider: ethers.JsonRpcProvider;
  private readonly RPC_URL: string;

  constructor() {
    this.RPC_URL = process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com';
    this.provider = new ethers.JsonRpcProvider(this.RPC_URL);
  }


  /**
   * Get token information (symbol, name, decimals, total supply)
   */
  async getTokenInfo(tokenAddress: string): Promise<TokenContractInfo> {
    try {
      const tokenAbi = [
        'function decimals() view returns (uint8)',
        'function symbol() view returns (string)',
        'function name() view returns (string)',
        'function totalSupply() view returns (uint256)'
      ];

      const contract = new ethers.Contract(tokenAddress, tokenAbi, this.provider);
      
      const [decimals, symbol, name, totalSupply] = await Promise.all([
        contract.decimals(),
        contract.symbol(),
        contract.name(),
        contract.totalSupply()
      ]);

      return {
        address: tokenAddress,
        symbol,
        name,
        decimals: Number(decimals),
        totalSupply: totalSupply.toString()
      };
    } catch (error) {
      console.error(`Error getting token info for ${tokenAddress}:`, error);
      throw new Error(`Failed to get token info: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get virtual collateral supply from bonding curve contract
   */
  async getVirtualCollateralSupply(bondingCurveAddress: string): Promise<string> {
    try {
      const bondingCurveAbi = [
        'function getVirtualCollateralSupply() view returns (uint256)'
      ];

      const contract = new ethers.Contract(bondingCurveAddress, bondingCurveAbi, this.provider);
      const virtualSupply = await contract.getVirtualCollateralSupply();
      
      return virtualSupply.toString();
    } catch (error) {
      console.error(`Error getting virtual collateral supply from ${bondingCurveAddress}:`, error);
      throw new Error(`Failed to get virtual collateral supply: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get virtual issuance supply from bonding curve contract (amount in wei)
   */
  async getVirtualIssuanceSupply(bondingCurveAddress: string): Promise<string> {
    try {
      const bondingCurveAbi = [
        'function getVirtualIssuanceSupply() view returns (uint256)'
      ];

      const contract = new ethers.Contract(bondingCurveAddress, bondingCurveAbi, this.provider);
      const virtualSupply = await contract.getVirtualIssuanceSupply();
      
      return virtualSupply.toString();
    } catch (error) {
      console.error(`Error getting virtual issuance supply from ${bondingCurveAddress}:`, error);
      throw new Error(`Failed to get virtual issuance supply: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }


  /**
   * Get multiple token balances for multiple addresses (used for circulating supply calculation)
   */
  async getMultipleTokenBalances(
    tokenAddress: string,
    holderAddresses: string[]
  ): Promise<Array<{ address: string; balance: string }>> {
    try {
      const tokenAbi = ['function balanceOf(address owner) view returns (uint256)'];
      const contract = new ethers.Contract(tokenAddress, tokenAbi, this.provider);

      const balancePromises = holderAddresses.map(async (address) => {
        const balance = await contract.balanceOf(address);
        return {
          address,
          balance: balance.toString()
        };
      });

      return await Promise.all(balancePromises);
    } catch (error) {
      console.error('Error getting multiple token balances:', error);
      throw new Error(`Failed to get multiple token balances: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }


  /**
   * Check if an address is a valid Ethereum address
   */
  isValidAddress(address: string): boolean {
    return ethers.isAddress(address);
  }

  /**
   * Format token amount with decimals
   */
  formatTokenAmount(amount: string, decimals: number): string {
    try {
      return ethers.formatUnits(amount, decimals);
    } catch (error) {
      console.error('Error formatting token amount:', error);
      return amount;
    }
  }
}
