
import React from 'react';
import { Candidate } from '../types';

interface ResultsChartProps {
    candidates: Candidate[];
}

const ResultsChart: React.FC<ResultsChartProps> = ({ candidates }) => {
    const sortedCandidates = [...candidates].sort((a, b) => b.voteCount - a.voteCount);
    const totalVotes = sortedCandidates.reduce((sum, c) => sum + c.voteCount, 0);

    return (
        <div className="space-y-4">
            {sortedCandidates.length > 0 ? sortedCandidates.map((candidate, index) => {
                 const percentage = totalVotes > 0 ? (candidate.voteCount / totalVotes) * 100 : 0;
                 return (
                    <div key={candidate.id} className="w-full">
                        <div className="flex justify-between items-center mb-1">
                            <div className="flex items-center gap-3">
                                <span className={`font-bold text-lg ${index === 0 ? 'text-yellow-300' : 'text-white'}`}>#{index+1} {candidate.name}</span>
                                <span className="text-sm text-gray-400">{candidate.party}</span>
                            </div>
                            <span className="font-bold text-brand-light">{candidate.voteCount} Votes</span>
                        </div>
                        <div className="w-full bg-brand-dark rounded-full h-4">
                            <div
                                className="bg-gradient-to-r from-brand-secondary to-brand-primary h-4 rounded-full transition-all duration-1000 ease-out"
                                style={{ width: `${percentage}%` }}
                            ></div>
                        </div>
                    </div>
                 )
            }) : <p className="text-gray-400 text-center py-8">No votes have been cast yet.</p>}
        </div>
    );
};

export default ResultsChart;
