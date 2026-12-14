import React from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Eraser, CheckCircle, FileText } from 'lucide-react';
import { AnswerStatus } from '../types';

interface FooterControlsProps {
  onPrevious: () => void;
  onNext: () => void;
  onMarkReview: () => void;
  onClear: () => void;
  onSubmit: () => void;
  onReviewSummary?: () => void;
  isFirst: boolean;
  isLast: boolean;
  currentStatus: AnswerStatus;
}

export const FooterControls: React.FC<FooterControlsProps> = ({
  onPrevious,
  onNext,
  onMarkReview,
  onClear,
  onSubmit,
  onReviewSummary,
  isFirst,
  isLast,
  currentStatus
}) => {
  const isMarked = currentStatus === 'marked-for-review';

  return (
    <div className="bg-white border-t border-slate-200 p-3 sm:p-4 shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-20">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-4">
          
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <button 
                  onClick={onClear}
                  className="flex items-center justify-center px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors flex-1 sm:flex-none cursor-pointer"
                  title="Clear selected answer for this question"
              >
                  <Eraser className="w-4 h-4 mr-1.5 text-slate-500" />
                  Clear
              </button>
              <button 
                  onClick={onMarkReview}
                  className={`flex items-center justify-center px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors flex-1 sm:flex-none cursor-pointer ${isMarked ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100 font-semibold' : 'text-slate-700 bg-white border-slate-300 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200'}`}
                  title="Bookmark question to review later"
              >
                  <Bookmark className={`w-4 h-4 mr-1.5 ${isMarked ? 'fill-amber-500 text-amber-500' : 'text-slate-500'}`} />
                  {isMarked ? 'Marked for Review' : 'Mark for Review'}
              </button>
              {onReviewSummary && (
                <button
                  onClick={onReviewSummary}
                  className="flex items-center justify-center px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors flex-1 sm:flex-none cursor-pointer"
                  title="Open full Review Summary with filtering"
                >
                  <FileText className="w-4 h-4 mr-1.5 text-blue-600" />
                  Review Summary
                </button>
              )}
          </div>

          <div className="flex gap-2 sm:gap-3 w-full sm:w-auto">
              <button 
                  onClick={onPrevious}
                  disabled={isFirst}
                  className="flex items-center justify-center px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-1 sm:flex-none cursor-pointer"
              >
                  <ArrowLeft className="w-4 h-4 mr-1.5" />
                  Previous
              </button>
              
              {!isLast ? (
                <button 
                    onClick={onNext}
                    className="flex items-center justify-center px-6 sm:px-8 py-2.5 text-xs sm:text-sm font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm flex-1 sm:flex-none cursor-pointer"
                >
                    Next
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                </button>
              ) : (
                 <button 
                    onClick={onSubmit}
                    className="flex items-center justify-center px-6 sm:px-8 py-2.5 text-xs sm:text-sm font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors shadow-sm flex-1 sm:flex-none cursor-pointer"
                >
                    Submit Exam
                    <CheckCircle className="w-4 h-4 ml-1.5" />
                </button>
              )}
          </div>

      </div>
    </div>
  );
};
