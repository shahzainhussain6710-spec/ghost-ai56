
import React from 'react';

const LoadingSpinner: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-6">
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 border-[3px] border-zinc-900 rounded-full"></div>
        <div className="absolute inset-0 border-[3px] border-white rounded-full border-t-transparent animate-spin"></div>
        <div className="absolute inset-3 border-[1px] border-zinc-800 rounded-full"></div>
        <div className="absolute inset-3 border-[1px] border-zinc-400 rounded-full border-b-transparent animate-spin-reverse"></div>
      </div>
      <div className="text-center space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white animate-pulse">Manifesting...</p>
        <p className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest">Quantum Rendering in Progress</p>
      </div>
      <style>{`
        @keyframes spin-reverse {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }
        .animate-spin-reverse {
          animation: spin-reverse 2s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default LoadingSpinner;
