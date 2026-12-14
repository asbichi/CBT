import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Bookmark, 
  HelpCircle, 
  FileText, 
  ArrowRight,
  ShieldAlert,
  Sparkles,
  X
} from 'lucide-react';
import { AnswerStatus } from '../types';

interface EarlyWarningModalProps {
  isOpen: boolean;
  formattedTime: string;
  secondsRemaining: number;
  totalQuestions: number;
  examStatus: Record<string, AnswerStatus>;
  onClose: () => void;
  onOpenReviewSummary: () => void;
  onSubmitNow: () => void;
}

export const EarlyWarningModal: React.FC<EarlyWarningModalProps> = ({
  isOpen,
  formattedTime,
  secondsRemaining,
  totalQuestions,
  examStatus,
  onClose,
  onOpenReviewSummary,
  onSubmitNow,
}) => {
  // Calculate completion breakdown
  const answeredCount = Object.values(examStatus).filter(s => s === 'answered').length;
  const markedCount = Object.values(examStatus).filter(s => s === 'marked-for-review').length;
  const unansweredCount = Math.max(0, totalQuestions - answeredCount - markedCount);
  const completionPercent = totalQuestions > 0 ? Math.round(((answeredCount + markedCount) / totalQuestions) * 100) : 0;

  // Optional subtle audio chime on open (graceful fallback)
  useEffect(() => {
    if (isOpen) {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          const ctx = new AudioContextClass();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          
          osc.type = 'sine';
          osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
          osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5
          
          gain.gain.setValueAtTime(0.12, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
          
          osc.connect(gain);
          gain.connect(ctx.destination);
          
          osc.start();
          osc.stop(ctx.currentTime + 0.5);
        }
      } catch {
        // Audio playback error or blocked by autoplay policy - non-blocking
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div 
        id="early-warning-modal-overlay"
        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="warning-modal-title"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 8 }}
          transition={{ type: "spring", stiffness: 350, damping: 28 }}
          className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-amber-200 overflow-hidden max-w-lg w-full relative"
        >
          {/* Top Crimson / Amber Alert Header Bar */}
          <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 p-5 sm:p-6 text-white relative">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-inner shrink-0 border border-white/30 animate-pulse">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/20 backdrop-blur-sm text-white mb-1 border border-white/25">
                    <Clock className="w-3 h-3" /> Time Warning
                  </span>
                  <h2 id="warning-modal-title" className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
                    5 Minutes Remaining!
                  </h2>
                </div>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                className="text-white/80 hover:text-white p-1.5 rounded-xl hover:bg-white/20 transition-colors cursor-pointer"
                title="Dismiss Warning"
                aria-label="Dismiss Warning"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Time Badge Display */}
            <div className="mt-4 bg-black/25 backdrop-blur-sm rounded-xl p-3 flex items-center justify-between border border-white/15">
              <span className="text-xs font-medium text-amber-100 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-200" />
                Time Remaining Before Auto-Submission:
              </span>
              <span className="text-2xl font-mono font-black tracking-wider text-white">
                {formattedTime}
              </span>
            </div>
          </div>

          {/* Modal Body Content */}
          <div className="p-5 sm:p-6 space-y-5">
            <p className="text-sm text-slate-600 leading-relaxed">
              Your examination timer has entered the final <strong>5 minutes</strong>. Unsaved or unanswered questions will be automatically locked and evaluated once the countdown reaches <span className="font-mono font-semibold text-red-600">00:00</span>.
            </p>

            {/* Completion Snapshot Card */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
              <div className="flex justify-between items-center mb-2 text-xs">
                <span className="font-bold text-slate-700 uppercase tracking-wider">Exam Progress Summary</span>
                <span className="font-semibold text-slate-500">{answeredCount} of {totalQuestions} completed ({completionPercent}%)</span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-200 rounded-full h-2 mb-4 overflow-hidden">
                <div 
                  className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>

              {/* Metric Pillars */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-white p-2.5 rounded-xl border border-slate-200/60 shadow-xs">
                  <div className="flex items-center justify-center gap-1 text-emerald-600 mb-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span className="text-lg font-bold">{answeredCount}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Answered</span>
                </div>

                <div className="bg-white p-2.5 rounded-xl border border-slate-200/60 shadow-xs">
                  <div className="flex items-center justify-center gap-1 text-amber-600 mb-0.5">
                    <Bookmark className="w-3.5 h-3.5" />
                    <span className="text-lg font-bold">{markedCount}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Marked</span>
                </div>

                <div className="bg-white p-2.5 rounded-xl border border-slate-200/60 shadow-xs">
                  <div className="flex items-center justify-center gap-1 text-red-500 mb-0.5">
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span className="text-lg font-bold">{unansweredCount}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Unanswered</span>
                </div>
              </div>

              {unansweredCount > 0 && (
                <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-amber-800 bg-amber-50/80 p-2.5 rounded-xl border border-amber-200">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>You still have {unansweredCount} unanswered questions to review.</span>
                </div>
              )}
            </div>

            {/* Quick Finalization Recommendations */}
            <div className="text-xs text-slate-500 space-y-1.5 pl-1">
              <p className="flex items-center gap-1.5 font-medium text-slate-700">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Recommended Final Actions:
              </p>
              <ul className="list-disc list-inside space-y-1 text-slate-600 pl-1">
                <li>Check marked questions that you flagged for later review.</li>
                <li>Ensure all multiple choice options are locked in.</li>
                <li>Click <strong>Finalize & Review</strong> to open the full question grid.</li>
              </ul>
            </div>
          </div>

          {/* Action Footer Buttons */}
          <div className="bg-slate-50 p-4 sm:p-5 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs sm:text-sm transition-colors text-center order-3 sm:order-1 cursor-pointer"
            >
              Continue Answering ({formattedTime})
            </button>

            <div className="flex items-center gap-2 order-1 sm:order-2">
              <button
                type="button"
                onClick={onOpenReviewSummary}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <FileText className="w-4 h-4 text-blue-100" />
                <span>Finalize & Review</span>
                <ArrowRight className="w-4 h-4 text-blue-200" />
              </button>

              <button
                type="button"
                onClick={onSubmitNow}
                className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                title="Directly proceed to submission confirmation"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span className="hidden sm:inline">Submit</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
