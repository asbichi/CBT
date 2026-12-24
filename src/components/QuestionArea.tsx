import React, { useState, useEffect } from 'react';
import { Question } from '../types';
import { FormField } from './FormField';
import { ScientificCalculator } from './CalculatorModal';
import { BookOpen, Sparkles, Volume2, Bookmark, Calculator, EyeOff } from 'lucide-react';
import { HIDE_JAMB_CONTENT } from '../lib/jambArchive';

interface QuestionAreaProps {
  question: Question;
  currentIndex: number;
  totalQuestions: number;
  answer: string | string[];
  onAnswerChange: (answer: string | string[]) => void;
  selectedSubjects: string[];
  activeSubject: string;
  onSelectSubject: (subject: string) => void;
  subjectQuestions: Question[];
  subjectQuestionIndex: number;
  subjectTotal: number;
  subjectStats: Record<string, { answered: number; total: number }>;
}

export const isMathsSubject = (subject?: string, questionId?: string): boolean => {
  const s = (subject || '').trim();
  const id = (questionId || '').trim();
  return (
    /\b(math|maths|mathematics|further math|numerical|arithmetic|quantitative)\b/i.test(s) ||
    /\bmath\b|jamb_math/i.test(id)
  );
};

export const isCalculatorSubject = (subject?: string, questionId?: string): boolean => {
  const s = (subject || '').trim();
  const id = (questionId || '').trim();
  return (
    isMathsSubject(s, id) ||
    /\b(physics|physic|phys|chemistry|chem)\b/i.test(s) ||
    /jamb_phy|jamb_chem/i.test(id)
  );
};

const getShortSubjectLabel = (subject?: string): string => {
  const s = (subject || '').toLowerCase();
  if (s.includes('math')) return 'Maths';
  if (s.includes('phys')) return 'Physics';
  if (s.includes('chem')) return 'Chemistry';
  return subject || 'Calc';
};

export const QuestionArea: React.FC<QuestionAreaProps> = ({
  question,
  currentIndex,
  totalQuestions,
  answer,
  onAnswerChange,
  selectedSubjects,
  activeSubject,
  onSelectSubject,
  subjectQuestionIndex,
  subjectTotal,
  subjectStats,
}) => {
  const [showInlineCalc, setShowInlineCalc] = useState(true);
  const needsCalc = isCalculatorSubject(question.subject, question.id);
  const calcLabel = getShortSubjectLabel(question.subject);
  const showInlineCalculator = needsCalc && showInlineCalc;

  // Automatically show the inline scientific calculator on every Maths, Physics, and Chemistry question
  useEffect(() => {
    if (needsCalc) {
      setShowInlineCalc(true);
    }
  }, [question.id, needsCalc]);

  const getSectionColor = (section?: string) => {
    if (!section) return null;
    const s = section.toLowerCase();
    if (s.includes('novel') || s.includes('wounds to wings')) {
      return {
        bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        badge: 'bg-emerald-600 text-white',
        icon: <Bookmark className="w-3.5 h-3.5" />
      };
    }
    if (s.includes('oral') || s.includes('phon')) {
      return {
        bg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        badge: 'bg-indigo-600 text-white',
        icon: <Volume2 className="w-3.5 h-3.5" />
      };
    }
    if (s.includes('lexis') || s.includes('structure')) {
      return {
        bg: 'bg-amber-50 text-amber-800 border-amber-200',
        badge: 'bg-amber-600 text-white',
        icon: <Sparkles className="w-3.5 h-3.5" />
      };
    }
    return {
      bg: 'bg-blue-50 text-blue-800 border-blue-200',
      badge: 'bg-blue-600 text-white',
      icon: <BookOpen className="w-3.5 h-3.5" />
    };
  };

  const sectionStyle = getSectionColor(question.section);

  return (
    <div className={`${showInlineCalculator ? 'max-w-7xl' : 'max-w-4xl'} mx-auto w-full pb-20 transition-all duration-200`}>
      {/* Subject Navigation Tabs Bar */}
      {selectedSubjects.length > 1 && (
        <div className="mb-5 bg-white rounded-xl shadow-sm border border-slate-200 p-1.5 flex flex-wrap gap-1.5 sm:gap-2">
          {selectedSubjects.map((sub) => {
            const isActive = sub.toLowerCase() === (activeSubject || question.subject || '').toLowerCase();
            const stats = subjectStats[sub] || { answered: 0, total: 50 };
            const isFullyAnswered = stats.answered >= stats.total && stats.total > 0;
            const subHasCalc = isCalculatorSubject(sub);

            return (
              <button
                key={sub}
                type="button"
                onClick={() => onSelectSubject(sub)}
                className={`flex-1 min-w-[130px] px-3 py-2.5 rounded-lg text-xs md:text-sm font-semibold transition-all flex items-center justify-between gap-2 border cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  {subHasCalc ? (
                    <Calculator className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-blue-100' : 'text-emerald-600'}`} />
                  ) : (
                    <BookOpen className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-blue-100' : 'text-slate-400'}`} />
                  )}
                  <span className="truncate">{sub}</span>
                </div>
                <span
                  className={`text-[11px] font-mono px-1.5 py-0.5 rounded-md font-bold shrink-0 ${
                    isActive
                      ? 'bg-blue-700/80 text-white'
                      : isFullyAnswered
                      ? 'bg-green-100 text-green-700'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {stats.answered}/{stats.total}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Section Indicator (for English: Novel / Lexis & Structure / Oral English) */}
      {!HIDE_JAMB_CONTENT && question.section && sectionStyle && (
        <div className={`mb-3 px-4 py-2 rounded-xl border flex items-center justify-between gap-3 text-xs md:text-sm font-medium ${sectionStyle.bg}`}>
          <div className="flex items-center gap-2">
            <span className={`p-1 rounded-md ${sectionStyle.badge}`}>
              {sectionStyle.icon}
            </span>
            <span className="font-semibold uppercase tracking-wider text-[11px] md:text-xs">
              {question.section}
            </span>
          </div>
          {question.topic && (
            <span className="text-[11px] font-medium opacity-85 bg-white/70 px-2 py-0.5 rounded-md border border-black/5">
              Topic: {question.topic}
            </span>
          )}
        </div>
      )}

      {/* Main Content Grid: single ScientificCalculator visible on every Mathematics question (side-by-side from md+, right between question & options on mobile) */}
      <div
        className={
          showInlineCalculator
            ? 'grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_276px] xl:grid-cols-[minmax(0,1fr)_308px] gap-4 xl:gap-5 items-start'
            : 'space-y-6'
        }
      >
        {/* Question Header Card */}
        <div
          className={`bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm min-w-0 ${
            showInlineCalculator ? 'order-1 md:col-start-1 md:row-start-1' : ''
          }`}
        >
          <div className="flex flex-wrap justify-between items-center gap-2.5 mb-4 pb-3.5 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              {/* Current Subject Badge */}
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs md:text-sm font-bold border border-blue-200">
                {needsCalc ? (
                  <Calculator className="w-3.5 h-3.5 text-blue-600" />
                ) : (
                  <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                )}
                {question.subject || 'General'}
              </span>

              {HIDE_JAMB_CONTENT || selectedSubjects.length === 0 ? (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs md:text-sm font-semibold border border-slate-200">
                  Question {currentIndex + 1} of {totalQuestions}
                </span>
              ) : (
                <>
                  {/* Subject-specific Question Number */}
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs md:text-sm font-semibold border border-slate-200">
                    Question {subjectQuestionIndex + 1} of {subjectTotal}
                  </span>

                  {/* Overall Question Counter */}
                  <span className="text-slate-400 text-xs font-medium">
                    (Overall: #{currentIndex + 1} of {totalQuestions})
                  </span>
                </>
              )}

              {question.difficulty && (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border uppercase tracking-wide ${
                    question.difficulty === 'Beginner'
                      ? 'bg-green-50 text-green-700 border-green-200'
                      : question.difficulty === 'Middle Class'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-purple-50 text-purple-700 border-purple-200'
                  }`}
                >
                  {question.difficulty}
                </span>
              )}
            </div>

            <span className="text-slate-600 text-xs md:text-sm font-semibold bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200">
              {Number(question.points.toFixed(2))} {Number(question.points.toFixed(2)) === 1 ? 'Mark' : 'Marks'}
            </span>
          </div>

          {/* Question Text */}
          <div className="text-lg md:text-xl font-medium text-slate-900 leading-relaxed font-sans whitespace-pre-line">
            {question.text}
          </div>

          {/* Calculator Access Bar */}
          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs text-slate-500 font-medium">
              {needsCalc
                ? `Scientific calculator attached for ${calcLabel} Q${subjectQuestionIndex + 1}`
                : 'Need to compute values or check calculations?'}
            </span>
            {needsCalc ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowInlineCalc((v) => !v)}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  {showInlineCalc ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Calculator className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Show Calculator</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => (window as any).__OPEN_CALCULATOR__?.()}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                  title="Pop out a draggable floating calculator window"
                >
                  <Calculator className="w-3.5 h-3.5 text-slate-500" />
                  <span>Pop Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => (window as any).__OPEN_CALCULATOR__?.()}
                className="px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5 text-emerald-600" />
                <span>Open Calculator</span>
              </button>
            )}
          </div>
        </div>

        {/* Inline Scientific Calculator (attached to every Mathematics, Physics, and Chemistry question) */}
        {showInlineCalculator && (
          <aside className="order-2 md:col-start-2 md:row-start-1 md:row-span-2 md:sticky md:top-0 w-full max-w-sm mx-auto md:max-w-none">
            <ScientificCalculator
              title={`${calcLabel} Q${subjectQuestionIndex + 1} Calculator`}
              compact
              enableKeyboard
              onClose={() => setShowInlineCalc(false)}
            />
          </aside>
        )}

        {/* Answer Area */}
        <div
          className={`bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm min-w-0 ${
            showInlineCalculator ? 'order-3 md:col-start-1 md:row-start-2' : ''
          }`}
        >
          <FormField
            question={question}
            answer={answer}
            onAnswerChange={onAnswerChange}
          />
        </div>
      </div>
    </div>
  );
};
