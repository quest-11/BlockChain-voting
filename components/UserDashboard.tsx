
import React, { useState, useEffect } from 'react';
import { Contract } from 'ethers';
import { Candidate, ElectionState } from '../types';
import LoadingSpinner from './LoadingSpinner';
import ResultsChart from './ResultsChart';

interface UserDashboardProps {
    contract: Contract | null;
    candidates: Candidate[];
    electionState: ElectionState;
    refreshData: () => void;
}

const ElectionStatusBanner: React.FC<{start: number, end: number, hasVoted: boolean}> = ({ start, end, hasVoted }) => {
    const now = Math.floor(Date.now() / 1000);
    let statusText: string;
    let bgColor: string;

    if (start === 0 || end === 0) {
        statusText = "The election period has not been set by the admin yet.";
        bgColor = "bg-yellow-500/20 text-yellow-300";
    } else if (now < start) {
        statusText = `Election starts on: ${new Date(start * 1000).toLocaleString()}`;
        bgColor = "bg-blue-500/20 text-blue-300";
    } else if (now > end) {
        statusText = "The election has ended. See the final results below.";
        bgColor = "bg-red-500/20 text-red-300";
    } else {
        statusText = "Election is LIVE! Cast your vote now.";
        bgColor = "bg-green-500/20 text-green-300";
    }

    if(hasVoted) {
        statusText = "Thank you for voting! Your vote has been recorded.";
        bgColor = "bg-purple-500/20 text-purple-300";
    }

    return (
        <div className={`p-4 rounded-lg text-center font-semibold ${bgColor}`}>
            {statusText}
        </div>
    );
};

const UserDashboard: React.FC<UserDashboardProps> = ({ contract, candidates, electionState, refreshData }) => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [timeLeft, setTimeLeft] = useState('');

    const { start, end, hasVoted } = electionState;
    const now = Math.floor(Date.now() / 1000);
    const isElectionActive = now >= start && now <= end && start !== 0;
    const isElectionOver = now > end && end !== 0;

    useEffect(() => {
        if (!isElectionActive || end <= 0) {
            setTimeLeft('');
            return;
        }

        const interval = setInterval(() => {
            const remaining = end - Math.floor(Date.now() / 1000);
            if (remaining > 0) {
                const days = Math.floor(remaining / (24 * 3600));
                const hours = Math.floor((remaining % (24 * 3600)) / 3600);
                const minutes = Math.floor((remaining % 3600)) / 60;
                const seconds = remaining % 60;
                setTimeLeft(`${days}d ${hours}h ${minutes}m ${seconds}s remaining`);
            } else {
                setTimeLeft('Election has ended.');
                clearInterval(interval);
                refreshData();
            }
        }, 1000);

        return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isElectionActive, end]);

    const castVote = async (candidateId: number) => {
        if (!contract || !isElectionActive || hasVoted) return;
        setIsSubmitting(true);
        setError('');
        setSuccess('');
        try {
            const tx = await contract.vote(candidateId);
            setSuccess('Transaction sent... waiting for confirmation.');
            await tx.wait();
            setSuccess('Your vote has been successfully cast!');
            refreshData();
        } catch (err: any) {
            console.error("Vote failed:", err);
            setError(err?.reason || err.message || 'Failed to cast vote.');
        } finally {
            setIsSubmitting(false);
            setTimeout(() => {
                setSuccess('');
                setError('');
            }, 5000);
        }
    };
    
    return (
        <div className="space-y-8">
            <h2 className="text-4xl font-bold text-center tracking-tight">Voter Portal</h2>
            <ElectionStatusBanner start={start} end={end} hasVoted={hasVoted} />
            {isElectionActive && <p className="text-center font-mono text-lg text-brand-secondary animate-pulse">{timeLeft}</p>}
            
            {isSubmitting && <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/70 p-8 rounded-lg z-50 flex flex-col items-center gap-4"><LoadingSpinner/><span className="text-white">Casting Your Vote...</span></div>}
            {error && <div className="bg-red-500/20 text-red-300 p-3 rounded-md text-center">{error}</div>}
            {success && <div className="bg-green-500/20 text-green-300 p-3 rounded-md text-center">{success}</div>}
            
            {isElectionOver ? (
                 <div className="bg-brand-gray/50 p-6 rounded-lg shadow-lg">
                    <h3 className="text-2xl font-semibold mb-4 text-center">Final Results</h3>
                     {candidates.length > 0 ? <ResultsChart candidates={candidates} /> : <p className="text-center text-gray-400">No results to show.</p>}
                 </div>
            ) : (
                <div className="bg-brand-gray/50 p-6 rounded-lg shadow-lg">
                    <h3 className="text-2xl font-semibold mb-4 text-center">
                        {hasVoted ? 'Your Vote is Recorded' : 'Choose Your Candidate'}
                    </h3>
                    {candidates.length === 0 ? (
                         <p className="text-center text-gray-400 py-12">No candidates have been registered yet. Please check back later.</p>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {candidates.map(candidate => (
                                <div key={candidate.id} className="bg-brand-dark rounded-lg flex flex-col shadow-md border border-brand-gray/50 text-center overflow-hidden transition-transform duration-300 hover:-translate-y-2">
                                    <img src={candidate.imageUrl || 'https://via.placeholder.com/400x300'} alt={candidate.name} className="w-full h-48 object-cover bg-brand-gray" />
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
                                                    onClick={() => castVote(candidate.id)} 
                                                    disabled={isSubmitting}
                                                    className="w-full bg-brand-primary hover:bg-brand-primary/80 text-white font-bold py-2 px-4 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                                >
                                                    Cast Vote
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
        </div>
    );
};

export default UserDashboard;
