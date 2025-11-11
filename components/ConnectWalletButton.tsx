
import React from 'react';

interface ConnectWalletButtonProps {
    onClick: () => void;
}

const ConnectWalletButton: React.FC<ConnectWalletButtonProps> = ({ onClick }) => {
    return (
        <div className="flex flex-col items-center justify-center h-full mt-16 text-center">
            <h2 className="text-3xl font-bold mb-4">Welcome to BlockVote</h2>
            <p className="text-gray-400 mb-8 max-w-md">
                A secure and transparent voting system powered by the blockchain.
                Connect your wallet to participate.
            </p>
            <button
                onClick={onClick}
                className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-bold py-3 px-8 rounded-full shadow-lg hover:scale-105 transform transition-transform duration-300 ease-in-out"
            >
                Connect Wallet
            </button>
        </div>
    );
};

export default ConnectWalletButton;
