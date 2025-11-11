import React, { useState } from 'react';
import { Contract } from 'ethers';
import { Candidate, ElectionState } from '../types';
import LoadingSpinner from './LoadingSpinner';
import ResultsChart from './ResultsChart';

interface AdminDashboardProps {
    contract: Contract | null;
    candidates: Candidate[];
    electionState: ElectionState;
    refreshData: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ contract, candidates, electionState, refreshData }) => {
    const [newCandidateName, setNewCandidateName] = useState('');
    const [newCandidateParty, setNewCandidateParty] = useState('');
    const [newCandidateImageUrl, setNewCandidateImageUrl] = useState('');
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleTransaction = async (txFunction: () => Promise<any>, successMessage: string) => {
        setIsSubmitting(true);
        setError('');
        setSuccess('');
        try {
            const tx = await txFunction();
            setSuccess('Transaction sent... waiting for confirmation.');
            await tx.wait();
            setSuccess(successMessage);
            refreshData();
        } catch (err: any) {
            console.error("Transaction failed:", err);
            const reason = err.reason || err.message || 'Transaction failed.';
            setError(reason.includes('Only admin can call this function') ? 'Action failed: Only the admin (contract deployer) can perform this.' : reason);
        } finally {
            setIsSubmitting(false);
            setTimeout(() => {
                setSuccess('');
                setError('');
            }, 5000);
        }
    };

    const addCandidate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!contract || !newCandidateName || !newCandidateParty) return;
        handleTransaction(
            () => contract.addCandidate(newCandidateName, newCandidateParty, newCandidateImageUrl),
            `Candidate "${newCandidateName}" added successfully!`
        );
        setNewCandidateName('');
        setNewCandidateParty('');
        setNewCandidateImageUrl('');
    };

    const deleteCandidate = async (id: number) => {
        if (!contract) return;
        const candidate = candidates.find(c => c.id === id);
        if(!confirm(`Are you sure you want to delete candidate: ${candidate?.name}? This action is irreversible.`)) return;

        handleTransaction(
            () => contract.deleteCandidate(id),
            `Candidate with ID ${id} deleted successfully!`
        );
    };
    
    const setElectionPeriod = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!contract || !startTime || !endTime) return;
        const startTimestamp = Math.floor(new Date(startTime).getTime() / 1000);
        const endTimestamp = Math.floor(new Date(endTime).getTime() / 1000);
        handleTransaction(
            () => contract.setVotingPeriod(startTimestamp, endTimestamp),
            'Election period updated successfully!'
        );
    };

    const getElectionStatus = () => {
        const { start, end } = electionState;
        const now = Math.floor(Date.now() / 1000);

        if (start === 0 || end === 0) {
            return { text: "The election period has not been set.", color: "text-yellow-300" };
        } else if (now < start) {
            return { text: `Starts: ${new Date(start * 1000).toLocaleString()}`, color: "text-blue-300" };
        } else if (now > end) {
            return { text: `Ended: ${new Date(end * 1000).toLocaleString()}`, color: "text-red-300" };
        } else {
            return { text: `LIVE until: ${new Date(end * 1000).toLocaleString()}`, color: "text-green-300" };
        }
    };

    const electionStatus = getElectionStatus();

    return (
        <div className="space-y-8">
            <h2 className="text-4xl font-bold text-center text-brand-primary tracking-tight">Admin Dashboard</h2>
            
            {isSubmitting && <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/70 p-8 rounded-lg z-50 flex flex-col items-center gap-4"><LoadingSpinner/><span className="text-white">Processing Transaction...</span></div>}
            {error && <div className="bg-red-500/20 text-red-300 p-3 rounded-md text-center animate-pulse">{error}</div>}
            {success && <div className="bg-green-500/20 text-green-300 p-3 rounded-md text-center">{success}</div>}

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                {/* Management Forms */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Manage Candidates */}
                    <div className="bg-brand-gray/50 p-6 rounded-lg shadow-lg">
                        <h3 className="text-xl font-semibold mb-4 border-b border-brand-gray pb-2">Add New Candidate</h3>
                        <form onSubmit={addCandidate} className="space-y-4">
                            <input
                                type="text"
                                value={newCandidateName}
                                onChange={(e) => setNewCandidateName(e.target.value)}
                                placeholder="Candidate Name"
                                required
                                className="w-full bg-brand-dark border border-brand-gray rounded-md px-3 py-2 focus:ring-brand-primary focus:border-brand-primary"
                                disabled={isSubmitting}
                            />
                            <input
                                type="text"
                                value={newCandidateParty}
                                onChange={(e) => setNewCandidateParty(e.target.value)}
                                placeholder="Party Affiliation"
                                required
                                className="w-full bg-brand-dark border border-brand-gray rounded-md px-3 py-2 focus:ring-brand-primary focus:border-brand-primary"
                                disabled={isSubmitting}
                            />
                            <input
                                type="text"
                                value={newCandidateImageUrl}
                                onChange={(e) => setNewCandidateImageUrl(e.target.value)}
                                placeholder="Image URL (optional)"
                                className="w-full bg-brand-dark border border-brand-gray rounded-md px-3 py-2 focus:ring-brand-primary focus:border-brand-primary"
                                disabled={isSubmitting}
                            />
                            <button type="submit" className="w-full bg-brand-primary hover:bg-brand-primary/80 text-white font-bold py-2 px-4 rounded-md disabled:opacity-50 transition-colors" disabled={isSubmitting || !newCandidateName || !newCandidateParty}>Add Candidate</button>
                        </form>
                    </div>

                    {/* Manage Election Period */}
                    <div className="bg-brand-gray/50 p-6 rounded-lg shadow-lg">
                        <h3 className="text-xl font-semibold mb-4 border-b border-brand-gray pb-2">Set Election Period</h3>
                        <div className="mb-4 text-center p-3 rounded-md bg-brand-dark border border-brand-gray">
                            <p className="text-sm font-medium text-gray-400">Current Status</p>
                            <p className={`text-lg font-semibold ${electionStatus.color}`}>{electionStatus.text}</p>
                        </div>
                        <form onSubmit={setElectionPeriod} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-300">Start Time</label>
                                <input type="datetime-local" onChange={(e) => setStartTime(e.target.value)} className="mt-1 w-full bg-brand-dark border border-brand-gray rounded-md px-3 py-2 text-white" disabled={isSubmitting} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-300">End Time</label>
                                <input type="datetime-local" onChange={(e) => setEndTime(e.target.value)} className="mt-1 w-full bg-brand-dark border border-brand-gray rounded-md px-3 py-2 text-white" disabled={isSubmitting} />
                            </div>
                            <button type="submit" className="w-full bg-brand-secondary hover:bg-brand-secondary/80 text-white font-bold py-2 px-4 rounded-md disabled:opacity-50 transition-colors" disabled={isSubmitting || !startTime || !endTime}>Set Period</button>
                        </form>
                    </div>
                </div>
                 {/* Poll Status & Candidate List */}
                <div className="lg:col-span-3 bg-brand-gray/50 p-6 rounded-lg shadow-lg">
                    <h3 className="text-2xl font-semibold mb-4 text-center">Poll Status</h3>
                    <div className="space-y-6">
                        <div>
                            <h4 className="text-xl font-semibold mb-4">Live Results</h4>
                            {candidates.length > 0 ? <ResultsChart candidates={candidates} /> : <p className="text-gray-400 text-center">No votes recorded yet.</p>}
                        </div>
                        <div>
                            <h4 className="text-xl font-semibold mb-4">Candidate List</h4>
                            <ul className="space-y-3 max-h-96 overflow-y-auto pr-2">
                            {candidates.length > 0 ? candidates.map(c => (
                                <li key={c.id} className="flex justify-between items-center bg-brand-dark p-3 rounded-md transition-shadow hover:shadow-lg">
                                    <div className="flex items-center gap-4">
                                        <img src={c.imageUrl || 'https://via.placeholder.com/40'} alt={c.name} className="w-10 h-10 rounded-full object-cover bg-brand-gray"/>
                                        <div>
                                            <span className="font-medium">{c.name}</span>
                                            <p className="text-xs text-gray-400">{c.party}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className="font-bold text-brand-primary text-lg">{c.voteCount}</span>
                                        <button onClick={() => deleteCandidate(c.id)} className="text-red-400 hover:text-red-500 text-sm font-semibold disabled:opacity-50 transition-colors" disabled={isSubmitting}>Delete</button>
                                    </div>
                                </li>
                            )) : <p className="text-gray-400 text-center">No candidates added yet.</p>}
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;