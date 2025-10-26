import React from 'react';
import { OrbState } from '../types';

interface OrbProps {
  state: OrbState;
}

const Orb: React.FC<OrbProps> = ({ state }) => {
  const getStateClasses = () => {
    switch (state) {
      case OrbState.LISTENING:
        return 'bg-blue-500 shadow-blue-400/30 scale-110 animate-pulse-fast';
      case OrbState.THINKING:
        return 'bg-purple-500 shadow-purple-400/30 animate-spin-slow';
      case OrbState.SPEAKING:
        return 'bg-teal-400 shadow-teal-300/30 animate-pulse-speak';
      case OrbState.ERROR:
        return 'bg-red-500 shadow-red-400/30 animate-ping-once';
      case OrbState.IDLE:
      default:
        return 'bg-gray-700 shadow-gray-500/20 animate-pulse-slow';
    }
  };

  return (
    <div className="relative w-64 h-64 md:w-80 md:h-80 flex items-center justify-center">
      <div
        className={`absolute inset-0 rounded-full transition-all duration-500 ease-in-out shadow-xl ${getStateClasses()}`}
      />
      <div
        className={`absolute inset-0 rounded-full opacity-40 blur-xl ${getStateClasses()}`}
      />
    </div>
  );
};

// Helper component for adding custom animations to Tailwind
const CustomAnimations: React.FC = () => (
  <style>{`
    @keyframes pulse-fast {
      0%, 100% { transform: scale(1.02); opacity: 1; }
      50% { transform: scale(1.1); opacity: 0.9; }
    }
    @keyframes pulse-slow {
      0%, 100% { transform: scale(1); opacity: 0.8; }
      50% { transform: scale(1.02); opacity: 1; }
    }
    @keyframes pulse-speak {
      0%, 100% { transform: scale(1.0); }
      50% { transform: scale(1.05); }
    }
    @keyframes spin-slow {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
     @keyframes ping-once {
      75%, 100% {
        transform: scale(1.5);
        opacity: 0;
      }
    }

    .animate-pulse-fast { animation: pulse-fast 1s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    .animate-pulse-slow { animation: pulse-slow 4s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    .animate-pulse-speak { animation: pulse-speak 0.4s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    .animate-spin-slow { animation: spin-slow 8s linear infinite; }
    .animate-ping-once { animation: ping-once 1s cubic-bezier(0, 0, 0.2, 1); }
  `}</style>
);


export { Orb, CustomAnimations };
