import React from 'react';
import { Clock, Wifi, Maximize, AlertCircle, FileText } from 'lucide-react';
import { CandidateInfo } from '../types';

interface HeaderProps {
  candidate: CandidateInfo;
  formattedTime: string;
  isWarning: boolean;
  isCritical: boolean;
  isFullscreen: boolean;
  onOpenReviewSummary?: () => void;
  onOpenTimeWarning?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
    candidate, 
    formattedTime, 
    isWarning, 
    isCritical,
    isFullscreen,
    onOpenReviewSummary,
    onOpenTimeWarning
}) => {
  return (
    <header className="bg-slate-900 text-white flex-shrink-0 z-20 shadow-md">
      <div className="flex flex-col sm:flex-row justify-between items-stretch">
        
        {/* Candidate & Exam Info */}
        <div className="p-3 sm:p-4 flex-1 border-b sm:border-b-0 sm:border-r border-slate-700/50 flex flex-col justify-center">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-blue-400">{candidate.examTitle}</h1>
            <div className="flex flex-wrap items-center text-slate-400 text-xs sm:text-sm mt-1 gap-2 sm:gap-3">
                <span className="font-medium text-slate-200">{candidate.name}</span>
                <span className="w-1 h-1 rounded-full bg-slate-600 hidden sm:inline"></span>
                <span className="font-mono text-blue-300 font-semibold">{candidate.id}</span>
                <span className="w-1 h-1 rounded-full bg-slate-600 hidden sm:inline"></span>
                <span className="text-slate-300 font-medium">{candidate.subject}</span>
            </div>
        </div>

        {/* Quick Review Summary Action */}
        {onOpenReviewSummary && (
          <div className="p-2 sm:p-3 flex items-center justify-center border-b sm:border-b-0 sm:border-r border-slate-700/50 bg-slate-800/40 gap-2">
            <button
              onClick={onOpenReviewSummary}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs sm:text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm border border-blue-500/40 cursor-pointer"
              id="header-review-summary-btn"
              title="Quickly review all questions, filter by answered, unanswered, or marked for review"
            >
              <FileText className="w-4 h-4 text-blue-200" />
              <span>Review Summary</span>
            </button>
            <button
              onClick={() => (window as any).__OPEN_CALCULATOR__?.()}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs sm:text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm border border-emerald-500/40 cursor-pointer"
              id="header-calculator-btn"
              title="Open CBT Scientific Calculator"
            >
              <svg className="w-4 h-4 text-emerald-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
              <span>Calculator</span>
            </button>
          </div>
        )}

        {/* Live Timer */}
        <div 
          onClick={onOpenTimeWarning}
          role={onOpenTimeWarning ? "button" : undefined}
          tabIndex={onOpenTimeWarning ? 0 : undefined}
          title={isCritical ? "Final 5 minutes in progress. Click to view time warning summary." : "Examination timer"}
          className={`p-3 sm:p-4 flex flex-col justify-center items-center font-mono tracking-wider border-b sm:border-b-0 sm:border-r border-slate-700/50 min-w-[170px] sm:min-w-[200px] transition-colors ${
            onOpenTimeWarning ? 'cursor-pointer hover:brightness-110' : ''
          } ${isCritical ? 'bg-red-600 text-white animate-pulse' : isWarning ? 'bg-amber-600 text-white' : 'bg-slate-800'}`}
        >
            <div className="flex items-center gap-2 mb-0.5 sm:mb-1">
                <Clock className="w-3.5 h-3.5 sm:w-4 h-4" />
                <span className="text-[10px] sm:text-xs font-sans uppercase tracking-widest font-semibold opacity-90">Time Remaining</span>
            </div>
            <span className="text-2xl sm:text-3xl font-bold">{formattedTime}</span>
        </div>

        {/* Status Indicators */}
        <div className="p-3 sm:p-4 flex flex-col justify-center gap-2 sm:gap-3 min-w-[150px] sm:min-w-[170px] bg-slate-800/50">
             <div className="flex items-center justify-between text-xs font-medium">
                 <span className="text-slate-400">Connection</span>
                 <span className="flex items-center text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded text-[11px] font-semibold">
                     <Wifi className="w-3 h-3 mr-1.5" />
                     Live
                 </span>
             </div>
             <div className="flex items-center justify-between text-xs font-medium">
                 <span className="text-slate-400">Security</span>
                 {isFullscreen ? (
                     <span className="flex items-center text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded text-[11px] font-semibold">
                        <Maximize className="w-3 h-3 mr-1.5" />
                        Locked
                    </span>
                 ) : (
                     <span className="flex items-center text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded text-[11px] font-semibold animate-pulse">
                        <AlertCircle className="w-3 h-3 mr-1.5" />
                        Exposed
                    </span>
                 )}
             </div>
        </div>

      </div>
    </header>
  );
};
