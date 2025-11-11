/**
 * WebAuthn Biometric Authentication Helper
 * 
 * IMPORTANT PRIVACY NOTES:
 * - This module handles WebAuthn credentials (biometric data like fingerprints, face recognition, etc.)
 * - Raw biometric data NEVER leaves the user's device - it is processed locally
 * - Only cryptographic hashes (derived from credential IDs) are sent to the blockchain
 * - The actual biometric templates are stored securely in the device's hardware security module
 * - We use SHA-256 hashing to convert credential IDs to bytes32 for smart contract storage
 * - NEVER send raw credential.response.userHandle, rawId, or any biometric templates to servers or blockchains
 */

/**
 * Creates a new WebAuthn credential (registration)
 * 
 * This function registers a new public key credential with the user's authenticator.
 * The system is configured to prefer face recognition when available, but will accept
 * other platform authenticators (fingerprint, etc.) if face recognition is not available.
 * 
 * IMPORTANT: The credential ID (rawId) must be stored and used for future authentications
 * to ensure the SAME biometric is used for both enrollment and voting.
 * 
 * @param options - Optional PublicKeyCredentialCreationOptions
 * @returns Promise resolving to the created PublicKeyCredential
 * @throws Error if WebAuthn is not supported or creation fails
 * 
 * PRIVACY: The raw biometric data stays on the device. Only the public key
 * and credential ID are returned, which are safe to store locally.
 * 
 * SECURITY: User verification is REQUIRED, ensuring biometric authentication
 * (face recognition, fingerprint, etc.) is performed during enrollment.
 */
export async function createCredential(
  options?: PublicKeyCredentialCreationOptions
): Promise<PublicKeyCredential> {
  if (!window.PublicKeyCredential) {
    throw new Error('WebAuthn is not supported in this browser');
  }

  if (!navigator.credentials || !navigator.credentials.create) {
    throw new Error('Credential creation is not supported');
  }

  // Check if platform authenticators are available
  const platformAvailable = await isPlatformAuthenticatorAvailable();
  if (!platformAvailable) {
    throw new Error('Biometric authentication is not available on this device. Please use a device with face recognition, fingerprint, or other biometric capabilities.');
  }

  try {
    const challengeBytes = generateChallenge();
    const userIdBytes = generateChallenge(16);
    
    // Convert Uint8Array to ArrayBuffer for WebAuthn API compatibility
    const challenge = challengeBytes.buffer.slice(challengeBytes.byteOffset, challengeBytes.byteOffset + challengeBytes.byteLength) as ArrayBuffer;
    const userId = userIdBytes.buffer.slice(userIdBytes.byteOffset, userIdBytes.byteOffset + userIdBytes.byteLength) as ArrayBuffer;
    
    const defaultOptions: PublicKeyCredentialCreationOptions = {
      challenge,
      rp: {
        name: 'BlockVote',
        id: window.location.hostname,
      },
      user: {
        id: userId,
        name: 'voter@blockvote.app',
        displayName: 'BlockVote Voter',
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' }, // ES256
        { alg: -257, type: 'public-key' }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform', // REQUIRED: Use built-in authenticators (face ID, fingerprint, etc.)
        userVerification: 'required', // REQUIRED: Ensures biometric verification (face, fingerprint, etc.)
        requireResidentKey: false, // Not required, but credential ID will be stored
      },
      timeout: 120000, // Increase timeout to 2 minutes to give user time for face recognition
      attestation: 'direct', // Request attestation to verify authenticator type
    };

    // Merge user options with defaults (user options take precedence)
    const finalOptions = options ? {
      ...defaultOptions,
      ...options,
      // Ensure userVerification is always required
      authenticatorSelection: {
        ...defaultOptions.authenticatorSelection,
        ...options.authenticatorSelection,
        userVerification: 'required' as const,
      },
    } : defaultOptions;

    // Show user guidance before creating credential
    console.log('Requesting biometric authentication...');
    console.log('Please use face recognition, fingerprint, or your device\'s biometric authentication method.');
    
    const credential = await navigator.credentials.create({
      publicKey: finalOptions,
    }) as PublicKeyCredential;

    if (!credential) {
      throw new Error('Credential creation failed. Please try again and ensure you complete the biometric authentication.');
    }

    if (!credential.rawId) {
      throw new Error('Credential creation failed: No credential ID returned. Please try again.');
    }

    // Log the authenticator type if available (for debugging)
    if (credential.response && 'authenticatorData' in credential.response) {
      console.log('Credential created successfully with platform authenticator');
    }

    return credential;
  } catch (error: any) {
    // Provide more specific error messages
    if (error.name === 'NotAllowedError' || error.message?.includes('NotAllowedError')) {
      throw new Error('Biometric authentication was cancelled or not completed. Please try again and complete the face recognition or fingerprint scan.');
    } else if (error.name === 'NotSupportedError' || error.message?.includes('NotSupportedError')) {
      throw new Error('Biometric authentication is not supported on this device. Please use a device with face recognition or fingerprint capabilities.');
    } else if (error.name === 'InvalidStateError' || error.message?.includes('InvalidStateError')) {
      throw new Error('A credential already exists. Please use the existing credential or clear it first.');
    } else if (error.message?.includes('timeout') || error.message?.includes('Timeout')) {
      throw new Error('Authentication timeout. Please try again and complete the biometric scan promptly.');
    }
    throw new Error(`Failed to create credential: ${error.message || error.name || 'Unknown error'}`);
  }
}

/**
 * Store credential ID in localStorage for later use
 * 
 * @param accountAddress - The wallet address associated with this credential
 * @param credentialId - The credential ID (rawId) to store
 */
export function storeCredentialId(accountAddress: string, credentialId: ArrayBuffer): void {
  try {
    // Convert ArrayBuffer to base64 for storage
    const uint8Array = new Uint8Array(credentialId);
    // Handle large arrays by chunking to avoid stack overflow
    const chunks: string[] = [];
    const chunkSize = 8192;
    for (let i = 0; i < uint8Array.length; i += chunkSize) {
      const chunk = uint8Array.slice(i, i + chunkSize);
      chunks.push(String.fromCharCode(...chunk));
    }
    const base64 = btoa(chunks.join(''));
    const key = `blockvote_credential_${accountAddress.toLowerCase()}`;
    localStorage.setItem(key, base64);
  } catch (error: any) {
    console.error('Failed to store credential ID:', error);
    throw new Error('Failed to store credential ID for future authentication');
  }
}

/**
 * Retrieve stored credential ID from localStorage
 * 
 * @param accountAddress - The wallet address associated with this credential
 * @returns The credential ID (ArrayBuffer) or null if not found
 */
export function getStoredCredentialId(accountAddress: string): ArrayBuffer | null {
  try {
    const key = `blockvote_credential_${accountAddress.toLowerCase()}`;
    const base64 = localStorage.getItem(key);
    if (!base64) {
      return null;
    }
    // Convert base64 back to ArrayBuffer
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  } catch (error: any) {
    console.error('Failed to retrieve credential ID:', error);
    return null;
  }
}

/**
 * Remove stored credential ID from localStorage
 * 
 * @param accountAddress - The wallet address associated with this credential
 */
export function removeStoredCredentialId(accountAddress: string): void {
  try {
    const key = `blockvote_credential_${accountAddress.toLowerCase()}`;
    localStorage.removeItem(key);
  } catch (error: any) {
    console.error('Failed to remove credential ID:', error);
  }
}

/**
 * Gets a WebAuthn assertion (authentication)
 * 
 * This function authenticates the user using their previously registered credential.
 * By specifying allowCredentials, we ensure the SAME credential (and thus the same
 * biometric - face, fingerprint, etc.) is used for authentication as was used for enrollment.
 * 
 * @param credentialId - Optional credential ID to restrict authentication to a specific credential
 * @param options - Optional PublicKeyCredentialRequestOptions (will be merged with default options)
 * @returns Promise resolving to the assertion PublicKeyCredential
 * @throws Error if WebAuthn is not supported or assertion fails
 * 
 * PRIVACY: Biometric verification happens locally on the device. Only the
 * signature is returned, not the raw biometric data.
 * 
 * SECURITY: By using allowCredentials with the stored credential ID, we ensure:
 * - The same biometric credential is used for both enrollment and voting
 * - Only the enrolled credential can be used to vote
 * - Face recognition (or the enrolled biometric) must match the original enrollment
 */
export async function getAssertion(
  credentialId?: ArrayBuffer,
  options?: PublicKeyCredentialRequestOptions
): Promise<PublicKeyCredential> {
  if (!window.PublicKeyCredential) {
    throw new Error('WebAuthn is not supported in this browser');
  }

  if (!navigator.credentials || !navigator.credentials.get) {
    throw new Error('Credential retrieval is not supported');
  }

  try {
    const challengeBytes = generateChallenge();
    // Convert Uint8Array to ArrayBuffer for WebAuthn API compatibility
    const challenge = challengeBytes.buffer.slice(challengeBytes.byteOffset, challengeBytes.byteOffset + challengeBytes.byteLength) as ArrayBuffer;
    
    const defaultOptions: PublicKeyCredentialRequestOptions = {
      challenge,
      timeout: 120000, // Increase timeout to 2 minutes for face recognition
      userVerification: 'required', // REQUIRED: Ensures biometric verification (face, fingerprint, etc.)
      // If credentialId is provided, restrict to that specific credential
      // This ensures the SAME biometric used for enrollment is used for voting
      ...(credentialId && {
        allowCredentials: [{
          id: credentialId,
          type: 'public-key',
          transports: ['internal'], // REQUIRED: Use internal authenticators (face ID, fingerprint, etc.)
        }],
      }),
    };

    // Merge user options with defaults (user options take precedence)
    const finalOptions = options ? {
      ...defaultOptions,
      ...options,
      // Ensure allowCredentials from defaultOptions is preserved if not overridden
      allowCredentials: options.allowCredentials || defaultOptions.allowCredentials,
      // Ensure userVerification is always required
      userVerification: 'required' as const,
    } : defaultOptions;

    // Show user guidance before getting assertion
    console.log('Requesting biometric authentication for voting...');
    console.log('Please use the same biometric method (face recognition, fingerprint) you used during enrollment.');
    
    const assertion = await navigator.credentials.get({
      publicKey: finalOptions,
    }) as PublicKeyCredential;

    if (!assertion) {
      throw new Error('Biometric authentication failed. Please try again and complete the face recognition or fingerprint scan.');
    }

    // Verify that the assertion uses the expected credential (if credentialId was provided)
    if (credentialId) {
      const assertionRawId = new Uint8Array(assertion.rawId);
      const expectedRawId = new Uint8Array(credentialId);
      
      if (assertionRawId.length !== expectedRawId.length) {
        throw new Error('Credential mismatch: The authenticated credential does not match your enrolled credential.');
      }
      
      let matches = true;
      for (let i = 0; i < assertionRawId.length; i++) {
        if (assertionRawId[i] !== expectedRawId[i]) {
          matches = false;
          break;
        }
      }
      
      if (!matches) {
        throw new Error('Credential mismatch: The authenticated credential does not match your enrolled credential. Please use the same biometric method you used during enrollment.');
      }
    }

    return assertion;
  } catch (error: any) {
    // Provide more specific error messages
    if (error.message?.includes('Credential mismatch')) {
      throw error;
    } else if (error.name === 'NotAllowedError' || error.message?.includes('NotAllowedError')) {
      throw new Error('Biometric authentication was cancelled or not completed. Please try again and complete the face recognition or fingerprint scan.');
    } else if (error.name === 'NotFoundError' || error.message?.includes('NotFoundError')) {
      throw new Error('No matching credential found. Please ensure you are using the same device and biometric method you used during enrollment.');
    } else if (error.name === 'NotSupportedError' || error.message?.includes('NotSupportedError')) {
      throw new Error('Biometric authentication is not supported. Please use a device with face recognition or fingerprint capabilities.');
    } else if (error.message?.includes('timeout') || error.message?.includes('Timeout')) {
      throw new Error('Authentication timeout. Please try again and complete the biometric scan promptly.');
    }
    throw new Error(`Failed to get assertion: ${error.message || error.name || 'Unknown error'}`);
  }
}

/**
 * Computes SHA-256 hash of a buffer and returns it as a hexadecimal string
 * 
 * @param buffer - The ArrayBuffer to hash
 * @returns Promise resolving to the hex string (lowercase, no 0x prefix)
 * 
 * PRIVACY: This is a one-way hash function. The original data cannot be
 * recovered from the hash. Safe to use for credential IDs.
 */
export async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(byte => byte.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

/**
 * Converts a WebAuthn credential rawId to a bytes32 hex string for blockchain storage
 * 
 * This function:
 * 1. Computes SHA-256 hash of the rawId
 * 2. Returns it as a 0x-prefixed hex string (64 characters = 32 bytes)
 * 
 * The rawId is hashed to ensure:
 * - Consistent 32-byte length for smart contract storage
 * - Privacy: original credential ID is not directly stored
 * - Security: one-way transformation prevents credential ID enumeration
 * 
 * @param rawId - The ArrayBuffer rawId from a PublicKeyCredential
 * @returns Promise resolving to 0x-prefixed bytes32 hex string (64 hex characters)
 * 
 * PRIVACY: The raw credential ID is hashed before being sent to the blockchain.
 * This prevents credential ID enumeration attacks and maintains user privacy.
 * The hash is what gets stored in the smart contract's credentialHashByVoter mapping.
 */
export async function rawIdToBytes32Hex(rawId: ArrayBuffer): Promise<string> {
  // Compute SHA-256 hash of the rawId
  // This ensures we always get exactly 32 bytes (256 bits) regardless of rawId size
  const hashHex = await sha256Hex(rawId);
  
  // SHA-256 always produces 64 hex characters (32 bytes)
  // Add 0x prefix for Ethereum/Solidity compatibility
  return `0x${hashHex}`;
}

/**
 * Check if platform authenticators (like face recognition, fingerprint) are available
 * 
 * @returns Promise resolving to true if platform authenticators are available
 */
export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!window.PublicKeyCredential) {
    return false;
  }
  
  try {
    // Check if the browser supports the isUserVerifyingPlatformAuthenticatorAvailable method
    if (PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    // Fallback: assume available if WebAuthn is supported
    return true;
  } catch (error) {
    console.warn('Error checking platform authenticator availability:', error);
    return false;
  }
}

/**
 * Check what type of authenticator is available and provide user guidance
 * 
 * @returns Object with availability information and user guidance
 */
export async function checkAuthenticatorAvailability(): Promise<{
  platformAvailable: boolean;
  message: string;
  canUseFaceRecognition: boolean;
}> {
  const platformAvailable = await isPlatformAuthenticatorAvailable();
  
  if (!platformAvailable) {
    return {
      platformAvailable: false,
      message: 'Platform authenticators (face recognition, fingerprint) are not available on this device. Please use a device with biometric capabilities.',
      canUseFaceRecognition: false,
    };
  }
  
  // Detect device type to provide better guidance
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isAndroid = /Android/i.test(navigator.userAgent);
  const isMac = /Macintosh|Mac OS X/i.test(navigator.userAgent);
  const isWindows = /Windows/i.test(navigator.userAgent);
  
  let message = 'Biometric authentication is available. ';
  let canUseFaceRecognition = false;
  
  if (isIOS) {
    message += 'Your device supports Face ID or Touch ID. Face ID will be preferred if available.';
    canUseFaceRecognition = true;
  } else if (isAndroid) {
    message += 'Your device may support face recognition or fingerprint. The system will use the available biometric method.';
    canUseFaceRecognition = true;
  } else if (isMac) {
    message += 'Your Mac may support Touch ID or other biometric authentication.';
    canUseFaceRecognition = false; // Macs typically use Touch ID, not face recognition
  } else if (isWindows) {
    message += 'Windows Hello (face recognition, fingerprint, or PIN) may be available.';
    canUseFaceRecognition = true;
  } else {
    message += 'Please ensure your device has biometric capabilities enabled.';
    canUseFaceRecognition = true;
  }
  
  return {
    platformAvailable: true,
    message,
    canUseFaceRecognition,
  };
}

/**
 * Generates a secure random challenge for WebAuthn operations
 * 
 * Uses crypto.getRandomValues for cryptographically secure random number generation.
 * Challenges are used to prevent replay attacks in WebAuthn flows.
 * 
 * @param length - The length of the challenge in bytes (default: 32)
 * @returns Uint8Array containing random bytes
 * 
 * PRIVACY: Challenges are random values used for cryptographic operations.
 * They are not sensitive biometric data and are safe to transmit.
 */
export function generateChallenge(length: number = 32): Uint8Array {
  if (length <= 0 || length > 1024) {
    throw new Error('Challenge length must be between 1 and 1024 bytes');
  }

  const challenge = new Uint8Array(length);
  crypto.getRandomValues(challenge);
  return challenge;
}

