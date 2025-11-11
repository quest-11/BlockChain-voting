import React, { useState } from 'react';
import { Contract } from 'ethers';
import { getAssertion, generateChallenge, getStoredCredentialId } from '../biometric/webAuthn';
import { Candidate, ElectionState } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';
import { extractRevertReason, checkVoterRegistration } from '../../constants';

interface VoteProps {
    contract: Contract | null;
    account: string | null;
    candidates: Candidate[];
    electionState: ElectionState;
    refreshData: () => void;
}

const Vote: React.FC<VoteProps> = ({ contract, account, candidates, electionState, refreshData }) => {
    const [isVoting, setIsVoting] = useState<number | null>(null); // Track which candidate is being voted for
    const [error, setError] = useState<string>('');
    const [success, setSuccess] = useState<string>('');

    const { start, end, hasVoted } = electionState;
    const now = Math.floor(Date.now() / 1000);
    const isElectionActive = now >= start && now <= end && start !== 0;
    const isElectionOver = now > end && end !== 0;

    const handleVote = async (candidateId: number, candidateName: string) => {
        if (!contract) {
            setError('Contract not available. Please connect your wallet first.');
            return;
        }

        if (!account) {
            setError('Please connect your wallet first.');
            return;
        }

        if (hasVoted) {
            setError('You have already voted.');
            return;
        }

        if (!isElectionActive) {
            setError('Voting is not currently active.');
            return;
        }

        setIsVoting(candidateId);
        setError('');
        setSuccess('');

        try {
            // Step 0: Check if voter is registered (prevents "missing revert data" error)
            setSuccess('Checking registration status...');
            const isRegistered = await checkVoterRegistration(contract, account);
            
            if (!isRegistered) {
                throw new Error('You must enroll your biometric credential before voting. Please enroll first.');
            }

            // Step 1: Retrieve stored credential ID to ensure same biometric is used
            setSuccess('Retrieving your enrolled credential...');
            const storedCredentialId = getStoredCredentialId(account);
            
            if (!storedCredentialId) {
                throw new Error('No enrolled credential found. Please re-enroll your biometric credential.');
            }

            // Step 2: Authenticate with the SAME biometric used during enrollment
            setSuccess(`🔐 Please use your device's biometric authentication to verify your identity...`);
            setSuccess(`Authenticating... Your device will prompt you to authenticate using the same biometric method (face recognition, fingerprint, etc.) you used during enrollment for voting for ${candidateName}.`);
            
            // Small delay to ensure user sees the message
            await new Promise(resolve => setTimeout(resolve, 500));
            
            const challengeBytes = generateChallenge();
            const challenge = challengeBytes.buffer.slice(challengeBytes.byteOffset, challengeBytes.byteOffset + challengeBytes.byteLength) as ArrayBuffer;
            
            // Use the stored credential ID to ensure the SAME biometric is used
            const assertion = await getAssertion(storedCredentialId, {
                challenge,
                timeout: 120000, // Increased timeout for biometric authentication
                userVerification: 'required', // REQUIRED: Ensures biometric verification
            });

            if (!assertion) {
                throw new Error('Biometric authentication failed. Please try again.');
            }

            // Step 3: Verify that the authenticated credential matches the enrolled one
            if (assertion.rawId) {
                const assertionRawId = new Uint8Array(assertion.rawId);
                const storedRawId = new Uint8Array(storedCredentialId);
                
                if (assertionRawId.length !== storedRawId.length) {
                    throw new Error('Credential mismatch: The biometric used does not match your enrolled biometric. Please use the same biometric method (face recognition, fingerprint, etc.) you used during enrollment.');
                }
                
                let matches = true;
                for (let i = 0; i < assertionRawId.length; i++) {
                    if (assertionRawId[i] !== storedRawId[i]) {
                        matches = false;
                        break;
                    }
                }
                
                if (!matches) {
                    throw new Error('Biometric verification failed: The biometric used does not match your enrolled biometric. Please use the same biometric method (face recognition, fingerprint, etc.) you used during enrollment.');
                }
            }
            
            setSuccess('✅ Biometric authentication successful!');

            // Step 4: Simulate the transaction first to catch revert reasons
            setSuccess('Biometric verified! Validating vote transaction...');
            try {
                await contract.vote.staticCall(candidateId);
            } catch (simulationError: any) {
                // Extract revert reason from simulation
                const revertReason = extractRevertReason(simulationError);
                if (revertReason) {
                    if (revertReason.includes('not registered') || revertReason.includes('Voter is not registered')) {
                        throw new Error('You must enroll your biometric credential before voting. Please enroll first.');
                    } else if (revertReason.includes('already voted')) {
                        throw new Error('You have already voted in this election.');
                    } else if (revertReason.includes('not active') || revertReason.includes('Voting is not active')) {
                        throw new Error('Voting is not currently active. Please check the election period.');
                    } else if (revertReason.includes('does not exist') || revertReason.includes('Candidate does not exist')) {
                        throw new Error('Candidate does not exist.');
                    }
                }
                // If we can't extract the reason, continue and let the actual transaction handle it
                console.warn('Simulation failed but continuing:', simulationError);
            }

            // Step 5: If authentication and simulation succeed, proceed with voting
            setSuccess('✅ Biometric verified successfully! Sending vote transaction... Please confirm in MetaMask.');
            
            const tx = await contract.vote(candidateId);
            
            setSuccess('Transaction sent... waiting for confirmation.');
            await tx.wait();

            setSuccess(`✅ Your vote for ${candidateName} has been successfully cast!`);
            setError('');
            
            // Refresh data to update UI
            refreshData();
        } catch (err: any) {
            console.error('Vote failed:', err);
            
            // Extract revert reason if available
            const revertReason = extractRevertReason(err);
            
            // Provide user-friendly error messages
            if (err.message?.includes('User cancelled') || err.message?.includes('NotAllowedError') || err.message?.includes('cancelled')) {
                setError('Biometric authentication was cancelled. Please try again and complete the authentication when your device prompts you.');
            } else if (err.message?.includes('Credential mismatch') || err.message?.includes('verification failed') || err.message?.includes('does not match your enrolled')) {
                setError(err.message);
            } else if (err.message?.includes('No enrolled credential found')) {
                setError('No enrolled credential found. Please re-enroll your biometric credential.');
            } else if (err.message?.includes('timeout') || err.message?.includes('Timeout')) {
                setError('Authentication timeout. Please try again and complete the biometric scan promptly when your device prompts you.');
            } else if (err.message?.includes('WebAuthn is not supported')) {
                setError('WebAuthn is not supported in this browser. Please use a modern browser that supports biometric authentication.');
            } else if (revertReason) {
                // Use extracted revert reason
                if (revertReason.includes('not registered') || revertReason.includes('Voter is not registered')) {
                    setError('You must enroll your biometric credential before voting. Please enroll first.');
                } else if (revertReason.includes('already voted')) {
                    setError('You have already voted in this election.');
                } else if (revertReason.includes('not active') || revertReason.includes('Voting is not active')) {
                    setError('Voting is not currently active. Please check the election period.');
                } else if (revertReason.includes('does not exist') || revertReason.includes('Candidate does not exist')) {
                    setError('Candidate does not exist.');
                } else {
                    setError(`Smart contract error: ${revertReason}`);
                }
            } else if (err.message?.includes('Voter is not registered') || err.message?.includes('enroll your biometric credential')) {
                setError(err.message);
            } else if (err.message?.includes('already voted')) {
                setError('You have already voted in this election.');
            } else if (err.message?.includes('Voting is not active')) {
                setError('Voting is not currently active. Please check the election period.');
            } else if (err.message?.includes('user rejected') || err.code === 4001) {
                setError('Transaction was rejected. Please try again.');
            } else if (err.message?.includes('missing revert data') || err.code === 'CALL_EXCEPTION') {
                setError('Transaction failed. Please ensure you have enrolled your biometric credential and voting is active.');
            } else if (err.reason) {
                setError(`Smart contract error: ${err.reason}`);
            } else {
                setError(err.message || 'Failed to cast vote. Please try again.');
            }
            setSuccess('');
        } finally {
            setIsVoting(null);
            // Clear messages after 8 seconds
            setTimeout(() => {
                setSuccess('');
                setError('');
            }, 8000);
        }
    };

    if (!account) {
        return (
            <div className="max-w-4xl mx-auto bg-brand-gray/50 p-8 rounded-lg shadow-lg">
                <h2 className="text-3xl font-bold text-center mb-6">Cast Your Vote</h2>
                <div className="bg-yellow-500/20 text-yellow-300 p-4 rounded-md text-center">
                    Please connect your wallet first to cast your vote.
                </div>
            </div>
        );
    }

    if (!contract) {
        return (
            <div className="max-w-4xl mx-auto bg-brand-gray/50 p-8 rounded-lg shadow-lg">
                <h2 className="text-3xl font-bold text-center mb-6">Cast Your Vote</h2>
                <div className="bg-red-500/20 text-red-300 p-4 rounded-md text-center">
                    Contract not available. Please ensure your wallet is connected and the contract is deployed.
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <h2 className="text-4xl font-bold text-center tracking-tight">Cast Your Vote</h2>

            {/* Election Status Banner */}
            <div className={`p-4 rounded-lg text-center font-semibold ${
                hasVoted 
                    ? 'bg-purple-500/20 text-purple-300'
                    : isElectionOver
                    ? 'bg-red-500/20 text-red-300'
                    : !isElectionActive
                    ? 'bg-yellow-500/20 text-yellow-300'
                    : 'bg-green-500/20 text-green-300'
            }`}>
                {hasVoted 
                    ? 'Thank you for voting! Your vote has been recorded.'
                    : isElectionOver
                    ? 'The election has ended. See the final results below.'
                    : !isElectionActive
                    ? start === 0 
                        ? 'The election period has not been set by the admin yet.'
                        : `Election starts on: ${new Date(start * 1000).toLocaleString()}`
                    : 'Election is LIVE! Cast your vote now.'
                }
            </div>

            {/* Error and Success Messages */}
            {error && (
                <div className="bg-red-500/20 text-red-300 p-4 rounded-md">
                    <p className="font-semibold">Error:</p>
                    <p>{error}</p>
                </div>
            )}

            {success && (
                <div className="bg-green-500/20 text-green-300 p-4 rounded-md">
                    <p className="font-semibold">Status:</p>
                    <p>{success}</p>
                </div>
            )}

            {/* Candidates List */}
            {isElectionOver ? (
                <div className="bg-brand-gray/50 p-6 rounded-lg shadow-lg">
                    <h3 className="text-2xl font-semibold mb-4 text-center">Final Results</h3>
                    {candidates.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {candidates.map(candidate => (
                                <div key={candidate.id} className="bg-brand-dark rounded-lg flex flex-col shadow-md border border-brand-gray/50 text-center overflow-hidden">
                                    <img 
                                        src={candidate.imageUrl || 'https://via.placeholder.com/400x300'} 
                                        alt={candidate.name} 
                                        className="w-full h-48 object-cover bg-brand-gray" 
                                    />
                                    <div className="p-6 flex flex-col flex-grow">
                                        <h4 className="text-xl font-bold">{candidate.name}</h4>
                                        <p className="text-brand-secondary font-semibold mb-4">{candidate.party}</p>
                                        <p className="text-lg font-bold text-brand-primary mt-auto">
                                            Votes: {candidate.voteCount}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-center text-gray-400 py-12">No results to show.</p>
                    )}
                </div>
            ) : (
                <div className="bg-brand-gray/50 p-6 rounded-lg shadow-lg">
                    <h3 className="text-2xl font-semibold mb-4 text-center">
                        {hasVoted ? 'Your Vote is Recorded' : 'Choose Your Candidate'}
                    </h3>
                    {candidates.length === 0 ? (
                        <p className="text-center text-gray-400 py-12">
                            No candidates have been registered yet. Please check back later.
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {candidates.map(candidate => (
                                <div 
                                    key={candidate.id} 
                                    className="bg-brand-dark rounded-lg flex flex-col shadow-md border border-brand-gray/50 text-center overflow-hidden transition-transform duration-300 hover:-translate-y-2"
                                >
                                    <img 
                                        src={candidate.imageUrl || 'https://via.placeholder.com/400x300'} 
                                        alt={candidate.name} 
                                        className="w-full h-48 object-cover bg-brand-gray" 
                                    />
                                    <div className="p-6 flex flex-col flex-grow">
                                        <h4 className="text-xl font-bold">{candidate.name}</h4>
                                        <p className="text-brand-secondary font-semibold mb-4">{candidate.party}</p>
                                        
                                        <div className="mt-auto">
                                            {hasVoted ? (
                                                <div className="w-full bg-gray-600 text-white font-bold py-2 px-4 rounded-md cursor-not-allowed">
                                                    Voted
                                                </div>
                                            ) : (
                                                isElectionActive ? (
                                                    <button 
                                                        onClick={() => handleVote(candidate.id, candidate.name)} 
                                                        disabled={isVoting !== null}
                                                        className="w-full bg-brand-primary hover:bg-brand-primary/80 text-white font-bold py-2 px-4 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                                                    >
                                                        {isVoting === candidate.id ? (
                                                            <>
                                                                <LoadingSpinner />
                                                                <span>Voting...</span>
                                                            </>
                                                        ) : (
                                                            <span>🔐 Authenticate & Vote</span>
                                                        )}
                                                    </button>
                                                ) : (
                                                    <div className="w-full bg-gray-500 text-white font-bold py-2 px-4 rounded-md opacity-50 cursor-not-allowed">
                                                        Voting Not Active
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Loading Overlay */}
            {isVoting !== null && (
                <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/80 p-8 rounded-lg z-50 flex flex-col items-center gap-4 border border-brand-primary max-w-md mx-4">
                    <LoadingSpinner />
                    <span className="text-white text-lg font-semibold text-center">🔐 Biometric Authentication</span>
                    <p className="text-white/90 text-sm text-center font-medium mb-2">
                        Your device will now prompt you to authenticate
                    </p>
                    <p className="text-white/70 text-xs text-center">
                        {success || 'Please use the same biometric method (face recognition, fingerprint, etc.) you used during enrollment. Your device will prompt you when ready.'}
                    </p>
                    <div className="mt-2 text-white/60 text-xs text-center">
                        💡 Look for the authentication prompt from your device or browser
                    </div>
                </div>
            )}

            {/* Information Box */}
            {!hasVoted && isElectionActive && (
                <div className="bg-blue-500/20 text-blue-300 p-4 rounded-md text-sm">
                    <p className="font-semibold mb-2">🔐 Biometric Authentication Required:</p>
                    <ul className="list-disc list-inside space-y-1">
                        <li>You must enroll your biometric credential before voting</li>
                        <li>Biometric verification is required for each vote</li>
                        <li>The SAME biometric method (face recognition, fingerprint, etc.) used during enrollment must be used for voting</li>
                        <li>Your device will prompt you to authenticate when you click "Authenticate & Vote"</li>
                        <li>Your biometric data stays on your device and is never shared</li>
                        <li>You can only vote once per election</li>
                    </ul>
                </div>
            )}
        </div>
    );
};

export default Vote;

