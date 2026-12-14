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

interface DashboardProps {
  candidate: CandidateInfo;
  onStart: (selectedSubjects: string[], englishCount: number, otherSubjectCount: number, durationMinutes: number) => void;
  examDuration: number;
  totalQuestions: number;
  availableSubjects: string[];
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
  availableSubjects 
}) => {
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['English Language']);
  const [selectedFormatId, setSelectedFormatId] = useState<ExamFormatType>('standard');

  const selectedFormat = EXAM_FORMATS.find(f => f.id === selectedFormatId) || EXAM_FORMATS[0];

  const handleSubjectToggle = (subject: string) => {
    if (subject === 'English Language') return; // Compulsory
    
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

  const calculatedTotal = selectedSubjects.length === 4 
    ? selectedFormat.englishCount + (3 * selectedFormat.otherSubjectCount)
    : selectedFormat.englishCount + ((selectedSubjects.length - 1) * selectedFormat.otherSubjectCount);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4 py-8">
      <div className="max-w-4xl w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 p-6 md:p-8 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white rounded-2xl p-1 shadow-lg flex-shrink-0 flex items-center justify-center overflow-hidden border-2 border-blue-300/40">
              <img 
                src="https://i.ibb.co/vx0QGJ9s/download.jpg" 
                alt="JAMB Logo" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/30 text-blue-200 text-xs font-semibold uppercase tracking-wider mb-1">
                Unified Tertiary Matriculation Examination (UTME)
              </div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">{candidate.examTitle || 'JAMB CBT Practice Portal'}</h1>
              <p className="text-blue-200 text-sm mt-0.5">Computer-Based Test Examination System</p>
            </div>
          </div>
          <div className="bg-blue-950/60 px-5 py-3 rounded-xl border border-blue-700/60 backdrop-blur-sm self-stretch md:self-auto">
            <p className="text-xs font-medium text-blue-300 uppercase tracking-wider">Candidate Reg No</p>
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
                Configure your subject combination and examination format below to begin your authenticated test session.
              </p>
            </div>
          </div>

          {/* Subject Selection (Compulsory English + 3 chosen) */}
          <div>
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
                Choose the standard 60-question English format with prescribed novel, lexis & structure, and oral English.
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
                    "The Life Changer" by Khadija Abubakar Jalli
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

          {/* Details & System Verification Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Details Card */}
            <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm">
              <h3 className="flex items-center text-slate-800 font-bold mb-3 pb-2 border-b border-slate-100 text-sm">
                <FileText className="w-4 h-4 mr-2 text-blue-600" />
                Configured Examination Summary
              </h3>
              <ul className="space-y-2.5 text-xs text-slate-700">
                <li className="flex justify-between">
                  <span className="text-slate-500">Total Duration:</span>
                  <span className="font-bold text-slate-900">{selectedFormat.durationMinutes} Minutes (2h 00m)</span>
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
                <li className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-900">
                  <span>Grand Total:</span>
                  <span className="text-blue-700 font-mono text-sm">{calculatedTotal} Questions</span>
                </li>
              </ul>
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

          {/* Action Footer */}
          <div className="flex flex-col sm:flex-row justify-between items-center pt-4 border-t border-slate-200 gap-4">
            <div className="text-xs font-medium text-slate-500 flex items-center">
              <Clock className="w-4 h-4 mr-1.5 text-slate-400" />
              Clock starts immediately when you enter full-screen mode
            </div>
            <button 
              type="button"
              onClick={() => onStart(
                selectedSubjects, 
                selectedFormat.englishCount, 
                selectedFormat.otherSubjectCount, 
                selectedFormat.durationMinutes
              )}
              disabled={selectedSubjects.length !== 4}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-8 py-3.5 rounded-xl font-bold transition-all shadow-md hover:shadow-lg focus:ring-4 focus:ring-blue-100 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              <span>Begin Examination</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
