import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="glass-effect rounded-2xl p-6 mb-8 text-center">
      <div className="flex items-center justify-center space-x-4 mb-4">
        <div className="w-16 h-16 gradient-bg-alt rounded-2xl flex items-center justify-center pulse-glow">
          <span className="text-white text-2xl font-bold">🏠</span>
        </div>
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">AI Leasing Assistant</h1>
          <p className="text-white/80 text-lg">Your friendly guide to finding the perfect home</p>
        </div>
      </div>
      
      <div className="flex flex-wrap justify-center gap-4 text-sm text-white/70">
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 bg-green-400 rounded-full"></span>
          <span>Real-time availability</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
          <span>Instant pricing</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
          <span>Smart recommendations</span>
        </div>
      </div>
    </header>
  );
};

export default Header;
