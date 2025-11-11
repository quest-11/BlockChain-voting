
export interface Candidate {
    id: number;
    name: string;
    party: string;
    imageUrl: string;
    voteCount: number;
}

export interface ElectionState {
    start: number;
    end: number;
    hasVoted: boolean;
}

declare global {
    interface Window {
        ethereum?: any;
    }
}
