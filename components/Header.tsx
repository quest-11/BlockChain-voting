
import React from 'react';

interface HeaderProps {
    account: string | null;
}

const Header: React.FC<HeaderProps> = ({ account }) => {
    return (
        <header className="bg-brand-gray/30 backdrop-blur-sm border-b border-brand-gray shadow-lg sticky top-0 z-50">
            <div className="container mx-auto px-4 py-4 flex justify-between items-center max-w-5xl">
                <h1 className="text-xl font-bold text-white tracking-wider">
                    A secure blockchain voting system integrating with digital wallet identity framework.
                </h1>
                {account && (
                    <div className="bg-brand-primary/20 border border-brand-primary text-brand-light text-xs rounded-full px-4 py-2">
                        Connected: {`${account.substring(0, 6)}...${account.substring(account.length - 4)}`}
                    </div>
                )}
            </div>
        </header>
    );
};

export default Header;
