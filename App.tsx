
import React, { useEffect, useState, useCallback } from 'react';
import { BrowserProvider, Contract } from 'ethers';
import { ELECTION_CONTRACT_ADDRESS, checkVoterRegistration } from './constants';
import { Candidate, ElectionState } from './types';
import Header from './components/Header';
import AdminDashboard from './components/AdminDashboard';
import UserDashboard from './components/UserDashboard';
import ConnectWalletButton from './components/ConnectWalletButton';
import LoadingSpinner from './components/LoadingSpinner';
import Enroll from './src/pages/Enroll';
import Vote from './src/pages/Vote';

const App: React.FC = () => {
    const [, setProvider] = useState<BrowserProvider | null>(null);
    const [account, setAccount] = useState<string | null>(null);
    const [contract, setContract] = useState<Contract | null>(null);
    const [isAdmin, setIsAdmin] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [abi, setAbi] = useState<any[] | null>(null);

    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [electionState, setElectionState] = useState<ElectionState>({
        start: 0,
        end: 0,
        hasVoted: false,
    });
    const [isRegistered, setIsRegistered] = useState<boolean | null>(null);
    const [currentView, setCurrentView] = useState<'enroll' | 'vote' | 'dashboard'>('dashboard');

    // Configuration Check: Halt the app if the contract address is not set.
    // Note: Update this check if you need to validate the contract address
    if (!ELECTION_CONTRACT_ADDRESS || ELECTION_CONTRACT_ADDRESS.length < 10) {
        return (
            <div className="min-h-screen bg-brand-dark text-white font-sans">
                <Header account={null} />
                <main className="container mx-auto px-4 py-8 max-w-3xl">
                    <div className="bg-red-900/50 border border-red-500 rounded-lg p-8">
                        <h2 className="text-3xl font-bold text-red-300 mb-4 text-center">Configuration Required</h2>
                        <p className="text-lg text-red-200 mb-6 text-center">
                            Deploy the smart contract and add its address to get started.
                        </p>
                        <div className="text-left bg-brand-dark p-6 rounded-lg font-mono text-gray-300 space-y-4 text-sm md:text-base">
                            <p>1. Open a terminal and run the compile command:</p>
                            <pre className="bg-gray-900 p-3 rounded-md text-brand-primary overflow-x-auto"><code>truffle compile</code></pre>
                            <p>2. Deploy the contract to Ganache:</p>
                            <pre className="bg-gray-900 p-3 rounded-md text-brand-primary overflow-x-auto"><code>truffle migrate --reset</code></pre>
                            <p>3. Copy the <code className="text-yellow-300">contract address</code> from the terminal output.</p>
                            <p>4. Open the file: <code className="bg-gray-900 px-2 py-1 rounded-md text-yellow-300">src/constants.ts</code></p>
                            <p>5. Paste your copied address:</p>
                            <pre className="bg-gray-900 p-3 rounded-md text-yellow-300 overflow-x-auto"><code>export const ELECTION_CONTRACT_ADDRESS = "0x...YourCopiedAddress";</code></pre>
                            <p>6. Save the file and <span className="font-bold text-white">refresh this page.</span> (No need to copy the ABI!)</p>
                        </div>
                         <p className="mt-6 text-gray-400 text-center">For more details, see the <code className="bg-gray-900 px-1 py-0.5 rounded-md">README.md</code> file.</p>
                    </div>
                </main>
            </div>
        );
    }

    const connectWallet = useCallback(async (isAutoConnect = false) => {
        if (!abi) {
            if (!isAutoConnect) setError("Contract details are still loading. Please wait a moment and try again.");
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            if (window.ethereum) {
                const web3Provider = new BrowserProvider(window.ethereum);
                
                let accounts;
                if (isAutoConnect) {
                    accounts = await web3Provider.send('eth_accounts', []);
                } else {
                    accounts = await web3Provider.send('eth_requestAccounts', []);
                }

                if (accounts.length === 0) {
                    setIsLoading(false);
                    return; 
                }

                setProvider(web3Provider);
                const signer = await web3Provider.getSigner();
                const currentAccount = await signer.getAddress();
                setAccount(currentAccount);
                
                const electionContract = new Contract(ELECTION_CONTRACT_ADDRESS, abi, signer);
                setContract(electionContract);
                
                const adminAddress = await electionContract.admin();
                setIsAdmin(adminAddress.toLowerCase() === currentAccount.toLowerCase());
                
            } else {
                setError('MetaMask is not installed. Please install it to use this DApp.');
            }
        } catch (err: any) {
            console.error("Connection failed:", err);
            if (err.code !== 4001) { // 4001 is user rejection
                 setError(err.reason || err.message || 'Failed to connect wallet. Is the contract address correct?');
            }
        } finally {
            setIsLoading(false);
        }
    }, [abi]);

    const fetchContractData = useCallback(async () => {
        if (!contract || !account) return;
        setIsLoading(true);
        try {
            const candidateCount = await contract.candidatesCount();
            const fetchedCandidates: Candidate[] = [];
            for (let i = 1; i <= candidateCount; i++) {
                const c = await contract.candidates(i);
                if(c.id > 0) { // Check if candidate exists (wasn't deleted)
                    fetchedCandidates.push({
                        id: Number(c.id),
                        name: c.name,
                        party: c.party,
                        imageUrl: c.imageUrl,
                        voteCount: Number(c.voteCount),
                    });
                }
            }
            setCandidates(fetchedCandidates);

            const start = await contract.votingStart();
            const end = await contract.votingEnd();
            const hasVoted = await contract.voters(account);
            setElectionState({
                start: Number(start),
                end: Number(end),
                hasVoted,
            });

            // Check if voter is registered
            try {
                const registered = await checkVoterRegistration(contract, account);
                setIsRegistered(registered);
            } catch (err) {
                console.error("Error checking registration:", err);
                setIsRegistered(false);
            }

        } catch (err) {
            console.error("Error fetching data:", err);
            setError("Could not fetch data from the contract. Ensure it's deployed and the address is correct.");
        } finally {
            setIsLoading(false);
        }
    }, [account, contract]);

    useEffect(() => {
        const loadApp = async () => {
            setIsLoading(true);
            setError(null);
            try {
                // Fetch ABI directly from the build artifacts
                const response = await fetch('./abi/Election.json');
                if (!response.ok) {
                    throw new Error("Failed to load contract ABI. Please run `truffle compile` first, then refresh the page.");
                }
                const electionJson = await response.json();
                if (!electionJson.abi) {
                    throw new Error("'abi' key not found in Election.json. Ensure the file is a valid Truffle artifact.");
                }
                setAbi(electionJson.abi);
            } catch (err: any) {
                setError(err.message);
                setIsLoading(false);
            }
        };
        loadApp();
    }, []);
    
    useEffect(() => {
        if (abi) {
            connectWallet(true);
        }
    }, [abi, connectWallet]);

    useEffect(() => {
        if (contract && account) {
            fetchContractData();
            
            const listener = () => {
                console.log("Event received, refreshing data...");
                fetchContractData();
            };

            contract.on('VotedEvent', listener);
            contract.on('CandidateAdded', listener);
            contract.on('CandidateDeleted', listener);
            contract.on('ElectionPeriodSet', listener);
            contract.on('VoterCredentialRegistered', listener);

            return () => {
                contract.off('VotedEvent', listener);
                contract.off('CandidateAdded', listener);
                contract.off('CandidateDeleted', listener);
                contract.off('ElectionPeriodSet', listener);
                contract.off('VoterCredentialRegistered', listener);
            };
        }
    }, [contract, account, fetchContractData]);

    // Auto-navigate based on registration status
    useEffect(() => {
        if (!isAdmin && account && contract && isRegistered !== null) {
            if (!isRegistered && currentView === 'dashboard') {
                setCurrentView('enroll');
            } else if (isRegistered && currentView === 'enroll') {
                setCurrentView('vote');
            } else if (isRegistered && currentView === 'dashboard') {
                setCurrentView('vote');
            }
        }
    }, [isRegistered, isAdmin, account, contract, currentView]);

    useEffect(() => {
        const handleAccountsChanged = (accounts: string[]) => {
            if (accounts.length > 0) {
                 window.location.reload();
            } else {
                setAccount(null);
                setContract(null);
                setIsAdmin(false);
            }
        };

        if (window.ethereum) {
            window.ethereum.on('accountsChanged', handleAccountsChanged);
        }

        return () => {
            if (window.ethereum) {
                window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
            }
        };
    }, []);
    

    const renderContent = () => {
        if (isLoading) {
            return <div className="flex justify-center items-center h-64"><LoadingSpinner /></div>;
        }
        if (error && !account) {
             return (
                 <div className="flex flex-col items-center justify-center text-center mt-8">
                    <div className="text-red-400 bg-red-900/20 p-4 rounded-lg mb-8 max-w-xl">{error}</div>
                    <ConnectWalletButton onClick={() => connectWallet(false)} />
                </div>
            );
        }
        if (!account) {
            return <ConnectWalletButton onClick={() => connectWallet(false)} />;
        }
         if (error && !contract) {
             return <div className="text-center text-red-400 mt-8 bg-red-900/20 p-4 rounded-lg">{error}</div>;
        }

        if (isAdmin) {
            return <AdminDashboard contract={contract} candidates={candidates} electionState={electionState} refreshData={fetchContractData} />;
        } else {
            // Show loading while checking registration
            if (isRegistered === null && isLoading) {
                return <div className="flex justify-center items-center h-64"><LoadingSpinner /></div>;
            }

            // For non-admin users, show Enroll or Vote pages based on registration and current view
            if (currentView === 'enroll' || (isRegistered === false && currentView !== 'vote')) {
                return (
                    <div>
                        <Enroll 
                            contract={contract} 
                            account={account}
                            onEnrollmentSuccess={() => {
                                // Refresh data and switch to vote view after enrollment
                                fetchContractData();
                                // The useEffect will automatically switch to vote view when isRegistered becomes true
                            }}
                        />
                        <div className="mt-4 text-center">
                            <button
                                onClick={() => {
                                    // Refresh to check if enrollment was successful
                                    fetchContractData();
                                }}
                                className="text-brand-primary hover:text-brand-primary/80 underline text-sm"
                            >
                                Already enrolled? Click here to refresh
                            </button>
                        </div>
                    </div>
                );
            } else if (currentView === 'vote' || (isRegistered === true)) {
                return (
                    <div>
                        <div className="mb-4 flex justify-center gap-4">
                            <button
                                onClick={() => setCurrentView('enroll')}
                                className="text-sm text-brand-secondary hover:text-brand-primary underline"
                            >
                                Re-enroll Biometric
                            </button>
                            <span className="text-brand-secondary">|</span>
                            <button
                                onClick={() => setCurrentView('vote')}
                                className="text-sm text-brand-secondary hover:text-brand-primary underline"
                            >
                                Vote
                            </button>
                        </div>
                        <Vote 
                            contract={contract}
                            account={account}
                            candidates={candidates}
                            electionState={electionState}
                            refreshData={fetchContractData}
                        />
                    </div>
                );
            } else {
                // Fallback to UserDashboard for backward compatibility
                return <UserDashboard contract={contract} candidates={candidates} electionState={electionState} refreshData={fetchContractData} />;
            }
        }
    };

    return (
        <div className="min-h-screen bg-brand-dark text-white font-sans">
            <Header account={account} />
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                {renderContent()}
            </main>
        </div>
    );
};

export default App;
