'use client';

import { ethers } from 'ethers';

export type FhevmInstance = any;

interface FhevmRelayerMetadata {
  ACLAddress: `0x${string}`;
  InputVerifierAddress: `0x${string}`;
  KMSVerifierAddress: `0x${string}`;
  gatewayChainId?: number;
}

// Hardcoded addresses for local Hardhat node (from @fhevm/hardhat-plugin defaults)
const DEFAULT_LOCAL_FHEVM_CONFIG = {
  ACLAddress: '0x50157CFfD6bBFA2DECe204a89ec419c23ef5755D' as `0x${string}`,
  InputVerifierAddress: '0x901F8942346f7AB3a01F6D7613119Bca447Bb030' as `0x${string}`,
  KMSVerifierAddress: '0x1364cBBf2cDF5032C47d8226a6f6FBD2AFCDacAC' as `0x${string}`,
};

async function tryFetchFHEVMHardhatNodeRelayerMetadata(
  rpcUrl: string
): Promise<FhevmRelayerMetadata | null> {
  try {
    // Use JSON-RPC POST request (not GET)
    const response = await fetch(rpcUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'fhevm_relayer_metadata',
        params: [],
        id: 1,
      }),
    });
    
    if (!response.ok) {
      console.warn('FHEVM relayer metadata endpoint not available, using defaults');
      return null;
    }
    
    const jsonResponse = await response.json();
    
    // Check if response is an error (JSON-RPC error format)
    if (jsonResponse.error || !jsonResponse.result) {
      console.warn('FHEVM relayer metadata not valid, using defaults');
      return null;
    }
    
    const metadata = jsonResponse.result;
    
    // Validate required fields
    if (!metadata.ACLAddress || !metadata.InputVerifierAddress || !metadata.KMSVerifierAddress) {
      console.warn('FHEVM relayer metadata missing required fields, using defaults');
      return null;
    }
    
    console.log('✅ FHEVM relayer metadata fetched:', metadata);
    return {
      ACLAddress: metadata.ACLAddress as `0x${string}`,
      InputVerifierAddress: metadata.InputVerifierAddress as `0x${string}`,
      KMSVerifierAddress: metadata.KMSVerifierAddress as `0x${string}`,
    };
  } catch (error) {
    console.warn('Failed to fetch FHEVM relayer metadata, using defaults:', error);
    return null;
  }
}

/**
 * Get chain ID from provider or RPC URL
 * @param providerOrUrl Provider instance or RPC URL string
 * @returns Chain ID as number
 */
async function getChainId(providerOrUrl: ethers.Eip1193Provider | string): Promise<number> {
  if (typeof providerOrUrl === 'string') {
    const provider = new ethers.JsonRpcProvider(providerOrUrl);
    const network = await provider.getNetwork();
    return Number(network.chainId);
  } else {
    const chainIdHex = await providerOrUrl.request({ method: 'eth_chainId' });
    return parseInt(chainIdHex as string, 16);
  }
}

export async function createFhevmInstance(parameters: {
  provider: ethers.Eip1193Provider | string;
  mockChains?: Record<number, string>;
}): Promise<FhevmInstance> {
  const { provider: providerOrUrl, mockChains } = parameters;

  // Resolve chainId
  const chainId = await getChainId(providerOrUrl);

  const _mockChains: Record<number, string> = {
    31337: 'http://localhost:8545',
    ...(mockChains ?? {}),
  };

  // Check if this is a mock chain
  const isMock = chainId in _mockChains;
  const rpcUrl = typeof providerOrUrl === 'string' ? providerOrUrl : _mockChains[chainId];

  if (isMock && rpcUrl) {
    console.log('🔧 Initializing FHEVM in Mock mode...');
    console.log('📍 RPC URL:', rpcUrl);
    console.log('🔗 Chain ID:', chainId);

    // Try to fetch FHEVM relayer metadata from Hardhat node
    let fhevmRelayerMetadata = await tryFetchFHEVMHardhatNodeRelayerMetadata(rpcUrl);
    
    // If metadata not available, use defaults
    if (!fhevmRelayerMetadata) {
      console.log('📌 Using default FHEVM configuration for local Hardhat node');
      fhevmRelayerMetadata = DEFAULT_LOCAL_FHEVM_CONFIG;
    } else {
      console.log('✅ FHEVM relayer metadata found:', fhevmRelayerMetadata);
    }

    // Dynamic import to avoid including mock-utils in production bundle
    const { MockFhevmInstance } = await import('@fhevm/mock-utils');
    const provider = new ethers.JsonRpcProvider(rpcUrl);

    // Query InputVerifier EIP712 domain to get the correct verifyingContract address and chainId
    let verifyingContractAddressInputVerification: `0x${string}` = '0x812b06e1CDCE800494b79fFE4f925A504a9A9810'; // default
    let gatewayChainId = fhevmRelayerMetadata.gatewayChainId || 55815; // default
    try {
      const inputVerifierContract = new ethers.Contract(
        fhevmRelayerMetadata.InputVerifierAddress,
        ['function eip712Domain() external view returns (bytes1, string, string, uint256, address, bytes32, uint256[])'],
        provider
      );
      const domain = await inputVerifierContract.eip712Domain();
      verifyingContractAddressInputVerification = domain[4] as `0x${string}`; // index 4 is verifyingContract
      gatewayChainId = Number(domain[3]); // index 3 is chainId
      console.log('✅ InputVerifier EIP712 domain queried:', {
        verifyingContract: verifyingContractAddressInputVerification,
        chainId: gatewayChainId,
      });
    } catch (error) {
      console.warn('⚠️ Failed to query InputVerifier EIP712 domain, using defaults:', error);
      // If metadata has gatewayChainId, use it
      if (fhevmRelayerMetadata.gatewayChainId) {
        gatewayChainId = fhevmRelayerMetadata.gatewayChainId;
        console.log('📌 Using gatewayChainId from metadata:', gatewayChainId);
      }
    }

    console.log('🔐 Creating MockFhevmInstance with config:', {
      aclContractAddress: fhevmRelayerMetadata.ACLAddress,
      chainId: chainId,
      gatewayChainId: gatewayChainId,
      inputVerifierContractAddress: fhevmRelayerMetadata.InputVerifierAddress,
      kmsContractAddress: fhevmRelayerMetadata.KMSVerifierAddress,
      verifyingContractAddressInputVerification,
    });

    const instance = await MockFhevmInstance.create(
      provider,
      provider,
      {
        aclContractAddress: fhevmRelayerMetadata.ACLAddress,
        chainId: chainId,
        gatewayChainId: gatewayChainId,
        inputVerifierContractAddress: fhevmRelayerMetadata.InputVerifierAddress,
        kmsContractAddress: fhevmRelayerMetadata.KMSVerifierAddress,
        verifyingContractAddressDecryption: '0x5ffdaAB0373E62E2ea2944776209aEf29E631A64',
        verifyingContractAddressInputVerification,
      },
      {
        // v0.3.0 requires properties parameter
        inputVerifierProperties: {},
        kmsVerifierProperties: {},
      }
    );

    console.log('✅ Mock FHEVM instance created successfully');
    return instance;
  }

  // Relayer mode (production)
  console.log('🔧 Initializing FHEVM in Relayer mode...');
  
  // Load Relayer SDK from CDN
  await loadRelayerSDK();
  
  // Initialize SDK
  await initRelayerSDK();
  
  // Get the SDK from window
  const relayerSDK = (window as any).relayerSDK;
  
  if (!relayerSDK) {
    throw new Error('Relayer SDK not available after loading.');
  }
  
  console.log('✅ Relayer SDK loaded and initialized');
  
  // Create FHEVM instance using SepoliaConfig
  // v0.3.0: Use relayerSDK.SepoliaConfig for Sepolia network
  if (!relayerSDK.SepoliaConfig) {
    throw new Error('SepoliaConfig not found in Relayer SDK');
  }
  
  const config = {
    ...relayerSDK.SepoliaConfig,
    network: providerOrUrl,
  };
  
  console.log('🔧 Creating FHEVM instance with SepoliaConfig:', config);
  const instance = await relayerSDK.createInstance(config);
  
  console.log('✅ FHEVM Relayer instance created successfully');
  return instance;
}

// Load Relayer SDK from CDN
async function loadRelayerSDK(): Promise<void> {
  const SDK_CDN_URL = 'https://cdn.zama.org/relayer-sdk-js/0.3.0-5/relayer-sdk-js.umd.cjs';
  
  if (typeof window === 'undefined') {
    throw new Error('Cannot load Relayer SDK: window is undefined');
  }
  
  // Check if already loaded
  if ((window as any).relayerSDK) {
    console.log('✅ Relayer SDK already loaded');
    return;
  }
  
  // Check if script already exists
  const existingScript = document.querySelector(`script[src="${SDK_CDN_URL}"]`);
  if (existingScript) {
    console.log('⏳ Relayer SDK script already in DOM, waiting...');
    await new Promise((resolve) => setTimeout(resolve, 1000));
    if ((window as any).relayerSDK) {
      return;
    }
  }
  
  console.log('📥 Loading Relayer SDK from CDN...');
  
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SDK_CDN_URL;
    script.type = 'text/javascript';
    script.async = true;
    
    script.onload = () => {
      console.log('✅ Relayer SDK script loaded');
      if ((window as any).relayerSDK) {
        resolve();
      } else {
        reject(new Error('Relayer SDK loaded but window.relayerSDK is undefined'));
      }
    };
    
    script.onerror = () => {
      reject(new Error(`Failed to load Relayer SDK from ${SDK_CDN_URL}`));
    };
    
    document.head.appendChild(script);
  });
}

// Initialize Relayer SDK
async function initRelayerSDK(): Promise<void> {
  const relayerSDK = (window as any).relayerSDK;
  
  if (!relayerSDK) {
    throw new Error('Relayer SDK not loaded');
  }
  
  // Check if already initialized
  if (relayerSDK.__initialized__) {
    console.log('✅ Relayer SDK already initialized');
    return;
  }
  
  console.log('🔧 Initializing Relayer SDK...');
  
  const result = await relayerSDK.initSDK();
  relayerSDK.__initialized__ = result;
  
  if (!result) {
    throw new Error('Relayer SDK initialization failed');
  }
  
  console.log('✅ Relayer SDK initialized');
}
