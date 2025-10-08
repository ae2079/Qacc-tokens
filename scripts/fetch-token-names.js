#!/usr/bin/env node

const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');

// Initialize provider
const RPC_URL = process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com';
const provider = new ethers.JsonRpcProvider(RPC_URL);

// ERC-20 ABI for symbol() and name() methods
const ERC20_ABI = [
    'function symbol() view returns (string)',
    'function name() view returns (string)',
    'function decimals() view returns (uint8)'
];

// Token addresses from the reports
const tokenAddresses = [
    '0xA3dd6163B5742B0D8Cb7d79CB5DFE3F81F8F8fC4', // AKARUN
    '0x4191F84f66e0B7CC10370Ff47a0E2168E35b9Bdf', // ANCIENT_BEAST
    '0x0D9B0790E97e3426C161580dF4Ee853E4A7C4607', // CITIZEN_WALLET
    '0x5FDAF637Aed59B2e6d384d9e84D8ac5cF03c6697', // MELODEX_BY_DJOOKYX
    '0x0b7a46E1af45E1EaadEeD34B55b6FC00A85c7c68', // PRISMO_TECHNOLOGY
    '0xfAFB870F1918827fe57Ca4b891124606EaA7e6bd', // THE_GRAND_TIMELINE
    '0xc530B75465Ce3c6286e718110A7B2e2B64Bdc860', // X23AI
    '0xA1a78aC9884aDc9d04d59b2b743f1eC709618e55', // XADE_FINANCE
    '0x69CE536f95a84E1eF51Ed0132C514c7CE012E49b', // GRIDLOCK_SOCIAL_RECOVERY_WALLET
    '0x6Fc91FBE42f72941486c98D11724B14Fb8d18b36', // HOW_TO_DAO
    '0x878b6bF76F7BA67D0c4Da616eAc1933f9b133C1c', // TO_DA_MOON_
    '0x4Fb9B94BD8bBbD684a7D5A5544Bc7A07188E5617' // WEB3_PACKS
];

async function getTokenInfo(tokenAddress) {
    try {
        const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
        const [symbol, name, decimals] = await Promise.all([
            contract.symbol(),
            contract.name(),
            contract.decimals()
        ]);

        return {
            address: tokenAddress,
            symbol: symbol || 'UNKNOWN',
            name: name || 'Unknown Token',
            decimals: decimals || 18
        };
    } catch (error) {
        console.warn(`Warning: Could not fetch token info for ${tokenAddress}:`, error.message);
        return {
            address: tokenAddress,
            symbol: 'UNKNOWN',
            name: 'Unknown Token',
            decimals: 18
        };
    }
}

async function fetchAllTokenNames() {
    console.log('🔍 Fetching token names from blockchain...\n');

    const tokenMap = {};
    const tokenInfoList = [];

    for (const address of tokenAddresses) {
        console.log(`Fetching info for ${address}...`);
        const tokenInfo = await getTokenInfo(address);
        tokenInfoList.push(tokenInfo);

        // Create mapping from address to symbol
        tokenMap[address] = tokenInfo.symbol;

        console.log(`  Symbol: ${tokenInfo.symbol}`);
        console.log(`  Name: ${tokenInfo.name}`);
        console.log(`  Decimals: ${tokenInfo.decimals}\n`);
    }

    // Save token mapping
    const mappingFile = path.join(__dirname, '..', 'src', 'config', 'token-address-to-symbol.json');
    fs.writeFileSync(mappingFile, JSON.stringify(tokenMap, null, 2));
    console.log(`✅ Token mapping saved to: ${mappingFile}`);

    // Save detailed token info
    const infoFile = path.join(__dirname, '..', 'src', 'config', 'token-info.json');
    fs.writeFileSync(infoFile, JSON.stringify(tokenInfoList, (key, value) =>
        typeof value === 'bigint' ? value.toString() : value, 2));
    console.log(`✅ Token info saved to: ${infoFile}`);

    console.log('\n📊 Token Mapping Summary:');
    console.log('Address -> Symbol');
    console.log('-------------------');
    Object.entries(tokenMap).forEach(([address, symbol]) => {
        console.log(`${address} -> ${symbol}`);
    });

    return tokenMap;
}

// Run the script
if (require.main === module) {
    fetchAllTokenNames().catch(console.error);
}

module.exports = { fetchAllTokenNames, getTokenInfo };