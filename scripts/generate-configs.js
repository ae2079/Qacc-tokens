#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Script to generate token configurations from report files
 * Scans the reports folder and creates TypeScript configuration files
 */

// Configuration
const REPORTS_DIR = path.join(__dirname, '..', 'reports');
const OUTPUT_DIR = path.join(__dirname, '..', 'src', 'config');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'tokenConfigs.generated.ts');
const TOKEN_MAPPING_FILE = path.join(OUTPUT_DIR, 'token-address-to-symbol.json');
const TOKEN_INFO_FILE = path.join(OUTPUT_DIR, 'token-info.json');

// Load token mapping
let tokenAddressToSymbol = {};
let tokenInfoMap = {};

try {
    if (fs.existsSync(TOKEN_MAPPING_FILE)) {
        tokenAddressToSymbol = JSON.parse(fs.readFileSync(TOKEN_MAPPING_FILE, 'utf8'));
    }
    if (fs.existsSync(TOKEN_INFO_FILE)) {
        const tokenInfoList = JSON.parse(fs.readFileSync(TOKEN_INFO_FILE, 'utf8'));
        tokenInfoMap = tokenInfoList.reduce((acc, token) => {
            acc[token.address] = token;
            return acc;
        }, {});
    }
} catch (error) {
    console.warn('Warning: Could not load token mapping files:', error.message);
}

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

/**
 * Convert timestamp to readable date
 */
function timestampToDate(timestamp) {
    return new Date(timestamp * 1000).toISOString().split('T')[0];
}

/**
 * Convert timestamp to readable date and time
 */
function timestampToDateTime(timestamp) {
    return new Date(timestamp * 1000).toISOString();
}

/**
 * Get token info from mapping
 */
function getTokenInfo(tokenAddress) {
    const tokenInfo = tokenInfoMap[tokenAddress];
    if (tokenInfo) {
        return {
            symbol: tokenInfo.symbol || 'UNKNOWN',
            name: tokenInfo.name || 'Unknown Token',
            decimals: tokenInfo.decimals || 18
        };
    }

    // Fallback if not found in mapping
    return {
        symbol: 'UNKNOWN',
        name: 'Unknown Token',
        decimals: 18
    };
}

/**
 * Calculate unlock stream based on vesting details
 */
function calculateUnlockStream(vestingDetails, totalAmountWei) {
    const { START, CLIFF, END } = vestingDetails;

    // Calculate cliff end time
    const cliffEnd = START + CLIFF;

    // Calculate total vesting duration (after cliff)
    const vestingDuration = END - cliffEnd;

    // Convert wei to decimal for calculations
    const totalAmount = Number(totalAmountWei) / 1e18;

    // Calculate daily unlock rate (tokens per day)
    const dailyUnlockRate = totalAmount / (vestingDuration / 86400); // 86400 seconds in a day

    return {
        totalAmount: totalAmountWei, // Keep as wei string
        startDate: timestampToDate(cliffEnd),
        endDate: timestampToDate(END),
        startTimestamp: cliffEnd,
        endTimestamp: END,
        dailyUnlockRate: dailyUnlockRate,
        cliffEndDate: timestampToDate(cliffEnd),
        cliffEndTimestamp: cliffEnd
    };
}

/**
 * Process a single report file and extract issuance allocation data
 */
function processReportFile(filePath, season, projectName) {
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        const data = JSON.parse(content);

        // Extract addresses
        const addresses = (data.queries && data.queries.addresses) || {};

        // Extract vesting details
        const vestingDetails = (data.inputs && data.inputs.batchConfig && data.inputs.batchConfig.VESTING_DETAILS) || {};

        // Extract project config
        const projectConfig = (data.inputs && data.inputs.projectConfig) || {};

        // Calculate total issuance allocation from participants (keep in wei)
        let totalIssuanceAllocationWei = BigInt(0);
        const participants = (data.batch && data.batch.data && data.batch.data.participants) || {};

        Object.values(participants).forEach(participant => {
            if (participant.issuanceAllocation) {
                const weiAmount = BigInt(participant.issuanceAllocation);
                totalIssuanceAllocationWei += weiAmount;
            }
        });

        // Convert to decimal for display purposes only
        const totalIssuanceAllocation = Number(totalIssuanceAllocationWei) / 1e18;

        // If no participants found, skip this report (likely empty Season 1 reports)
        if (totalIssuanceAllocation === 0) {
            console.log(`   Skipping ${filePath} - no participants found`);
            return null;
        }

        // Get token information from mapping
        const tokenInfo = getTokenInfo(addresses.issuanceToken);
        const tokenTicker = tokenInfo.symbol;

        // Calculate unlock stream with real issuance allocation (pass wei amount)
        const unlockStream = calculateUnlockStream(vestingDetails, totalIssuanceAllocationWei.toString());

        return {
            ticker: tokenTicker,
            tokenAddress: addresses.issuanceToken || '0x0000000000000000000000000000000000000000',
            bondingCurveAddress: addresses.bondingCurve || '0x0000000000000000000000000000000000000000',
            teamAmount: '6400000000000000000000000', // Default team amount: 6.4M tokens in wei
            arbBotAmount: '1013333000000000000000000', // Default arb bot amount: 1,013,333 tokens in wei
            unlockStreams: [unlockStream],
            metadata: {
                projectName: data.projectName,
                tokenName: tokenInfo.name,
                tokenSymbol: tokenInfo.symbol,
                tokenDecimals: tokenInfo.decimals,
                season: season,
                batch: data.batchNr,
                orchestrator: addresses.orchestrator,
                collateralToken: addresses.collateralToken,
                mintWrapper: addresses.mintWrapper,
                safe: projectConfig.SAFE,
                nft: projectConfig.NFT,
                vestingStart: timestampToDateTime(vestingDetails.START),
                vestingCliff: vestingDetails.CLIFF,
                vestingEnd: timestampToDateTime(vestingDetails.END),
                totalIssuanceAllocation: totalIssuanceAllocation,
                participantCount: Object.keys(participants).length,
                generatedAt: new Date().toISOString()
            }
        };
    } catch (error) {
        console.error(`Error processing ${filePath}:`, error.message);
        return null;
    }
}

/**
 * Scan directory for report files
 */
function scanReportsDirectory(dirPath, season) {
    const configs = [];

    if (!fs.existsSync(dirPath)) {
        console.log(`Directory ${dirPath} does not exist, skipping...`);
        return configs;
    }

    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);

        if (entry.isDirectory()) {
            // Process project directory
            const projectName = entry.name;
            const projectPath = fullPath;

            // Look for JSON files in the project directory
            const projectEntries = fs.readdirSync(projectPath, { withFileTypes: true });

            for (const projectEntry of projectEntries) {
                if (projectEntry.isFile() && projectEntry.name.endsWith('.json')) {
                    const reportPath = path.join(projectPath, projectEntry.name);
                    console.log(`Processing: ${season}/${projectName}/${projectEntry.name}`);

                    const config = processReportFile(reportPath, season, projectName);
                    if (config) {
                        configs.push(config);
                    }
                }
            }
        }
    }

    return configs;
}

/**
 * Generate TypeScript configuration file
 */
function generateTypeScriptConfig(configs) {
    const header = `/**
 * Generated Token Configurations
 * 
 * This file is automatically generated from report files.
 * Do not edit manually - use the generate-configs.js script instead.
 * 
 * Generated at: ${new Date().toISOString()}
 * Total configurations: ${configs.length}
 */

import { TokenConfig } from '../services/ContractConfigService';

export const generatedTokenConfigs: TokenConfig[] = [
`;

    const footer = `];

export default generatedTokenConfigs;
`;

    // Generate configuration entries
    const configEntries = configs.map((config, index) => {
        const indent = '  ';
        const configStr = JSON.stringify(config, null, 4)
            .split('\n')
            .map(line => indent + line)
            .join('\n');

        const seasons = config.metadata.seasons ? config.metadata.seasons.join(', ') : 'Unknown';
        return `${indent}// ${config.metadata.projectName} (${seasons}) - ${config.unlockStreams.length} streams\n${configStr}${index < configs.length - 1 ? ',' : ''}`;
    }).join('\n\n');

    return header + configEntries + '\n' + footer;
}

/**
 * Generate summary report
 */
function generateSummaryReport(configs) {
    const summary = {
        generatedAt: new Date().toISOString(),
        totalConfigurations: configs.length,
        bySeason: {},
        byProject: {},
        vestingSummary: {
            totalStreams: 0,
            averageVestingDuration: 0,
            earliestStart: null,
            latestEnd: null
        }
    };

    // Group by season
    configs.forEach(config => {
        const season = config.metadata.season;
        if (!summary.bySeason[season]) {
            summary.bySeason[season] = 0;
        }
        summary.bySeason[season]++;

        // Group by project (base name without season suffix)
        const baseProject = config.metadata.projectName.replace(/_S2$/, '');
        if (!summary.byProject[baseProject]) {
            summary.byProject[baseProject] = 0;
        }
        summary.byProject[baseProject]++;

        // Vesting summary
        config.unlockStreams.forEach(stream => {
            summary.vestingSummary.totalStreams++;

            const duration = (stream.endTimestamp - stream.startTimestamp) / 86400; // days
            summary.vestingSummary.averageVestingDuration += duration;

            if (!summary.vestingSummary.earliestStart || stream.startTimestamp < summary.vestingSummary.earliestStart) {
                summary.vestingSummary.earliestStart = stream.startTimestamp;
            }

            if (!summary.vestingSummary.latestEnd || stream.endTimestamp > summary.vestingSummary.latestEnd) {
                summary.vestingSummary.latestEnd = stream.endTimestamp;
            }
        });
    });

    // Calculate average vesting duration
    if (summary.vestingSummary.totalStreams > 0) {
        summary.vestingSummary.averageVestingDuration /= summary.vestingSummary.totalStreams;
    }

    // Convert timestamps to dates
    if (summary.vestingSummary.earliestStart) {
        summary.vestingSummary.earliestStartDate = timestampToDate(summary.vestingSummary.earliestStart);
    }
    if (summary.vestingSummary.latestEnd) {
        summary.vestingSummary.latestEndDate = timestampToDate(summary.vestingSummary.latestEnd);
    }

    return summary;
}

/**
 * Get base project name (remove season suffix)
 */
function getBaseProjectName(projectName) {
    return projectName.replace(/_S2$/, '');
}

/**
 * Combine all batches/seasons for the same token into a single configuration
 */
function combineTokenConfigs(allConfigs) {
    const combined = new Map();

    allConfigs.forEach(config => {
        // Use base project name as key to combine Season 1 and Season 2
        const baseProject = getBaseProjectName(config.metadata.projectName);
        const key = baseProject.toLowerCase();

        if (!combined.has(key)) {
            // Create new combined configuration
            const combinedConfig = {
                ticker: config.ticker, // Use the actual token symbol from blockchain
                tokenAddress: config.tokenAddress,
                bondingCurveAddress: config.bondingCurveAddress,
                teamAmount: config.teamAmount,
                arbBotAmount: config.arbBotAmount,
                unlockStreams: [...config.unlockStreams],
                metadata: {
                    projectName: baseProject,
                    tokenName: config.metadata.tokenName,
                    tokenSymbol: config.metadata.tokenSymbol,
                    tokenDecimals: config.metadata.tokenDecimals,
                    seasons: [config.metadata.season],
                    batches: [config.metadata.batch],
                    orchestrator: config.metadata.orchestrator,
                    collateralToken: config.metadata.collateralToken,
                    mintWrapper: config.metadata.mintWrapper,
                    safe: config.metadata.safe,
                    nft: config.metadata.nft,
                    vestingStart: config.metadata.vestingStart,
                    vestingCliff: config.metadata.vestingCliff,
                    vestingEnd: config.metadata.vestingEnd,
                    totalIssuanceAllocation: config.metadata.totalIssuanceAllocation,
                    participantCount: config.metadata.participantCount,
                    generatedAt: new Date().toISOString(),
                    combinedFrom: [config.metadata.projectName]
                }
            };

            combined.set(key, combinedConfig);
        } else {
            // Merge with existing configuration
            const existing = combined.get(key);

            // Add unlock streams
            existing.unlockStreams.push(...config.unlockStreams);

            // Update metadata
            if (!existing.metadata.seasons.includes(config.metadata.season)) {
                existing.metadata.seasons.push(config.metadata.season);
            }
            if (!existing.metadata.batches.includes(config.metadata.batch)) {
                existing.metadata.batches.push(config.metadata.batch);
            }
            existing.metadata.combinedFrom.push(config.metadata.projectName);

            // Sum up issuance allocations
            existing.metadata.totalIssuanceAllocation += config.metadata.totalIssuanceAllocation;
            existing.metadata.participantCount += config.metadata.participantCount;

            // Update vesting dates to cover the full range
            const existingStart = new Date(existing.metadata.vestingStart);
            const existingEnd = new Date(existing.metadata.vestingEnd);
            const newStart = new Date(config.metadata.vestingStart);
            const newEnd = new Date(config.metadata.vestingEnd);

            if (newStart < existingStart) {
                existing.metadata.vestingStart = config.metadata.vestingStart;
            }
            if (newEnd > existingEnd) {
                existing.metadata.vestingEnd = config.metadata.vestingEnd;
            }
        }
    });

    return Array.from(combined.values());
}

/**
 * Main execution
 */
function main() {
    console.log('🚀 Starting token configuration generation...\n');

    // Scan both seasons
    const season1Configs = scanReportsDirectory(path.join(REPORTS_DIR, 'Season 1'), 'Season 1');
    const season2Configs = scanReportsDirectory(path.join(REPORTS_DIR, 'Season 2'), 'Season 2');

    // Combine all configurations
    const allConfigs = [...season1Configs, ...season2Configs];

    console.log(`\n📊 Found ${allConfigs.length} report files:`);
    console.log(`   - Season 1: ${season1Configs.length}`);
    console.log(`   - Season 2: ${season2Configs.length}`);

    if (allConfigs.length === 0) {
        console.log('❌ No configurations found. Exiting...');
        return;
    }

    // Combine configurations by token
    console.log('\n🔗 Combining configurations by token...');
    const combinedConfigs = combineTokenConfigs(allConfigs);

    console.log(`📊 Combined into ${combinedConfigs.length} unique tokens:`);
    combinedConfigs.forEach(config => {
        const seasons = config.metadata.seasons.join(', ');
        const streams = config.unlockStreams.length;
        const totalAllocation = config.metadata.totalIssuanceAllocation.toFixed(2);
        console.log(`   ${config.ticker}: ${seasons} (${streams} streams, ${totalAllocation} total allocation)`);
    });

    // Generate TypeScript configuration file
    console.log('\n📝 Generating TypeScript configuration file...');
    const tsConfig = generateTypeScriptConfig(combinedConfigs);
    fs.writeFileSync(OUTPUT_FILE, tsConfig);
    console.log(`✅ Generated: ${OUTPUT_FILE}`);

    // Generate summary report
    console.log('\n📋 Generating summary report...');
    const summary = generateSummaryReport(combinedConfigs);
    const summaryFile = path.join(OUTPUT_DIR, 'generation-summary.json');
    fs.writeFileSync(summaryFile, JSON.stringify(summary, null, 2));
    console.log(`✅ Generated: ${summaryFile}`);

    // Display summary
    console.log('\n📈 Generation Summary:');
    console.log(`   Total unique tokens: ${summary.totalConfigurations}`);
    console.log(`   Total unlock streams: ${summary.vestingSummary.totalStreams}`);
    console.log(`   Average streams per token: ${summary.vestingSummary.averageVestingDuration.toFixed(2)}`);
    console.log(`   Vesting period: ${summary.vestingSummary.earliestStartDate} to ${summary.vestingSummary.latestEndDate}`);

    console.log('\n🎉 Configuration generation completed successfully!');
    console.log('\n📝 Next steps:');
    console.log('   1. Review the generated configurations in src/config/tokenConfigs.generated.ts');
    console.log('   2. Set teamAmount and arbBotAmount for each token as needed');
    console.log('   3. Import and use the configurations in your application');
    console.log('   4. Test the circulating supply calculations');
}

// Run the script
if (require.main === module) {
    main();
}

module.exports = {
    processReportFile,
    calculateUnlockStream,
    generateTypeScriptConfig,
    generateSummaryReport
};