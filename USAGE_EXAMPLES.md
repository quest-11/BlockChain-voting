# Usage Examples for BlockVote DApp

This document provides practical examples for using the BlockVote DApp helpers and functions.

## Table of Contents
1. [Setting Up Provider and Signer](#setting-up-provider-and-signer)
2. [Enrolling Biometric Credential](#enrolling-biometric-credential)
3. [Voting with Biometric Authentication](#voting-with-biometric-authentication)
4. [Converting Hex to bytes32](#converting-hex-to-bytes32)
5. [Error Handling](#error-handling)

## Setting Up Provider and Signer

```typescript
import { getProviderAndSigner, getContractInstance } from './constants';

// Get provider and signer from MetaMask
try {
  const { provider, signer, address } = await getProviderAndSigner();
  console.log('Connected account:', address);
  
  // Create contract instance
  const contract = await getContractInstance(signer);
} catch (error: any) {
  console.error('Failed to connect:', error.message);
  // Show user-friendly error message
}
```

## Enrolling Biometric Credential

Complete flow for enrolling a biometric credential:

```typescript
import { createCredential, rawIdToBytes32Hex } from './src/biometric/webAuthn';
import { registerVoterCredentialExample } from './constants';

async function enrollBiometric() {
  try {
    // Step 1: Create WebAuthn credential
    console.log('Creating biometric credential...');
    const credential = await createCredential();
    
    if (!credential || !credential.rawId) {
      throw new Error('Failed to create credential');
    }
    
    // Step 2: Convert rawId to bytes32 hash
    console.log('Converting credential to hash...');
    const credentialHash = await rawIdToBytes32Hex(credential.rawId);
    // credentialHash is now: "0x1234567890abcdef..." (64 hex characters)
    
    // Step 3: Register on blockchain
    console.log('Registering on blockchain...');
    const receipt = await registerVoterCredentialExample(credentialHash);
    
    console.log('✅ Enrollment successful!', receipt);
    return receipt;
  } catch (error: any) {
    console.error('Enrollment failed:', error.message);
    // Handle specific errors:
    // - "User rejected the connection request"
    // - "Transaction was rejected by user"
    // - "Invalid credential hash. Please try enrolling again"
    throw error;
  }
}
```

## Voting with Biometric Authentication

Complete flow for voting with biometric authentication:

```typescript
import { getAssertion, generateChallenge } from './src/biometric/webAuthn';
import { voteExample } from './constants';

async function voteWithBiometric(candidateId: number) {
  try {
    // Step 1: Authenticate with biometric
    console.log('Authenticating with biometric...');
    const challengeBytes = generateChallenge();
    const challenge = challengeBytes.buffer.slice(
      challengeBytes.byteOffset, 
      challengeBytes.byteOffset + challengeBytes.byteLength
    ) as ArrayBuffer;
    
    const assertion = await getAssertion({
      challenge,
      timeout: 60000,
      userVerification: 'required', // Require biometric verification
    });
    
    if (!assertion) {
      throw new Error('Biometric authentication failed');
    }
    
    // Step 2: Vote (only if authentication succeeded)
    console.log('Authentication successful! Casting vote...');
    const receipt = await voteExample(candidateId);
    
    console.log('✅ Vote cast successfully!', receipt);
    return receipt;
  } catch (error: any) {
    console.error('Voting failed:', error.message);
    // Handle specific errors:
    // - "You must enroll your biometric credential before voting"
    // - "You have already voted in this election"
    // - "Voting is not currently active"
    // - "Transaction was rejected by user"
    throw error;
  }
}
```

## Converting Hex to bytes32

The `rawIdToBytes32Hex` function already returns a properly formatted bytes32 hex string, but you can also use the `formatHexToBytes32` helper for validation:

```typescript
import { formatHexToBytes32 } from './constants';

// Example 1: Format a hex string to bytes32
const hexString = "0x1234";
const bytes32 = formatHexToBytes32(hexString);
// Returns: "0x0000000000000000000000000000000000000000000000000000000000001234"

// Example 2: Using with WebAuthn (already formatted)
import { rawIdToBytes32Hex } from './src/biometric/webAuthn';

const credential = await createCredential();
const credentialHash = await rawIdToBytes32Hex(credential.rawId);
// credentialHash is already in correct format: "0x" + 64 hex characters

// Optional: Validate the hash
const validatedHash = formatHexToBytes32(credentialHash);
// This ensures the hash is exactly 64 hex characters
```

## Error Handling

### Common Error Scenarios

1. **User Rejects Connection**
```typescript
try {
  const { signer } = await getProviderAndSigner();
} catch (error: any) {
  if (error.message.includes('rejected')) {
    // User cancelled MetaMask connection
    showMessage('Please connect your wallet to continue');
  }
}
```

2. **User Rejects Transaction**
```typescript
try {
  const tx = await contract.registerVoterCredential(credentialHash);
  await tx.wait();
} catch (error: any) {
  if (error.code === 4001 || error.message?.includes('rejected')) {
    // User cancelled transaction in MetaMask
    showMessage('Transaction was cancelled');
  }
}
```

3. **Smart Contract Errors**
```typescript
try {
  await contract.vote(candidateId);
} catch (error: any) {
  if (error.reason) {
    // Smart contract revert reason
    if (error.reason.includes('not registered')) {
      showMessage('Please enroll your biometric credential first');
    } else if (error.reason.includes('already voted')) {
      showMessage('You have already voted');
    } else if (error.reason.includes('not active')) {
      showMessage('Voting is not currently active');
    }
  }
}
```

4. **WebAuthn Errors**
```typescript
try {
  const credential = await createCredential();
} catch (error: any) {
  if (error.message.includes('NotAllowedError') || error.message.includes('cancelled')) {
    showMessage('Biometric enrollment was cancelled');
  } else if (error.message.includes('not supported')) {
    showMessage('WebAuthn is not supported in this browser');
  }
}
```

### Complete Error Handling Example

```typescript
async function handleEnrollment() {
  try {
    // Step 1: Create credential
    const credential = await createCredential();
    const credentialHash = await rawIdToBytes32Hex(credential.rawId);
    
    // Step 2: Register on blockchain
    const receipt = await registerVoterCredentialExample(credentialHash);
    
    return { success: true, receipt };
  } catch (error: any) {
    // Categorize errors
    if (error.code === 4001 || error.message?.includes('rejected')) {
      return { 
        success: false, 
        error: 'User cancelled the operation',
        userMessage: 'Please try again if you want to enroll'
      };
    } else if (error.message?.includes('not supported')) {
      return { 
        success: false, 
        error: error.message,
        userMessage: 'Please use a browser that supports biometric authentication'
      };
    } else if (error.reason) {
      return { 
        success: false, 
        error: error.reason,
        userMessage: `Smart contract error: ${error.reason}`
      };
    } else {
      return { 
        success: false, 
        error: error.message,
        userMessage: 'An unexpected error occurred. Please try again.'
      };
    }
  }
}
```

## Integration with React Components

Example React component using these helpers:

```typescript
import React, { useState } from 'react';
import { createCredential, rawIdToBytes32Hex } from './src/biometric/webAuthn';
import { registerVoterCredentialExample } from './constants';

const EnrollComponent: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  const handleEnroll = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      setSuccess('Creating biometric credential...');
      const credential = await createCredential();
      
      setSuccess('Processing credential...');
      const credentialHash = await rawIdToBytes32Hex(credential.rawId);
      
      setSuccess('Registering on blockchain...');
      const receipt = await registerVoterCredentialExample(credentialHash);
      
      setSuccess('✅ Enrollment successful!');
    } catch (err: any) {
      setError(err.message || 'Enrollment failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button onClick={handleEnroll} disabled={loading}>
        {loading ? 'Enrolling...' : 'Enroll Biometric'}
      </button>
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}
    </div>
  );
};
```

## Notes

- All hex strings for bytes32 must be exactly 64 hex characters (32 bytes) plus "0x" prefix
- The `rawIdToBytes32Hex` function already returns properly formatted strings
- Always handle errors gracefully and provide user-friendly error messages
- WebAuthn requires HTTPS (or localhost) to work
- Biometric data never leaves the user's device - only hashes are stored on blockchain

