import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Monitor, 
  Clock, 
  FileText, 
  CheckCircle, 
  AlertTriangle, 
  BookOpen, 
  Sparkles, 
  Volume2, 
  Bookmark, 
  Layers, 
  Award,
  ChevronRight
} from 'lucide-react';
import { CandidateInfo, ExamFormatType, ExamFormatConfig } from '../types';
import { HIDE_JAMB_CONTENT } from '../lib/jambArchive';

interface DashboardProps {
  candidate: CandidateInfo;
  onStart: (selectedSubjects: string[], englishCount: number, otherSubjectCount: number, durationMinutes: number) => void;
  examDuration: number;
  totalQuestions: number;
  availableSubjects: string[];
  activeSession?: {
    answeredCount: number;
    totalQuestions: number;
    secondsRemaining: number;
  } | null;
}

const EXAM_FORMATS: ExamFormatConfig[] = [
  {
    id: 'standard',
    title: 'Standard JAMB UTME (180 Qs)',
    description: 'Official format: 60 English (Novel + Lexis + Oral) + 40 each for 3 subjects',
    englishCount: 60,
    otherSubjectCount: 40,
    totalQuestions: 180,
    durationMinutes: 120,
    badge: 'Official Exam Standard'
  },
  {
    id: 'extended',
    title: 'Comprehensive Mock (210 Qs)',
    description: 'Extended depth: 60 English + 50 each for 3 subjects',
    englishCount: 60,
    otherSubjectCount: 50,
    totalQuestions: 210,
    durationMinutes: 135,
    badge: 'In-Depth Drill'
  },
  {
    id: 'express',
    title: 'Express Drill (120 Qs)',
    description: 'Fast timed session: 30 English + 30 each for 3 subjects',
    englishCount: 30,
    otherSubjectCount: 30,
    totalQuestions: 120,
    durationMinutes: 75,
    badge: 'Speed Practice'
  }
];

export const Dashboard: React.FC<DashboardProps> = ({ 
  candidate, 
  onStart, 
  totalQuestions,
  availableSubjects,
  activeSession
}) => {
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['English Language']);
  const [selectedFormatId, setSelectedFormatId] = useState<ExamFormatType>('standard');
  const [selectionNotice, setSelectionNotice] = useState<string>('');

  const selectedFormat = EXAM_FORMATS.find(f => f.id === selectedFormatId) || EXAM_FORMATS[0];

  const handleSubjectToggle = (subject: string) => {
    if (subject === 'English Language') return; // Compulsory
    setSelectionNotice('');

    setSelectedSubjects(prev => {
      if (prev.includes(subject)) {
        return prev.filter(s => s !== subject);
      } else {
        if (prev.length < 4) {
          return [...prev, subject];
        }
        return prev;
      }
    });
  };

  const handleStartClick = () => {
    if (HIDE_JAMB_CONTENT) {
      onStart([], 0, 0, 60);
      return;
    }
    if (activeSession) {
      onStart(
        selectedSubjects,
        selectedFormat.englishCount,
        selectedFormat.otherSubjectCount,
        selectedFormat.durationMinutes
      );
      return;
    }
    if (selectedSubjects.length !== 4) {
      const remaining = 4 - selectedSubjects.length;
      setSelectionNotice(`Please select ${remaining} more subject${remaining > 1 ? 's' : ''} above before starting.`);
      document.getElementById('subject-selection-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    onStart(
      selectedSubjects,
      selectedFormat.englishCount,
      selectedFormat.otherSubjectCount,
      selectedFormat.durationMinutes
    );
  };

  const calculatedTotal = selectedSubjects.length === 4 
    ? selectedFormat.englishCount + (3 * selectedFormat.otherSubjectCount)
    : selectedFormat.englishCount + ((selectedSubjects.length - 1) * selectedFormat.otherSubjectCount);

  const effectiveQuestionCount = totalQuestions > 0 ? Math.min(100, totalQuestions) : 100;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-start p-4 py-6 pb-12">
      <div className="max-w-4xl w-full bg-white rounded-2xl shadow-xl border border-slate-200 overflow-x-clip">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 p-6 md:p-8 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4 rounded-t-2xl">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white rounded-2xl p-1 shadow-lg flex-shrink-0 flex items-center justify-center overflow-hidden border-2 border-blue-300/40">
              <img 
                src="https://i.ibb.co/vx0QGJ9s/download.jpg" 
                alt="Dialogue Institute Logo" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/30 text-blue-200 text-xs font-semibold uppercase tracking-wider mb-1">
                {HIDE_JAMB_CONTENT
                  ? 'Dialogue Institute of Technology & Management'
                  : 'Unified Tertiary Matriculation Examination (UTME)'}
              </div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                {HIDE_JAMB_CONTENT
                  ? (candidate.examTitle && !candidate.examTitle.toLowerCase().includes('jamb')
                      ? candidate.examTitle
                      : 'DIALOGUE RECRUITMENT APTITUDE TEST')
                  : (candidate.examTitle || 'JAMB CBT Practice Portal')}
              </h1>
              <p className="text-blue-200 text-sm mt-0.5">
                {HIDE_JAMB_CONTENT
                  ? 'Recruitment Computer-Based Examination System'
                  : 'Computer-Based Test Examination System'}
              </p>
            </div>
          </div>
          <div className="bg-blue-950/60 px-5 py-3 rounded-xl border border-blue-700/60 backdrop-blur-sm self-stretch md:self-auto">
            <p className="text-xs font-medium text-blue-300 uppercase tracking-wider">Reg / Phone No</p>
            <p className="font-mono text-lg font-bold text-yellow-300">{candidate.id}</p>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 md:p-8 space-y-8">
          {/* Welcome Notice */}
          <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-5 flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Welcome, {candidate.name}</h2>
              <p className="text-slate-600 text-sm mt-0.5">
                {activeSession
                  ? 'An active examination session was found for your phone number. Your previous answers, question order, and remaining time have been preserved.'
                  : HIDE_JAMB_CONTENT
                    ? 'Your recruitment examination is ready. Review the timing and marking rules below and click Start Examination to begin.'
                    : 'Configure your subject combination and examination format below to begin your authenticated test session.'}
              </p>
            </div>
          </div>

          {activeSession && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-emerald-950">
                    Session Recovery Ready — Resume Where You Stopped
                  </h3>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Progress preserved: <strong>{activeSession.answeredCount} / {activeSession.totalQuestions}</strong> answered &bull; Time left:{' '}
                    <strong className="font-mono">
                      {Math.floor(activeSession.secondsRemaining / 60).toString().padStart(2, '0')}:
                      {(activeSession.secondsRemaining % 60).toString().padStart(2, '0')}
                    </strong>
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 shrink-0">
                Auto-Saved
              </span>
            </div>
          )}

          {HIDE_JAMB_CONTENT ? (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <h3 className="text-slate-800 font-bold text-base flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-600" />
                    Examination Question Pool & Randomized Selection
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {effectiveQuestionCount} questions are randomly arranged for you from the {totalQuestions || 100} uploaded Recruitment Aptitude questions across all assessment areas below.
                  </p>
                </div>
                <span className="text-xs font-bold px-3 py-1 rounded-full border bg-blue-50 text-blue-700 border-blue-200">
                  {effectiveQuestionCount} / {totalQuestions || 100} Questions Active
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {[
                  { name: 'Customer Service', desc: 'Client Care & Complaints' },
                  { name: 'ICT & Office Skills', desc: 'Excel, Word & Email' },
                  { name: 'Verbal Reasoning', desc: 'Comprehension & Grammar' },
                  { name: 'Numerical & Retail Math', desc: 'Discounts, Cash & Ratios' },
                  { name: 'Retail & Inventory', desc: 'Stock & Merchandising' },
                  { name: 'Workplace Safety', desc: 'Health & Emergency Rules' },
                  { name: 'Workplace Ethics', desc: 'Integrity & Compliance' },
                ].map((cat) => (
                  <div
                    key={cat.name}
                    className="p-3.5 rounded-xl border border-blue-200 bg-white shadow-sm flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-semibold text-xs text-slate-800 truncate">
                        {cat.name}
                      </span>
                      <CheckCircle className="w-4 h-4 text-blue-600 shrink-0" />
                    </div>
                    <span className="text-[11px] text-slate-500 mt-1">{cat.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Subject Selection (Compulsory English + 3 chosen) */}
              <div id="subject-selection-section">
                <div className="flex flex-wrap justify-between items-center mb-3 gap-2">
                  <div>
                    <h3 className="text-slate-800 font-bold text-base flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-600" />
                      Select 3 Additional Subjects (English Language is Compulsory)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Select exactly 3 subjects to complete your standard 4-subject JAMB combination.
                    </p>
                  </div>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full border ${
                    selectedSubjects.length === 4 
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300' 
                      : 'bg-amber-50 text-amber-700 border-amber-300'
                  }`}>
                    {selectedSubjects.length}/4 Selected
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {availableSubjects.map((sub) => {
                    const isSelected = selectedSubjects.includes(sub);
                    const isEnglish = sub === 'English Language';
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => handleSubjectToggle(sub)}
                        disabled={isEnglish}
                        className={`p-3.5 rounded-xl border text-sm text-left transition-all relative ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/90 text-blue-900 ring-2 ring-blue-500/20 shadow-sm'
                            : 'border-slate-200 hover:border-blue-300 bg-white text-slate-700 hover:bg-slate-50'
                        } ${isEnglish ? 'cursor-default bg-blue-100/70 border-blue-400 font-semibold' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-xs md:text-sm truncate">{sub}</span>
                          {isSelected && (
                            <CheckCircle className="w-4 h-4 text-blue-600 shrink-0" />
                          )}
                        </div>
                        {isEnglish && (
                          <span className="inline-block mt-1 text-[10px] text-blue-700 bg-blue-200/80 px-1.5 py-0.2 rounded font-medium">
                            Compulsory ({selectedFormat.englishCount} Qs)
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Exam Format & Question Count Selector */}
              <div>
                <div className="mb-3">
                  <h3 className="text-slate-800 font-bold text-base flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    Select Exam Format & Question Count
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Choose the standard 60-question English format with prescribed novel (Wounds to Wings), lexis &amp; structure, and oral English.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {EXAM_FORMATS.map((fmt) => {
                    const isSelected = selectedFormatId === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setSelectedFormatId(fmt.id)}
                        className={`p-4 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/90 ring-2 ring-blue-500/30 shadow-md'
                            : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/80'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {fmt.badge}
                            </span>
                            {isSelected && <CheckCircle className="w-4 h-4 text-blue-600" />}
                          </div>
                          <h4 className="font-bold text-slate-900 text-sm md:text-base">{fmt.title}</h4>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{fmt.description}</p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs text-slate-700 font-medium">
                          <span>📖 {fmt.englishCount} Eng + {fmt.otherSubjectCount} others</span>
                          <span className="font-bold text-blue-700 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {fmt.durationMinutes} mins
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* English Language Structure Deep Dive */}
              <div className="bg-gradient-to-br from-slate-50 to-blue-50/30 border border-slate-200 rounded-2xl p-5">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  English Language Section Breakdown ({selectedFormat.englishCount} Questions)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-white p-3.5 rounded-xl border border-emerald-200 shadow-sm flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-emerald-100 text-emerald-800 shrink-0">
                      <Bookmark className="w-4 h-4" />
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-emerald-950">Prescribed Novel</h5>
                      <p className="text-xs text-emerald-800 mt-0.5 font-medium">
                        {selectedFormat.id === 'express' ? '10 Questions' : '15 Questions'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        "Wounds to Wings" by Samuel Adekoya
                      </p>
                    </div>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-amber-200 shadow-sm flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-amber-100 text-amber-800 shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-amber-950">Lexis & Structure</h5>
                      <p className="text-xs text-amber-800 mt-0.5 font-medium">
                        {selectedFormat.id === 'express' ? '10 Questions' : '25 Questions'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Synonyms, Antonyms, Idioms, Concord, Prepositions
                      </p>
                    </div>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-indigo-200 shadow-sm flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-indigo-100 text-indigo-800 shrink-0">
                      <Volume2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-indigo-950">Oral English</h5>
                      <p className="text-xs text-indigo-800 mt-0.5 font-medium">
                        {selectedFormat.id === 'express' ? '10 Questions' : '20 Questions'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Vowels, Consonants, Rhymes, Syllable & Emphatic Stress
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Details & System Verification Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Details Card */}
            <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm">
              <h3 className="flex items-center text-slate-800 font-bold mb-3 pb-2 border-b border-slate-100 text-sm">
                <FileText className="w-4 h-4 mr-2 text-blue-600" />
                Configured Examination Summary
              </h3>
              {HIDE_JAMB_CONTENT ? (
                <ul className="space-y-2.5 text-xs text-slate-700">
                  <li className="flex justify-between">
                    <span className="text-slate-500">Total Duration:</span>
                    <span className="font-bold text-slate-900">60 Minutes</span>
                  </li>
                  <li className="flex justify-between">
                    <span className="text-slate-500">Question Bank:</span>
                    <span className="font-bold text-blue-700">
                      Recruitment Pool ({totalQuestions} Questions)
                    </span>
                  </li>
                  <li className="flex justify-between">
                    <span className="text-slate-500">Total Marks:</span>
                    <span className="font-bold text-slate-900">100 Marks</span>
                  </li>
                  <li className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-900">
                    <span>Questions Assigned:</span>
                    <span className="text-blue-700 font-mono text-sm">
                      {totalQuestions > 0 ? `${effectiveQuestionCount} Random Questions` : 'Awaiting Upload'}
                    </span>
                  </li>
                </ul>
              ) : (
                <ul className="space-y-2.5 text-xs text-slate-700">
                  <li className="flex justify-between">
                    <span className="text-slate-500">Total Duration:</span>
                    <span className="font-bold text-slate-900">{selectedFormat.durationMinutes} Minutes</span>
                  </li>
                  <li className="flex justify-between">
                    <span className="text-slate-500">English Language:</span>
                    <span className="font-bold text-blue-700">{selectedFormat.englishCount} Questions</span>
                  </li>
                  <li className="flex justify-between">
                    <span className="text-slate-500">Other 3 Subjects:</span>
                    <span className="font-bold text-slate-900">
                      {selectedFormat.otherSubjectCount} Questions each ({3 * selectedFormat.otherSubjectCount} Qs)
                    </span>
                  </li>
                  <li className="flex justify-between">
                    <span className="text-slate-500">Grand Total Questions:</span>
                    <span className="font-bold text-slate-900 font-mono">{calculatedTotal} Questions</span>
                  </li>
                  <li className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-900">
                    <span>Total Marks (UTME):</span>
                    <span className="text-blue-700 font-mono text-sm">400 Marks (100 / subject)</span>
                  </li>
                </ul>
              )}
            </div>

            {/* Security & Lockdown Status */}
            <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm">
              <h3 className="flex items-center text-slate-800 font-bold mb-3 pb-2 border-b border-slate-100 text-sm">
                <Monitor className="w-4 h-4 mr-2 text-blue-600" />
                Security & System Check
              </h3>
              <ul className="space-y-2 text-xs text-slate-700">
                <li className="flex items-center text-emerald-700 font-medium">
                  <CheckCircle className="w-3.5 h-3.5 mr-2 shrink-0 text-emerald-600" />
                  Network Connection Latency: Optimal
                </li>
                <li className="flex items-center text-emerald-700 font-medium">
                  <CheckCircle className="w-3.5 h-3.5 mr-2 shrink-0 text-emerald-600" />
                  Lockdown Browser Engine: Ready
                </li>
                <li className="flex items-center text-emerald-700 font-medium">
                  <CheckCircle className="w-3.5 h-3.5 mr-2 shrink-0 text-emerald-600" />
                  Anti-Cheat Telemetry Monitoring: Active
                </li>
                <li className="flex items-center text-amber-700 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 mr-2 shrink-0 text-amber-600" />
                  Auto-submit enforced on timer expiration
                </li>
              </ul>
            </div>
          </div>

          {HIDE_JAMB_CONTENT && totalQuestions === 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-sm text-amber-800">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <span>
                No assessment questions have been uploaded yet. Please ask the administrator to upload questions in the Admin Portal before beginning.
              </span>
            </div>
          )}

          {selectionNotice && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-sm text-amber-800">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <span>{selectionNotice}</span>
            </div>
          )}

        </div>

        {/* Sticky Action Footer so Start Examination button is always visible */}
        <div className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-200 px-6 md:px-8 py-4 rounded-b-2xl shadow-[0_-4px_20px_rgba(0,0,0,0.06)] flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="text-xs font-medium text-slate-600 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600 shrink-0" />
            {HIDE_JAMB_CONTENT || activeSession ? (
              <span>Clock starts immediately when you enter full-screen mode</span>
            ) : selectedSubjects.length === 4 ? (
              <span className="text-emerald-700 font-semibold">
                4/4 subjects selected ({calculatedTotal} Qs &bull; {selectedFormat.durationMinutes} mins) — Ready to start
              </span>
            ) : (
              <span>
                Selected <strong className="text-slate-900">{selectedSubjects.length}/4</strong> subjects — pick{' '}
                <strong className="text-blue-700">{4 - selectedSubjects.length} more</strong> above to start
              </span>
            )}
          </div>
          <button
            type="button"
            id="start-examination-btn"
            onClick={handleStartClick}
            disabled={HIDE_JAMB_CONTENT && totalQuestions === 0}
            className={`w-full sm:w-auto px-8 py-3.5 rounded-xl font-bold transition-all shadow-md hover:shadow-lg focus:ring-4 focus:ring-blue-100 flex items-center justify-center gap-2 text-sm cursor-pointer shrink-0 ${
              !HIDE_JAMB_CONTENT && !activeSession && selectedSubjects.length !== 4
                ? 'bg-slate-700 hover:bg-slate-800 text-white'
                : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <span>{activeSession ? 'Resume Examination' : 'Start Examination'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
