# Troubleshooting Guide

## Common Errors and Solutions

### "missing revert data" Error

**Error Message:**
```
missing revert data (action="estimateGas", data=null, reason=null, transaction={...}, code=CALL_EXCEPTION)
```

**What it means:**
This error occurs when a smart contract transaction reverts, but the revert reason cannot be retrieved from the blockchain. This typically happens during gas estimation (before the transaction is sent).

**Common Causes:**

1. **Voter Not Registered**
   - The most common cause is attempting to vote without enrolling a biometric credential
   - The contract's `vote()` function requires `isRegisteredVoter(msg.sender)` to return `true`

2. **Voting Period Not Active**
   - The election period hasn't been set by the admin
   - The current time is outside the voting window (before start or after end)

3. **Already Voted**
   - The voter has already cast a vote in this election
   - The contract prevents double-voting

4. **Candidate Doesn't Exist**
   - The candidate ID doesn't exist or was deleted
   - Invalid candidate ID passed to the vote function

5. **Network/RPC Issues**
   - Ganache or the RPC provider isn't responding correctly
   - Network connectivity issues

**Solutions:**

### Solution 1: Check Voter Registration (Implemented)

The code now checks if a voter is registered before attempting to vote:

```typescript
// This is now done automatically in Vote.tsx
const isRegistered = await checkVoterRegistration(contract, account);
if (!isRegistered) {
  throw new Error('You must enroll your biometric credential before voting.');
}
```

### Solution 2: Use Static Call to Get Revert Reasons

The code now uses `staticCall` to simulate the transaction and extract revert reasons:

```typescript
// Simulate the transaction first
try {
  await contract.vote.staticCall(candidateId);
} catch (simulationError: any) {
  const revertReason = extractRevertReason(simulationError);
  // Handle the revert reason
}
```

### Solution 3: Verify Election Status

Before voting, ensure:
1. Admin has set the voting period
2. Current time is within the voting window
3. Voting hasn't ended

### Solution 4: Check Contract Deployment

Verify:
1. Contract is deployed correctly
2. Contract address in `constants.ts` matches the deployed address
3. ABI is loaded correctly from `abi/Election.json`

### Solution 5: Verify Ganache Connection

1. Ensure Ganache is running
2. Check that MetaMask is connected to the correct network
3. Verify the RPC URL matches Ganache's RPC server URL
4. Check that you have accounts imported in MetaMask

## Step-by-Step Debugging

### 1. Check Voter Registration

```typescript
import { checkVoterRegistration } from './constants';

const isRegistered = await checkVoterRegistration(contract, accountAddress);
console.log('Is registered:', isRegistered);
```

### 2. Check Election Status

```typescript
const start = await contract.votingStart();
const end = await contract.votingEnd();
const now = Math.floor(Date.now() / 1000);

console.log('Voting start:', new Date(Number(start) * 1000));
console.log('Voting end:', new Date(Number(end) * 1000));
console.log('Current time:', new Date(now * 1000));
console.log('Is active:', now >= Number(start) && now <= Number(end));
```

### 3. Check If Already Voted

```typescript
const hasVoted = await contract.voters(accountAddress);
console.log('Has voted:', hasVoted);
```

### 4. Check Candidate Exists

```typescript
const candidate = await contract.candidates(candidateId);
console.log('Candidate exists:', candidate.exists);
```

### 5. Test Contract Function Directly

```typescript
// Try calling the function with staticCall to see the revert reason
try {
  await contract.vote.staticCall(candidateId);
  console.log('Transaction would succeed');
} catch (error: any) {
  console.error('Transaction would fail:', error);
  console.error('Revert reason:', extractRevertReason(error));
}
```

## Error Handling Improvements

The code now includes improved error handling:

1. **Registration Check**: Checks if voter is registered before voting
2. **Transaction Simulation**: Uses `staticCall` to simulate transactions and extract revert reasons
3. **Better Error Messages**: Provides user-friendly error messages based on revert reasons
4. **Fallback Handling**: Handles cases where revert data is missing

## Common Error Messages and Solutions

| Error Message | Solution |
|--------------|----------|
| "You must enroll your biometric credential before voting" | Enroll your biometric credential on the Enroll page |
| "You have already voted in this election" | You can only vote once per election |
| "Voting is not currently active" | Check if admin has set the voting period and if it's currently active |
| "Candidate does not exist" | Verify the candidate ID is correct and the candidate exists |
| "Transaction was rejected by user" | User cancelled the transaction in MetaMask |
| "Transaction failed. Please ensure you have enrolled your biometric credential and voting is active" | Generic error when revert data is missing - check registration and voting status |

## Testing the Fix

To test if the error handling is working:

1. **Test without registration:**
   - Don't enroll a biometric credential
   - Try to vote
   - Should see: "You must enroll your biometric credential before voting"

2. **Test with registration:**
   - Enroll a biometric credential
   - Try to vote during active voting period
   - Should succeed

3. **Test after voting:**
   - Vote once
   - Try to vote again
   - Should see: "You have already voted in this election"

4. **Test outside voting period:**
   - Set voting period to future dates
   - Try to vote
   - Should see: "Voting is not currently active"

## Additional Resources

- See `USAGE_EXAMPLES.md` for code examples
- See `README.md` for setup instructions
- Check the contract code in `contracts/Election.sol` for revert conditions

## Biometric Authentication Issues

### Face Recognition Not Appearing

**Problem**: The system doesn't ask for face recognition during enrollment or voting.

**Explanation**: WebAuthn doesn't give applications direct control over which biometric method is used. The device and browser decide which authenticator to present. If face recognition is not available or not set up, the system may use fingerprint, Touch ID, or another available biometric method.

**Solutions**:
1. **Check device capabilities**: Ensure your device has face recognition and it's enabled
2. **Set up biometrics**: Configure face recognition in your device settings
3. **Browser permissions**: Grant your browser permission to use biometrics
4. **Device settings**: Enable biometric authentication for your browser
5. **Try different browser**: Some browsers have better WebAuthn support
6. **Check system prompts**: Look for authentication prompts from your device or browser

**For detailed information**, see `BIOMETRIC_AUTHENTICATION_GUIDE.md`.

### Biometric Method Mismatch

**Problem**: Different biometric method is used than expected.

**Solution**: The system requires the SAME biometric method used during enrollment. If you enrolled with fingerprint, you must use fingerprint to vote. To change, re-enroll with your preferred method.

## Getting Help

If you're still experiencing issues:

1. Check the browser console for detailed error messages
2. Verify all prerequisites are met (Ganache running, MetaMask connected, etc.)
3. Check that the contract is deployed correctly
4. Verify the contract address in `constants.ts` is correct
5. Check that the ABI is loaded correctly
6. Review `BIOMETRIC_AUTHENTICATION_GUIDE.md` for biometric authentication issues

For more help, open an issue on the GitHub repository with:
- The error message
- Steps to reproduce
- Browser console output
- Contract address and network
- Device type and browser version
- Biometric capabilities of your device

