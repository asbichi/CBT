import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  ArrowLeft, 
  CheckCircle, 
  AlertCircle, 
  Bookmark, 
  Clock, 
  ChevronRight, 
  CheckCircle2, 
  FileText,
  Search,
  Filter,
  Grid,
  List as ListIcon,
  Sparkles,
  BookOpen,
  ArrowUpRight,
  RotateCcw,
  Check
} from 'lucide-react';
import { Question, AnswerStatus, CandidateInfo } from '../types';
import { HIDE_JAMB_CONTENT, isJambSubject } from '../lib/jambArchive';

interface ExamSummaryProps {
  questions: Question[];
  answers: Record<string, string | string[]>;
  examStatus: Record<string, AnswerStatus>;
  onNavigate: (index: number) => void;
  onReturn: () => void;
  onConfirm: () => void;
  formattedTime: string;
  candidate: CandidateInfo;
}

type FilterStatus = 'all' | 'answered' | 'unanswered' | 'marked';
type ViewMode = 'cards' | 'grid';

export const ExamSummary: React.FC<ExamSummaryProps> = ({
  questions,
  answers,
  examStatus,
  onNavigate,
  onReturn,
  onConfirm,
  formattedTime,
  candidate
}) => {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');

  // Total metrics
  const totalQuestions = questions.length;
  const answeredCount = Object.values(examStatus).filter(s => s === 'answered').length;
  const markedCount = Object.values(examStatus).filter(s => s === 'marked-for-review').length;
  const unansweredCount = totalQuestions - answeredCount - markedCount;

  const answeredPercent = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const markedPercent = totalQuestions > 0 ? Math.round((markedCount / totalQuestions) * 100) : 0;
  const unansweredPercent = totalQuestions > 0 ? Math.round((unansweredCount / totalQuestions) * 100) : 0;

  // Extract distinct subjects
  const allSubjects = useMemo(() => {
    if (HIDE_JAMB_CONTENT) return [];
    const subjects = new Set<string>();
    questions.forEach(q => {
      if (q.subject) subjects.add(q.subject);
    });
    return Array.from(subjects);
  }, [questions]);

  // Subject statistics
  const subjectStats = useMemo(() => {
    const stats: Record<string, { total: number; answered: number; marked: number; unanswered: number }> = {};
    allSubjects.forEach(sub => {
      stats[sub] = { total: 0, answered: 0, marked: 0, unanswered: 0 };
    });

    questions.forEach(q => {
      const sub = q.subject || 'General';
      if (!stats[sub]) {
        stats[sub] = { total: 0, answered: 0, marked: 0, unanswered: 0 };
      }
      stats[sub].total++;
      const st = examStatus[q.id] || 'not-visited';
      if (st === 'answered') stats[sub].answered++;
      else if (st === 'marked-for-review') stats[sub].marked++;
      else stats[sub].unanswered++;
    });

    return stats;
  }, [allSubjects, questions, examStatus]);

  // Filtered Questions with indexing
  const filteredQuestions = useMemo(() => {
    return questions.map((q, globalIndex) => {
      const st = examStatus[q.id] || 'not-visited';
      const ans = answers[q.id];
      const hasAnswer = ans && (Array.isArray(ans) ? ans.length > 0 : String(ans).trim().length > 0);
      
      // Calculate subject-specific question index
      const subject = q.subject || 'General';
      const subjectQuestions = questions.filter(item => (item.subject || 'General') === subject);
      const subjectIndex = subjectQuestions.findIndex(item => item.id === q.id);

      return {
        q,
        globalIndex,
        subjectIndex: subjectIndex >= 0 ? subjectIndex : globalIndex,
        status: st,
        answer: ans,
        hasAnswer
      };
    }).filter(item => {
      // 1. Status Filter
      if (statusFilter === 'answered' && item.status !== 'answered') return false;
      if (statusFilter === 'marked' && item.status !== 'marked-for-review') return false;
      if (statusFilter === 'unanswered' && item.status === 'answered') return false; // unvisited or unanswered

      // 2. Subject Filter
      if (selectedSubjectFilter !== 'all' && (item.q.subject || 'General').toLowerCase() !== selectedSubjectFilter.toLowerCase()) {
        return false;
      }

      // 3. Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const textMatch = (item.q.text || '').toLowerCase().includes(query);
        const subMatch = (item.q.subject || '').toLowerCase().includes(query);
        const numMatch = `q${item.globalIndex + 1}`.includes(query) || `question ${item.globalIndex + 1}`.includes(query) || `${item.globalIndex + 1}` === query;
        const optMatch = item.q.options?.some(opt => opt.toLowerCase().includes(query));
        return textMatch || subMatch || numMatch || optMatch;
      }

      return true;
    });
  }, [questions, examStatus, answers, statusFilter, selectedSubjectFilter, searchQuery]);

  // Jump to first unanswered
  const handleJumpToFirstUnanswered = () => {
    const firstUnanswered = questions.findIndex(q => {
      const st = examStatus[q.id] || 'not-visited';
      return st !== 'answered';
    });
    if (firstUnanswered !== -1) {
      onNavigate(firstUnanswered);
    }
  };

  // Jump to first marked for review
  const handleJumpToFirstMarked = () => {
    const firstMarked = questions.findIndex(q => examStatus[q.id] === 'marked-for-review');
    if (firstMarked !== -1) {
      onNavigate(firstMarked);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-screen bg-slate-100 overflow-hidden font-sans"
      id="exam-summary-container"
    >
      {/* Top Header Bar */}
      <header className="bg-slate-900 text-white px-4 md:px-6 py-3.5 shrink-0 shadow-md z-10 flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button 
            onClick={onReturn}
            className="flex items-center justify-center p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-all border border-slate-700 bg-slate-800/80 shadow-sm cursor-pointer"
            id="summary-back-btn"
            title="Return to active examination"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-400" />
              Examination Review Summary
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              Candidate: <span className="text-slate-200 font-semibold">{candidate.name}</span> ({candidate.id})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          {/* Timer Indicator */}
          <div className="flex items-center gap-2.5 bg-slate-800/90 border border-slate-700 px-3.5 py-1.5 rounded-xl shadow-inner">
            <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
            <div className="text-right">
              <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Remaining</span>
              <span className="font-mono text-sm sm:text-base font-bold text-slate-100">{formattedTime}</span>
            </div>
          </div>

          <button 
            onClick={onReturn}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs sm:text-sm font-semibold rounded-xl border border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            Back to Exam
          </button>

          <button 
            onClick={onConfirm}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs sm:text-sm font-bold rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            id="summary-top-submit-btn"
          >
            <span>Submit Exam</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 max-w-7xl w-full mx-auto">
        
        {/* Status Dashboard Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          
          {/* Total Questions */}
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`p-4 rounded-2xl border text-left transition-all shadow-sm relative overflow-hidden cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-blue-600 text-white border-blue-600 ring-2 ring-blue-600 ring-offset-2'
                : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300 hover:bg-blue-50/30'
            }`}
          >
            <div className="flex justify-between items-start mb-2">
              <span className={`text-xs font-bold uppercase tracking-wider ${statusFilter === 'all' ? 'text-blue-100' : 'text-slate-500'}`}>
                Total Questions
              </span>
              <span className={`p-1.5 rounded-lg ${statusFilter === 'all' ? 'bg-blue-700/80 text-white' : 'bg-slate-100 text-slate-600'}`}>
                <Grid className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl md:text-3xl font-extrabold">{totalQuestions}</div>
            <div className={`text-xs mt-1 font-medium ${statusFilter === 'all' ? 'text-blue-200' : 'text-slate-500'}`}>
              Click to view all
            </div>
          </button>

          {/* Answered */}
          <button
            type="button"
            onClick={() => setStatusFilter('answered')}
            className={`p-4 rounded-2xl border text-left transition-all shadow-sm relative overflow-hidden cursor-pointer ${
              statusFilter === 'answered'
                ? 'bg-emerald-600 text-white border-emerald-600 ring-2 ring-emerald-600 ring-offset-2'
                : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30'
            }`}
          >
            <div className="flex justify-between items-start mb-2">
              <span className={`text-xs font-bold uppercase tracking-wider ${statusFilter === 'answered' ? 'text-emerald-100' : 'text-emerald-700'}`}>
                Answered
              </span>
              <span className={`p-1.5 rounded-lg ${statusFilter === 'answered' ? 'bg-emerald-700/80 text-white' : 'bg-emerald-50 text-emerald-600'}`}>
                <CheckCircle className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl md:text-3xl font-extrabold">{answeredCount} <span className="text-xs font-semibold opacity-80">({answeredPercent}%)</span></div>
            <div className={`text-xs mt-1 font-medium ${statusFilter === 'answered' ? 'text-emerald-200' : 'text-slate-500'}`}>
              Click to filter answered
            </div>
          </button>

          {/* Unanswered */}
          <button
            type="button"
            onClick={() => setStatusFilter('unanswered')}
            className={`p-4 rounded-2xl border text-left transition-all shadow-sm relative overflow-hidden cursor-pointer ${
              statusFilter === 'unanswered'
                ? 'bg-rose-600 text-white border-rose-600 ring-2 ring-rose-600 ring-offset-2'
                : 'bg-white text-slate-800 border-slate-200 hover:border-rose-300 hover:bg-rose-50/30'
            }`}
          >
            <div className="flex justify-between items-start mb-2">
              <span className={`text-xs font-bold uppercase tracking-wider ${statusFilter === 'unanswered' ? 'text-rose-100' : 'text-rose-600'}`}>
                Unanswered
              </span>
              <span className={`p-1.5 rounded-lg ${statusFilter === 'unanswered' ? 'bg-rose-700/80 text-white' : 'bg-rose-50 text-rose-600'}`}>
                <AlertCircle className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl md:text-3xl font-extrabold">{unansweredCount} <span className="text-xs font-semibold opacity-80">({unansweredPercent}%)</span></div>
            <div className={`text-xs mt-1 font-medium ${statusFilter === 'unanswered' ? 'text-rose-200' : 'text-slate-500'}`}>
              Click to filter unanswered
            </div>
          </button>

          {/* Marked for Review */}
          <button
            type="button"
            onClick={() => setStatusFilter('marked')}
            className={`p-4 rounded-2xl border text-left transition-all shadow-sm relative overflow-hidden cursor-pointer ${
              statusFilter === 'marked'
                ? 'bg-amber-600 text-white border-amber-600 ring-2 ring-amber-600 ring-offset-2'
                : 'bg-white text-slate-800 border-slate-200 hover:border-amber-300 hover:bg-amber-50/30'
            }`}
          >
            <div className="flex justify-between items-start mb-2">
              <span className={`text-xs font-bold uppercase tracking-wider ${statusFilter === 'marked' ? 'text-amber-100' : 'text-amber-700'}`}>
                Marked for Review
              </span>
              <span className={`p-1.5 rounded-lg ${statusFilter === 'marked' ? 'bg-amber-700/80 text-white' : 'bg-amber-50 text-amber-600'}`}>
                <Bookmark className="w-4 h-4 fill-current" />
              </span>
            </div>
            <div className="text-2xl md:text-3xl font-extrabold">{markedCount} <span className="text-xs font-semibold opacity-80">({markedPercent}%)</span></div>
            <div className={`text-xs mt-1 font-medium ${statusFilter === 'marked' ? 'text-amber-200' : 'text-slate-500'}`}>
              Click to filter bookmarked
            </div>
          </button>

        </div>

        {/* Action Callouts & Quick Shortcuts */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase text-slate-500 tracking-wider mr-1">Quick Shortcuts:</span>
            {unansweredCount > 0 && (
              <button
                onClick={handleJumpToFirstUnanswered}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <AlertCircle className="w-3.5 h-3.5" />
                Jump to 1st Unanswered
              </button>
            )}
            {markedCount > 0 && (
              <button
                onClick={handleJumpToFirstMarked}
                className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5 fill-current" />
                Jump to 1st Marked for Review
              </button>
            )}
            <button
              onClick={() => {
                setStatusFilter('all');
                setSelectedSubjectFilter('all');
                setSearchQuery('');
              }}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">
              Showing <strong>{filteredQuestions.length}</strong> of {totalQuestions} questions
            </span>
            <div className="border-l border-slate-200 pl-2 flex items-center gap-1">
              <button
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-lg border text-xs font-medium transition-colors ${viewMode === 'cards' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'text-slate-500 border-transparent hover:bg-slate-100'}`}
                title="Detailed Cards View"
              >
                <ListIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg border text-xs font-medium transition-colors ${viewMode === 'grid' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'text-slate-500 border-transparent hover:bg-slate-100'}`}
                title="Compact Matrix View"
              >
                <Grid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          
          {/* Top Row: Search & Status Filters */}
          <div className="flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
            {/* Status Pills */}
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                All ({totalQuestions})
              </button>
              <button
                onClick={() => setStatusFilter('answered')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                  statusFilter === 'answered'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 text-emerald-800 border-slate-200 hover:bg-emerald-50'
                }`}
              >
                Answered ({answeredCount})
              </button>
              <button
                onClick={() => setStatusFilter('unanswered')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                  statusFilter === 'unanswered'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-slate-50 text-rose-700 border-slate-200 hover:bg-rose-50'
                }`}
              >
                Unanswered ({unansweredCount})
              </button>
              <button
                onClick={() => setStatusFilter('marked')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                  statusFilter === 'marked'
                    ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                    : 'bg-slate-50 text-amber-800 border-slate-200 hover:bg-amber-50'
                }`}
              >
                Marked for Review ({markedCount})
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search questions (e.g., text, #)..."
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Bottom Row: Subject Filter Tabs */}
          {allSubjects.length > 1 && (
            <div className="pt-3 border-t border-slate-100 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0 flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" />
                Subjects:
              </span>
              <button
                onClick={() => setSelectedSubjectFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${
                  selectedSubjectFilter === 'all'
                    ? 'bg-slate-800 text-white border-slate-800 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                All Subjects
              </button>
              {allSubjects.map((sub) => {
                const isSel = selectedSubjectFilter.toLowerCase() === sub.toLowerCase();
                const st = subjectStats[sub] || { total: 50, answered: 0 };
                return (
                  <button
                    key={sub}
                    onClick={() => setSelectedSubjectFilter(sub)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 border cursor-pointer ${
                      isSel
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{sub}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${isSel ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-700'}`}>
                      {st.answered}/{st.total}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Questions Display Area */}
        {filteredQuestions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
            <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3">
              <Filter className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No questions match your filter</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              There are no questions matching the selected status ({statusFilter}) or search criteria.
            </p>
            <button
              onClick={() => {
                setStatusFilter('all');
                setSelectedSubjectFilter('all');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Show All Questions
            </button>
          </div>
        ) : viewMode === 'cards' ? (
          /* Cards View */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredQuestions.map((item) => {
              const { q, globalIndex, subjectIndex, status, answer, hasAnswer } = item;

              let statusBorder = 'border-slate-200 hover:border-blue-300 bg-white';
              let statusBadge = (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                  Unattempted
                </span>
              );

              if (status === 'answered') {
                statusBorder = 'border-emerald-200 hover:border-emerald-400 bg-white';
                statusBadge = (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle className="w-3 h-3 text-emerald-600" />
                    Answered
                  </span>
                );
              } else if (status === 'marked-for-review') {
                statusBorder = 'border-amber-200 hover:border-amber-400 bg-white';
                statusBadge = (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                    <Bookmark className="w-3 h-3 text-amber-600 fill-current" />
                    Marked for Review
                  </span>
                );
              } else if (status === 'unanswered') {
                statusBorder = 'border-rose-200 hover:border-rose-400 bg-white';
                statusBadge = (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    <AlertCircle className="w-3 h-3 text-rose-500" />
                    Unanswered
                  </span>
                );
              }

              // Display answer summary
              let answerDisplay = 'No answer selected';
              if (hasAnswer) {
                if (Array.isArray(answer)) {
                  answerDisplay = answer.join(', ');
                } else {
                  answerDisplay = String(answer);
                }
              }

              return (
                <div
                  key={q.id}
                  onClick={() => onNavigate(globalIndex)}
                  className={`p-4 rounded-2xl border transition-all duration-200 shadow-sm hover:shadow-md cursor-pointer flex flex-col justify-between group ${statusBorder}`}
                  id={`review-summary-card-${globalIndex + 1}`}
                >
                  <div>
                    {/* Card Header */}
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-extrabold px-2.5 py-1 bg-slate-900 text-white rounded-lg shadow-sm">
                          Q{globalIndex + 1}
                        </span>
                        <span className="text-xs font-bold px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded-md">
                          {q.subject || 'General'} {!HIDE_JAMB_CONTENT ? `(Q${subjectIndex + 1})` : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {statusBadge}
                      </div>
                    </div>

                    {/* Question Text Preview */}
                    <h4 className="text-sm font-medium text-slate-900 line-clamp-2 leading-relaxed group-hover:text-blue-600 transition-colors mb-3">
                      {q.text}
                    </h4>
                  </div>

                  {/* Card Bottom / Answer Preview & Jump Action */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Selected Response:
                      </span>
                      <p className={`text-xs truncate font-medium ${hasAnswer ? 'text-slate-800' : 'text-slate-400 italic'}`}>
                        {answerDisplay}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate(globalIndex);
                      }}
                      className="px-3 py-1.5 bg-blue-50 group-hover:bg-blue-600 text-blue-700 group-hover:text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <span>Jump</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Matrix Grid View */
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2">
              {filteredQuestions.map((item) => {
                const { q, globalIndex, subjectIndex, status } = item;
                
                let btnColor = 'bg-white text-slate-700 border-slate-300 hover:border-slate-400 hover:bg-slate-50';
                if (status === 'answered') {
                  btnColor = 'bg-emerald-500 text-white border-emerald-600 hover:bg-emerald-600';
                } else if (status === 'marked-for-review') {
                  btnColor = 'bg-amber-400 text-white border-amber-500 hover:bg-amber-500';
                } else if (status === 'unanswered') {
                  btnColor = 'bg-rose-500 text-white border-rose-600 hover:bg-rose-600';
                }

                return (
                  <button
                    key={q.id}
                    onClick={() => onNavigate(globalIndex)}
                    title={`${q.subject || 'General'} - Q${subjectIndex + 1} (Overall #${globalIndex + 1})\nStatus: ${status}\n${q.text.slice(0, 80)}...`}
                    className={`h-11 rounded-xl text-xs sm:text-sm font-bold border flex flex-col items-center justify-center transition-all shadow-sm hover:scale-105 active:scale-95 cursor-pointer ${btnColor}`}
                  >
                    <span>{globalIndex + 1}</span>
                    <span className="text-[9px] opacity-75 font-normal truncate max-w-[90%]">
                      {q.subject ? q.subject.slice(0, 3).toUpperCase() : 'GEN'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

      </main>

      {/* Footer Submission Bar */}
      <footer className="bg-white border-t border-slate-200 p-4 shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-20">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-2">
            <button 
              onClick={onReturn}
              className="px-5 py-2.5 font-semibold text-xs sm:text-sm text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-all shadow-sm active:scale-95 flex items-center gap-2 cursor-pointer"
              id="summary-footer-back"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Examination
            </button>
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <div className="text-right hidden md:block">
              <span className="text-xs text-slate-500 block">Ready to finish?</span>
              <span className="text-xs font-bold text-slate-700">{answeredCount} of {totalQuestions} answered</span>
            </div>

            <button 
              onClick={onConfirm}
              className="w-full sm:w-auto px-7 py-2.5 font-bold text-xs sm:text-sm text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              id="summary-footer-proceed"
            >
              <CheckCircle className="w-4 h-4" />
              Submit Final Examination
            </button>
          </div>
        </div>
      </footer>
    </motion.div>
  );
};
