import React, { useState, useEffect } from 'react';
import { Contract } from 'ethers';
import { createCredential, rawIdToBytes32Hex, storeCredentialId, checkAuthenticatorAvailability } from '../biometric/webAuthn';
import LoadingSpinner from '../../components/LoadingSpinner';

interface EnrollProps {
    contract: Contract | null;
    account: string | null;
    onEnrollmentSuccess?: () => void;
}

const Enroll: React.FC<EnrollProps> = ({ contract, account, onEnrollmentSuccess }) => {
    const [isEnrolling, setIsEnrolling] = useState(false);
    const [error, setError] = useState<string>('');
    const [success, setSuccess] = useState<string>('');
    const [authenticatorInfo, setAuthenticatorInfo] = useState<{ platformAvailable: boolean; message: string; canUseFaceRecognition: boolean } | null>(null);
    const [checkingAvailability, setCheckingAvailability] = useState(true);

    useEffect(() => {
        const checkAvailability = async () => {
            try {
                const info = await checkAuthenticatorAvailability();
                setAuthenticatorInfo(info);
            } catch (err) {
                console.error('Error checking authenticator availability:', err);
                setAuthenticatorInfo({
                    platformAvailable: true,
                    message: 'Checking biometric capabilities...',
                    canUseFaceRecognition: true,
                });
            } finally {
                setCheckingAvailability(false);
            }
        };
        checkAvailability();
    }, []);

    const handleEnroll = async () => {
        if (!contract) {
            setError('Contract not available. Please connect your wallet first.');
            return;
        }

        if (!account) {
            setError('Please connect your wallet first.');
            return;
        }

        setIsEnrolling(true);
        setError('');
        setSuccess('');

        try {
            // Step 1: Verify platform authenticator is available
            if (!authenticatorInfo?.platformAvailable) {
                throw new Error('Biometric authentication is not available on this device. Please use a device with face recognition or fingerprint capabilities.');
            }

            // Step 2: Create WebAuthn credential with biometric authentication
            setSuccess('🔐 Please use your device\'s biometric authentication (face recognition, fingerprint, etc.)...');
            setSuccess('Creating biometric credential... Your device will prompt you to authenticate using face recognition, fingerprint, or another biometric method.');
            
            // Small delay to ensure user sees the message
            await new Promise(resolve => setTimeout(resolve, 500));
            
            const credential = await createCredential();

            if (!credential || !credential.rawId) {
                throw new Error('Failed to create credential. Please try again and ensure you complete the biometric authentication.');
            }

            setSuccess('✅ Biometric authentication successful! Processing credential...');

            // Step 3: Store credential ID for future authentications
            // This ensures the SAME biometric (face, fingerprint, etc.) is used for voting
            // If re-enrolling, this will overwrite the previous credential
            setSuccess('Storing credential information...');
            try {
                storeCredentialId(account, credential.rawId);
            } catch (storeError: any) {
                console.warn('Failed to store credential ID locally:', storeError);
                // Continue even if storage fails - the credential is still registered on blockchain
                // User will need to re-enroll if they clear localStorage
            }

            // Step 4: Convert rawId to bytes32 hash
            setSuccess('Processing credential hash...');
            const credentialHash = await rawIdToBytes32Hex(credential.rawId);

            // Step 5: Register credential hash on blockchain
            setSuccess('Registering credential on blockchain... Please confirm the transaction in MetaMask.');
            const tx = await contract.registerVoterCredential(credentialHash);
            
            setSuccess('Transaction sent... waiting for confirmation.');
            await tx.wait();

            setSuccess('✅ Biometric credential successfully enrolled! You can now vote.');
            setError('');
            
            // Call success callback if provided
            if (onEnrollmentSuccess) {
                // Wait a bit for the transaction to be confirmed on the blockchain
                setTimeout(() => {
                    onEnrollmentSuccess();
                }, 1000);
            }
        } catch (err: any) {
            console.error('Enrollment failed:', err);
            
            // Provide user-friendly error messages
            if (err.message?.includes('User cancelled') || err.message?.includes('NotAllowedError') || err.message?.includes('cancelled')) {
                setError('Biometric authentication was cancelled. Please try again and complete the face recognition or fingerprint scan when prompted.');
            } else if (err.message?.includes('not available') || err.message?.includes('NotSupportedError')) {
                setError('Biometric authentication is not available on this device. Please use a device with face recognition, fingerprint, or other biometric capabilities.');
            } else if (err.message?.includes('WebAuthn is not supported')) {
                setError('WebAuthn is not supported in this browser. Please use a modern browser (Chrome, Firefox, Safari, Edge) that supports biometric authentication.');
            } else if (err.message?.includes('timeout') || err.message?.includes('Timeout')) {
                setError('Authentication timeout. Please try again and complete the biometric scan promptly when prompted.');
            } else if (err.message?.includes('user rejected')) {
                setError('Transaction was rejected. Please try again.');
            } else if (err.message?.includes('Credential hash cannot be zero')) {
                setError('Invalid credential. Please try enrolling again.');
            } else if (err.reason) {
                setError(`Smart contract error: ${err.reason}`);
            } else {
                setError(err.message || 'Failed to enroll biometric credential. Please ensure you complete the biometric authentication when prompted by your device.');
            }
            setSuccess('');
        } finally {
            setIsEnrolling(false);
            // Clear messages after 10 seconds
            setTimeout(() => {
                setSuccess('');
                setError('');
            }, 10000);
        }
    };

    if (!account) {
        return (
            <div className="max-w-2xl mx-auto bg-brand-gray/50 p-8 rounded-lg shadow-lg">
                <h2 className="text-3xl font-bold text-center mb-6">Enroll Biometric Credential</h2>
                <div className="bg-yellow-500/20 text-yellow-300 p-4 rounded-md text-center">
                    Please connect your wallet first to enroll your biometric credential.
                </div>
            </div>
        );
    }

    if (!contract) {
        return (
            <div className="max-w-2xl mx-auto bg-brand-gray/50 p-8 rounded-lg shadow-lg">
                <h2 className="text-3xl font-bold text-center mb-6">Enroll Biometric Credential</h2>
                <div className="bg-red-500/20 text-red-300 p-4 rounded-md text-center">
                    Contract not available. Please ensure your wallet is connected and the contract is deployed.
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto bg-brand-gray/50 p-8 rounded-lg shadow-lg">
            <h2 className="text-3xl font-bold text-center mb-6">Enroll Biometric Credential</h2>
            
            <div className="space-y-6">
                {checkingAvailability ? (
                    <div className="bg-yellow-500/20 text-yellow-300 p-4 rounded-md">
                        <p className="font-semibold">Checking biometric capabilities...</p>
                    </div>
                ) : authenticatorInfo && !authenticatorInfo.platformAvailable ? (
                    <div className="bg-red-500/20 text-red-300 p-4 rounded-md">
                        <p className="font-semibold mb-2">⚠️ Biometric Authentication Not Available</p>
                        <p className="text-sm">{authenticatorInfo.message}</p>
                    </div>
                ) : (
                    <div className="bg-blue-500/20 text-blue-300 p-4 rounded-md">
                        <p className="font-semibold mb-2">🔐 Biometric Authentication Enrollment</p>
                        <p className="text-sm mb-2">
                            During enrollment, your device will prompt you to authenticate using <strong>face recognition, fingerprint, or another biometric method</strong>.
                            This biometric authentication will be used to verify your identity before each vote, ensuring that 
                            only you can cast votes from your account.
                        </p>
                        {authenticatorInfo && (
                            <p className="text-sm mb-2 text-blue-200">
                                {authenticatorInfo.message}
                            </p>
                        )}
                        <p className="text-sm">
                            <strong>Important:</strong> Your biometric data stays on your device and is never shared. 
                            Only a secure cryptographic hash is stored on the blockchain. The <strong>same biometric method</strong> 
                            used during enrollment will be required every time you vote.
                        </p>
                        <div className="mt-3 pt-3 border-t border-blue-400/30">
                            <p className="text-xs text-blue-200">
                                <strong>Note:</strong> Your device will automatically choose the available biometric method 
                                (face recognition, fingerprint, etc.) when you click the enroll button. Look for the authentication 
                                prompt from your device or browser. If face recognition is set up and enabled on your device, 
                                it will be used automatically.
                            </p>
                        </div>
                    </div>
                )}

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

                <button
                    onClick={handleEnroll}
                    disabled={isEnrolling || checkingAvailability || (authenticatorInfo ? !authenticatorInfo.platformAvailable : false)}
                    className="w-full bg-brand-primary hover:bg-brand-primary/80 text-white font-bold py-4 px-6 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-3"
                >
                    {isEnrolling ? (
                        <>
                            <LoadingSpinner />
                            <span>Enrolling...</span>
                        </>
                    ) : checkingAvailability ? (
                        <span>Checking capabilities...</span>
                    ) : (
                        <span>🔐 Enroll Biometric Authentication</span>
                    )}
                </button>

                {isEnrolling && (
                    <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/80 p-8 rounded-lg z-50 flex flex-col items-center gap-4 border border-brand-primary max-w-md mx-4">
                        <LoadingSpinner />
                        <span className="text-white text-lg font-semibold text-center">🔐 Biometric Authentication</span>
                        <p className="text-white/90 text-sm text-center font-medium mb-2">
                            Your device will now prompt you to authenticate
                        </p>
                        <p className="text-white/70 text-xs text-center">
                            {success || 'Please use face recognition, fingerprint, or your device\'s biometric method when prompted. Complete the authentication to continue.'}
                        </p>
                        <div className="mt-2 text-white/60 text-xs text-center">
                            💡 Look for the authentication prompt from your device or browser
                        </div>
                    </div>
                )}

                <div className="bg-gray-500/20 text-gray-300 p-4 rounded-md text-sm">
                    <p className="font-semibold mb-2">Privacy & Security:</p>
                    <ul className="list-disc list-inside space-y-1">
                        <li>Your biometric data never leaves your device</li>
                        <li>Only a cryptographic hash is stored on the blockchain</li>
                        <li>You can only enroll once per wallet address</li>
                        <li>Biometric authentication is required before each vote</li>
                        <li>The same biometric method used during enrollment must be used for voting</li>
                        <li>Your device will prompt you when authentication is needed</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default Enroll;

