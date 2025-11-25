#!/usr/bin/env node

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const CONTRACT_NAME = 'LightGustTimesheet';
const REL = '../fhevm-hardhat-template';
const OUTDIR = path.resolve('./abi');

if (!fs.existsSync(OUTDIR)) {
  fs.mkdirSync(OUTDIR, { recursive: true });
}

const dir = path.resolve(REL);
const deploymentsDir = path.join(dir, 'deployments');

function readDeployment(chainName, chainId, contractName) {
  const chainDeploymentDir = path.join(deploymentsDir, chainName);

  if (!fs.existsSync(chainDeploymentDir)) {
    console.warn(`⚠️  Deployment directory not found: ${chainDeploymentDir}`);
    return null;
  }

  const jsonFile = path.join(chainDeploymentDir, `${contractName}.json`);
  if (!fs.existsSync(jsonFile)) {
    console.warn(`⚠️  Deployment file not found: ${jsonFile}`);
    return null;
  }

  return JSON.parse(fs.readFileSync(jsonFile, 'utf-8'));
}

// Read existing addresses file to preserve entries
function readExistingAddresses() {
  const addressesFile = path.join(OUTDIR, `${CONTRACT_NAME}Addresses.ts`);
  if (!fs.existsSync(addressesFile)) {
    return {};
  }

  try {
    const content = fs.readFileSync(addressesFile, 'utf-8');
    // Extract addresses from the file using regex
    const addressMatches = content.matchAll(/"(\w+)":\s*"0x[a-fA-F0-9]+"/g);
    const addresses = {};
    for (const match of addressMatches) {
      addresses[match[1]] = match[0].match(/"0x[a-fA-F0-9]+"/)[0].replace(/"/g, '');
    }
    return addresses;
  } catch (error) {
    console.warn('⚠️  Could not read existing addresses file:', error.message);
    return {};
  }
}

function generateTypescript(deployments) {
  // Collect all deployments
  const allDeployments = Object.values(deployments).filter(d => d !== null);
  if (allDeployments.length === 0) {
    console.warn('⚠️  No deployments found, skipping ABI generation');
    return;
  }

  // Use the first deployment's ABI (they should all be the same)
  const firstDeployment = allDeployments[0];
  const abi = firstDeployment.abi || [];

  // Generate ABI export
  const abiContent = `export const ${CONTRACT_NAME}ABI = ${JSON.stringify(abi, null, 2)} as const;`;

  // Read existing addresses to preserve them
  const existingAddresses = readExistingAddresses();

  // Merge with new deployments
  const addresses = { ...existingAddresses };
  for (const [chainName, deployment] of Object.entries(deployments)) {
    if (deployment && deployment.address) {
      addresses[chainName] = deployment.address;
    }
  }

  // Generate Addresses mapping (preserve all addresses)
  const addressEntries = Object.entries(addresses)
    .map(([chain, addr]) => `  "${chain}": "${addr}",`)
    .join('\n');

  const addressContent = `/**
 * ${CONTRACT_NAME} Contract Addresses
 * 
 * IMPORTANT: This file is auto-generated. Do NOT manually edit!
 * - localhost: Required for Mock mode (chainId: 31337)
 * - sepolia: Sepolia testnet (chainId: 11155111)
 * 
 * To update addresses, redeploy the contract and run: npm run dev:mock or npm run dev
 */
export const ${CONTRACT_NAME}Addresses: Record<string, string> = {
${addressEntries}
};`;

  // Write files
  fs.writeFileSync(
    path.join(OUTDIR, `${CONTRACT_NAME}ABI.ts`),
    abiContent
  );

  fs.writeFileSync(
    path.join(OUTDIR, `${CONTRACT_NAME}Addresses.ts`),
    addressContent
  );

  console.log(`✅ Generated ABI and addresses`);
  for (const [chainName, deployment] of Object.entries(deployments)) {
    if (deployment && deployment.address) {
      console.log(`   ${chainName}: ${deployment.address}`);
    }
  }
  if (Object.keys(existingAddresses).length > 0) {
    console.log(`   (Preserved ${Object.keys(existingAddresses).length} existing address entries)`);
  }
}

// Main
console.log('🔍 Generating ABI and addresses...\n');

// Collect all deployments
const deployments = {};

// Try localhost first (local development)
const localDeployment = readDeployment('localhost', 31337, CONTRACT_NAME);
if (localDeployment) {
  deployments.localhost = localDeployment;
  console.log(`✅ Found localhost deployment: ${localDeployment.address}`);
} else {
  console.log(`ℹ️  No localhost deployment found. Run: npx hardhat run scripts/deploy-lightgust.ts --network localhost`);
}

// Try Sepolia
const sepoliaDeployment = readDeployment('sepolia', 11155111, CONTRACT_NAME);
if (sepoliaDeployment) {
  deployments.sepolia = sepoliaDeployment;
  console.log(`✅ Found Sepolia deployment: ${sepoliaDeployment.address}`);
} else {
  console.log(`ℹ️  No Sepolia deployment found.`);
}

// Generate TypeScript files with all deployments (preserving existing addresses)
generateTypescript(deployments);

// Generate index.ts that re-exports
const indexContent = `export { ${CONTRACT_NAME}ABI } from './${CONTRACT_NAME}ABI';
export { ${CONTRACT_NAME}Addresses } from './${CONTRACT_NAME}Addresses';
`;

fs.writeFileSync(path.join(OUTDIR, 'index.ts'), indexContent);

console.log('\n✨ ABI generation complete!');

