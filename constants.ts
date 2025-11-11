import { BrowserProvider, Contract } from 'ethers';

/**
 * Contract Configuration
 * 
 * IMPORTANT: Replace this with the actual address of your deployed Election contract
 * After deploying with Truffle, copy the contract address from the migration output
 */
export const ELECTION_CONTRACT_ADDRESS = "0xdE0a46Fe5eA5931b96C42E9762188852350d9A48";

/**
 * Contract ABI
 * 
 * The ABI is loaded from the Truffle compilation artifacts.
 * After running `truffle compile`, the ABI will be available in ./abi/Election.json
 * S
 * Example usage:
 * ```typescript
 * const response = await fetch('./abi/Election.json');
 * const electionJson = await response.json();
 * const abi = electionJson.abi;
 * ```
 */
export const loadContractABI = async (): Promise<any[]> => {
  try {
    const response = await fetch('./abi/Election.json');
    if (!response.ok) {
      throw new Error('Failed to load contract ABI. Please run `truffle compile` first.');
    }
    const electionJson = await response.json();
    if (!electionJson.abi) {
      throw new Error("'abi' key not found in Election.json. Ensure the file is a valid Truffle artifact.");
    }
    return electionJson.abi;
  } catch (error: any) {
    throw new Error(`Error loading contract ABI: ${error.message}`);
  }
};

/**
 * Example: Get ethers.js Provider and Signer
 * 
 * This shows how to set up ethers.js with MetaMask or other Web3 providers
 * 
 * Usage:
 * ```typescript
 * try {
 *   const { provider, signer, address } = await getProviderAndSigner();
 *   console.log('Connected account:', address);
 * } catch (error) {
 *   console.error('Failed to connect:', error.message);
 * }
 * ```
 */
export const getProviderAndSigner = async () => {
  try {
    // Check if MetaMask is installed
    if (!window.ethereum) {
      throw new Error('MetaMask is not installed. Please install MetaMask to use this DApp.');
    }

    // Create a BrowserProvider from window.ethereum
    const provider = new BrowserProvider(window.ethereum);

    // Request account access
    await provider.send('eth_requestAccounts', []);

    // Get the signer (connected account)
    const signer = await provider.getSigner();
    const address = await signer.getAddress();

    return { provider, signer, address };
  } catch (error: any) {
    if (error.code === 4001) {
      throw new Error('User rejected the connection request.');
    }
    throw new Error(`Failed to connect wallet: ${error.message}`);
  }
};

/**
 * Example: Create Contract Instance
 * 
 * Creates an ethers.js Contract instance with the provided signer
 * 
 * Usage:
 * ```typescript
 * const { signer } = await getProviderAndSigner();
 * const contract = await getContractInstance(signer);
 * ```
 */
export const getContractInstance = async (signer: any) => {
  try {
    const abi = await loadContractABI();
    const contract = new Contract(ELECTION_CONTRACT_ADDRESS, abi, signer);
    return contract;
  } catch (error: any) {
    throw new Error(`Failed to create contract instance: ${error.message}`);
  }
};

/**
 * Convert Hex String to bytes32 for Smart Contract
 * 
 * WebAuthn credential hashes are returned as hex strings (e.g., "0x1234...")
 * This function ensures the hex string is properly formatted for bytes32
 * 
 * Note: The rawIdToBytes32Hex function from webAuthn.ts already returns
 * a properly formatted bytes32 hex string, so this function is mainly
 * for validation and edge cases.
 * 
 * @param hexString - Hex string (with or without 0x prefix)
 * @returns Properly formatted hex string for bytes32 (64 hex characters + 0x prefix)
 * 
 * Example usage:
 * ```typescript
 * // From webAuthn.ts - already in correct format
 * const credentialHash = await rawIdToBytes32Hex(credential.rawId);
 * // credentialHash is "0x1234567890abcdef..." (64 hex chars after 0x)
 * 
 * // If you need to validate/format a hex string manually:
 * const formattedHash = formatHexToBytes32("0x1234");
 * // Returns "0x0000000000000000000000000000000000000000000000000000000000001234"
 * ```
 */
export const formatHexToBytes32 = (hexString: string): string => {
  try {
    // Remove 0x prefix if present
    let hex = hexString.startsWith('0x') ? hexString.slice(2) : hexString;
    
    // Remove any whitespace
    hex = hex.replace(/\s/g, '');
    
    // Validate hex string
    if (!/^[0-9a-fA-F]+$/.test(hex)) {
      throw new Error('Invalid hex string');
    }
    
    // bytes32 requires exactly 64 hex characters (32 bytes)
    if (hex.length > 64) {
      // Truncate if too long
      console.warn(`Hex string is longer than 64 characters, truncating: ${hex.length} -> 64`);
      hex = hex.slice(0, 64);
    } else if (hex.length < 64) {
      // Pad with zeros if too short
      hex = hex.padStart(64, '0');
    }
    
    return `0x${hex}`;
  } catch (error: any) {
    throw new Error(`Failed to format hex to bytes32: ${error.message}`);
  }
};

/**
 * Example: Register Voter Credential with Error Handling
 * 
 * Complete example showing how to:
 * 1. Get provider and signer
 * 2. Create contract instance
 * 3. Convert credential hash to bytes32 (validation)
 * 4. Call registerVoterCredential with proper error handling
 * 
 * @param credentialHash - Hex string from rawIdToBytes32Hex (should already be in correct format)
 * @returns Transaction receipt
 * 
 * Usage:
 * ```typescript
 * import { rawIdToBytes32Hex } from './src/biometric/webAuthn';
 * import { registerVoterCredentialExample } from './constants';
 * 
 * // After creating credential
 * const credential = await createCredential();
 * const credentialHash = await rawIdToBytes32Hex(credential.rawId);
 * 
 * try {
 *   const receipt = await registerVoterCredentialExample(credentialHash);
 *   console.log('Credential registered successfully!', receipt);
 * } catch (error) {
 *   console.error('Registration failed:', error.message);
 *   // Show user-friendly error message
 * }
 * ```
 */
export const registerVoterCredentialExample = async (credentialHash: string) => {
  try {
    // Step 1: Get provider and signer
    const { signer } = await getProviderAndSigner();
    
    // Step 2: Create contract instance
    const contract = await getContractInstance(signer);
    
    // Step 3: Ensure credentialHash is properly formatted
    // The rawIdToBytes32Hex function already returns "0x" + 64 hex chars,
    // but this validates and ensures correct format
    const formattedHash = formatHexToBytes32(credentialHash);
    
    // Step 4: Call the contract function
    console.log('Registering credential hash:', formattedHash);
    const tx = await contract.registerVoterCredential(formattedHash);
    
    // Step 5: Wait for transaction confirmation
    console.log('Transaction sent, waiting for confirmation...', tx.hash);
    const receipt = await tx.wait();
    
    console.log('Transaction confirmed:', receipt);
    return receipt;
  } catch (error: any) {
    // Handle specific error cases
    if (error.reason) {
      // Smart contract revert reason
      if (error.reason.includes('Credential hash cannot be zero')) {
        throw new Error('Invalid credential hash. Please try enrolling again.');
      }
      throw new Error(`Smart contract error: ${error.reason}`);
    } else if (error.code === 4001 || error.code === 'ACTION_REJECTED') {
      // User rejected transaction
      throw new Error('Transaction was rejected by user');
    } else if (error.message?.includes('user rejected')) {
      throw new Error('Transaction was rejected by user');
    } else {
      throw new Error(`Failed to register credential: ${error.message || 'Unknown error'}`);
    }
  }
};

/**
 * Extract revert reason from ethers.js error
 * 
 * This function attempts to extract the revert reason from various error formats
 * that ethers.js v6 can throw, including "missing revert data" cases.
 */
export const extractRevertReason = (error: any): string | null => {
  // Try to get revert reason from different error properties
  if (error.reason) {
    return error.reason;
  }
  
  // Check for data in the error
  if (error.data) {
    // Try to decode the error data
    if (typeof error.data === 'string' && error.data.startsWith('0x')) {
      // This might be encoded revert data
      // For now, return a generic message - we'll improve this with ABI decoding if needed
      return 'Transaction reverted';
    }
  }
  
  // Check error message for common patterns
  if (error.message) {
    const message = error.message.toLowerCase();
    if (message.includes('not registered') || message.includes('voter is not registered')) {
      return 'Voter is not registered';
    }
    if (message.includes('already voted')) {
      return 'You have already voted';
    }
    if (message.includes('not active') || message.includes('voting is not active')) {
      return 'Voting is not active';
    }
    if (message.includes('does not exist') || message.includes('candidate does not exist')) {
      return 'Candidate does not exist';
    }
    if (message.includes('missing revert data') || message.includes('call exception')) {
      // This is the "missing revert data" error - try to get more info
      return 'Transaction failed - please check if you are registered and voting is active';
    }
  }
  
  return null;
};

/**
 * Check if a voter is registered before attempting to vote
 * 
 * This helps prevent the "missing revert data" error by checking
 * registration status first.
 */
export const checkVoterRegistration = async (contract: Contract, address: string): Promise<boolean> => {
  try {
    const isRegistered = await contract.isRegisteredVoter(address);
    return isRegistered;
  } catch (error: any) {
    console.error('Error checking voter registration:', error);
    return false;
  }
};

/**
 * Example: Vote with Error Handling and Better Revert Reason Extraction
 * 
 * Complete example showing how to:
 * 1. Get provider and signer
 * 2. Create contract instance
 * 3. Check voter registration status
 * 4. Call vote function with proper error handling
 * 
 * @param candidateId - The ID of the candidate to vote for
 * @param contract - Optional contract instance (if not provided, will create one)
 * @returns Transaction receipt
 * 
 * Usage:
 * ```typescript
 * import { voteExample } from './constants';
 * 
 * try {
 *   const receipt = await voteExample(1); // Vote for candidate with ID 1
 *   console.log('Vote cast successfully!', receipt);
 * } catch (error) {
 *   console.error('Voting failed:', error.message);
 *   // Show user-friendly error message
 * }
 * ```
 */
export const voteExample = async (candidateId: number, contract?: Contract) => {
  try {
    let contractInstance = contract;
    let signer;
    
    // Step 1: Get provider and signer if contract not provided
    if (!contractInstance) {
      const providerAndSigner = await getProviderAndSigner();
      signer = providerAndSigner.signer;
      contractInstance = await getContractInstance(signer);
    } else {
      // Get signer from contract
      signer = contractInstance.runner;
    }
    
    // Step 2: Check if voter is registered (prevent "missing revert data" error)
    if (signer && 'getAddress' in signer) {
      const address = await (signer as any).getAddress();
      const isRegistered = await checkVoterRegistration(contractInstance, address);
      
      if (!isRegistered) {
        throw new Error('You must enroll your biometric credential before voting');
      }
    }
    
    // Step 3: Try to simulate the transaction first to get revert reason
    try {
      // Use staticCall to simulate the transaction without sending it
      await contractInstance.vote.staticCall(candidateId);
    } catch (simulationError: any) {
      // If simulation fails, extract the reason
      const revertReason = extractRevertReason(simulationError);
      if (revertReason) {
        // Map revert reasons to user-friendly messages
        if (revertReason.includes('not registered') || revertReason.includes('Voter is not registered')) {
          throw new Error('You must enroll your biometric credential before voting');
        } else if (revertReason.includes('already voted')) {
          throw new Error('You have already voted in this election');
        } else if (revertReason.includes('not active') || revertReason.includes('Voting is not active')) {
          throw new Error('Voting is not currently active');
        } else if (revertReason.includes('does not exist') || revertReason.includes('Candidate does not exist')) {
          throw new Error('Candidate does not exist');
        } else {
          throw new Error(`Transaction would fail: ${revertReason}`);
        }
      }
      // If we can't extract the reason, re-throw the original error
      throw simulationError;
    }
    
    // Step 4: Call the vote function (simulation succeeded)
    console.log('Voting for candidate:', candidateId);
    const tx = await contractInstance.vote(candidateId);
    
    // Step 5: Wait for transaction confirmation
    console.log('Transaction sent, waiting for confirmation...', tx.hash);
    const receipt = await tx.wait();
    
    console.log('Vote confirmed:', receipt);
    return receipt;
  } catch (error: any) {
    // Extract revert reason if available
    const revertReason = extractRevertReason(error);
    
    // Handle specific error cases with user-friendly messages
    if (revertReason) {
      if (revertReason.includes('not registered') || revertReason.includes('Voter is not registered')) {
        throw new Error('You must enroll your biometric credential before voting');
      } else if (revertReason.includes('already voted')) {
        throw new Error('You have already voted in this election');
      } else if (revertReason.includes('not active') || revertReason.includes('Voting is not active')) {
        throw new Error('Voting is not currently active');
      } else if (revertReason.includes('does not exist') || revertReason.includes('Candidate does not exist')) {
        throw new Error('Candidate does not exist');
      } else {
        throw new Error(`Smart contract error: ${revertReason}`);
      }
    } else if (error.code === 4001 || error.code === 'ACTION_REJECTED') {
      throw new Error('Transaction was rejected by user');
    } else if (error.message?.includes('user rejected')) {
      throw new Error('Transaction was rejected by user');
    } else if (error.message?.includes('missing revert data') || error.code === 'CALL_EXCEPTION') {
      // Handle the "missing revert data" error specifically
      throw new Error('Transaction failed. Please ensure you have enrolled your biometric credential and voting is active.');
    } else {
      throw new Error(`Failed to vote: ${error.message || 'Unknown error'}`);
    }
  }
};

// Note: Window.ethereum type is defined in types.ts
