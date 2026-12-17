import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from 'recharts';
import {
  TrendingUp,
  Clock,
  Award,
  Users,
  BookOpen,
  Filter,
  BarChart2,
  PieChart as PieIcon,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Download,
  Database,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { HIDE_JAMB_CONTENT } from '../lib/jambArchive';

interface ExamResultRecord {
  id?: string;
  candidate_id?: string;
  candidate_name?: string;
  exam_title?: string;
  subject?: string;
  score?: number;
  total_points?: number;
  percentage?: number;
  time_spent_seconds?: number;
  correct_count?: number;
  incorrect_count?: number;
  unanswered_count?: number;
  created_at?: any;
  security_logs?: any[];
}

interface AdminAnalyticsProps {
  results: ExamResultRecord[];
  onRefresh?: () => void;
  isLoading?: boolean;
  isDarkMode?: boolean;
}

const SCORE_COLORS = {
  excellent: '#10b981', // green-500
  good: '#3b82f6', // blue-500
  average: '#f59e0b', // amber-500
  poor: '#ef4444', // red-500
};

const PIE_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

export const AdminAnalytics: React.FC<AdminAnalyticsProps> = ({
  results,
  onRefresh,
  isLoading = false,
  isDarkMode = false,
}) => {
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [timeRangeFilter, setTimeRangeFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [scoreTierFilter, setScoreTierFilter] = useState<'all' | 'pass' | 'fail'>('all');
  const [isSeedingDemo, setIsSeedingDemo] = useState<boolean>(false);
  const [activeChartTab, setActiveChartTab] = useState<'distribution' | 'time' | 'subjects'>('distribution');

  // Extract list of all unique subjects in the results dataset
  const availableSubjects = useMemo(() => {
    const subjectSet = new Set<string>();
    results.forEach((r) => {
      if (r.subject) {
        // May be comma separated or single subject
        r.subject.split(',').forEach((s) => {
          const trimmed = s.trim();
          if (trimmed) subjectSet.add(trimmed);
        });
      }
    });
    return Array.from(subjectSet).sort();
  }, [results]);

  // Filtered results based on subject, time range, and score tier
  const filteredResults = useMemo(() => {
    return results.filter((item) => {
      // Subject filter
      if (selectedSubjectFilter !== 'all') {
        const itemSubject = (item.subject || '').toLowerCase();
        if (!itemSubject.includes(selectedSubjectFilter.toLowerCase())) {
          return false;
        }
      }

      // Score tier filter
      const pct = item.percentage ?? (item.total_points ? ((item.score || 0) / item.total_points) * 100 : 0);
      if (scoreTierFilter === 'pass' && pct < 50) return false;
      if (scoreTierFilter === 'fail' && pct >= 50) return false;

      // Time Range Filter
      if (timeRangeFilter !== 'all' && item.created_at) {
        const createdDate = item.created_at?.toDate
          ? item.created_at.toDate()
          : new Date(item.created_at);
        if (!isNaN(createdDate.getTime())) {
          const now = new Date();
          const diffMs = now.getTime() - createdDate.getTime();
          const diffDays = diffMs / (1000 * 60 * 60 * 24);

          if (timeRangeFilter === 'today' && diffDays > 1) return false;
          if (timeRangeFilter === 'week' && diffDays > 7) return false;
          if (timeRangeFilter === 'month' && diffDays > 30) return false;
        }
      }

      return true;
    });
  }, [results, selectedSubjectFilter, scoreTierFilter, timeRangeFilter]);

  // KPI Calculations
  const kpis = useMemo(() => {
    const count = filteredResults.length;
    if (count === 0) {
      return {
        totalCandidates: 0,
        averageScore: 0,
        averagePercentage: 0,
        averageTimeSeconds: 0,
        passRate: 0,
        highestScore: 0,
        lowestScore: 0,
        medianPercentage: 0,
        totalQuestionsAnswered: 0,
      };
    }

    let sumPct = 0;
    let sumScore = 0;
    let sumTime = 0;
    let passCount = 0;
    let highest = -Infinity;
    let lowest = Infinity;
    let totalQuestions = 0;
    const percentages: number[] = [];

    filteredResults.forEach((r) => {
      const pct = r.percentage ?? (r.total_points ? ((r.score || 0) / r.total_points) * 100 : 0);
      const score = r.score || 0;
      const timeSec = r.time_spent_seconds || 0;
      const answered = (r.correct_count || 0) + (r.incorrect_count || 0);

      sumPct += pct;
      sumScore += score;
      sumTime += timeSec;
      totalQuestions += answered;
      percentages.push(pct);

      if (pct >= 50) passCount++;
      if (pct > highest) highest = pct;
      if (pct < lowest) lowest = pct;
    });

    percentages.sort((a, b) => a - b);
    const median =
      count % 2 === 0
        ? (percentages[count / 2 - 1] + percentages[count / 2]) / 2
        : percentages[Math.floor(count / 2)];

    return {
      totalCandidates: count,
      averageScore: +(sumScore / count).toFixed(1),
      averagePercentage: +(sumPct / count).toFixed(1),
      averageTimeSeconds: Math.round(sumTime / count),
      passRate: +((passCount / count) * 100).toFixed(1),
      highestScore: highest === -Infinity ? 0 : +highest.toFixed(1),
      lowestScore: lowest === Infinity ? 0 : +lowest.toFixed(1),
      medianPercentage: +median.toFixed(1),
      totalQuestionsAnswered: totalQuestions,
    };
  }, [filteredResults]);

  // 1. Score Distribution Histogram (5 main brackets + detailed 10% buckets)
  const scoreDistributionData = useMemo(() => {
    const buckets = [
      { range: '0-19%', label: '0-19% (Critical)', count: 0, min: 0, max: 19, grade: 'F', color: '#ef4444' },
      { range: '20-39%', label: '20-39% (Needs Help)', count: 0, min: 20, max: 39, grade: 'E', color: '#f97316' },
      { range: '40-59%', label: '40-59% (Average)', count: 0, min: 40, max: 59, grade: 'C/D', color: '#f59e0b' },
      { range: '60-79%', label: '60-79% (Proficient)', count: 0, min: 60, max: 79, grade: 'B', color: '#3b82f6' },
      { range: '80-100%', label: '80-100% (Excellent)', count: 0, min: 80, max: 100, grade: 'A', color: '#10b981' },
    ];

    filteredResults.forEach((r) => {
      const pct = Math.round(r.percentage ?? (r.total_points ? ((r.score || 0) / r.total_points) * 100 : 0));
      for (const bucket of buckets) {
        if (pct >= bucket.min && pct <= bucket.max) {
          bucket.count++;
          break;
        }
      }
    });

    const total = filteredResults.length || 1;
    return buckets.map((b) => ({
      ...b,
      percentageOfTotal: +((b.count / total) * 100).toFixed(1),
    }));
  }, [filteredResults]);

  // Score Tiers for Donut Chart
  const scoreTierPieData = useMemo(() => {
    const tiers = [
      { name: 'Distinction (80-100%)', count: 0, color: '#10b981' },
      { name: 'Credit (60-79%)', count: 0, color: '#3b82f6' },
      { name: 'Pass (50-59%)', count: 0, color: '#f59e0b' },
      { name: 'Unsuccessful (<50%)', count: 0, color: '#ef4444' },
    ];

    filteredResults.forEach((r) => {
      const pct = r.percentage ?? (r.total_points ? ((r.score || 0) / r.total_points) * 100 : 0);
      if (pct >= 80) tiers[0].count++;
      else if (pct >= 60) tiers[1].count++;
      else if (pct >= 50) tiers[2].count++;
      else tiers[3].count++;
    });

    return tiers.filter((t) => t.count > 0);
  }, [filteredResults]);

  // 2. Time Spent vs Score Analysis & Time Duration Brackets
  const timeBracketData = useMemo(() => {
    const brackets = [
      { range: '< 20m', min: 0, max: 1200, count: 0, sumScore: 0, sumTime: 0 },
      { range: '20-40m', min: 1200, max: 2400, count: 0, sumScore: 0, sumTime: 0 },
      { range: '40-60m', min: 2400, max: 3600, count: 0, sumScore: 0, sumTime: 0 },
      { range: '60-90m', min: 3600, max: 5400, count: 0, sumScore: 0, sumTime: 0 },
      { range: '90m+', min: 5400, max: Infinity, count: 0, sumScore: 0, sumTime: 0 },
    ];

    filteredResults.forEach((r) => {
      const timeSec = r.time_spent_seconds || 0;
      const pct = r.percentage ?? (r.total_points ? ((r.score || 0) / r.total_points) * 100 : 0);

      for (const b of brackets) {
        if (timeSec >= b.min && (b.max === Infinity ? true : timeSec < b.max)) {
          b.count++;
          b.sumScore += pct;
          b.sumTime += timeSec;
          break;
        }
      }
    });

    return brackets.map((b) => ({
      bracket: b.range,
      candidates: b.count,
      avgScore: b.count > 0 ? +(b.sumScore / b.count).toFixed(1) : 0,
      avgTimeMinutes: b.count > 0 ? +(b.sumTime / b.count / 60).toFixed(1) : 0,
    }));
  }, [filteredResults]);

  // Scatter/Timeline data: Time (mins) vs Score (%)
  const timeScatterData = useMemo(() => {
    return filteredResults.slice(0, 50).map((r, i) => {
      const timeMin = +((r.time_spent_seconds || 0) / 60).toFixed(1);
      const scorePct = +(r.percentage ?? (r.total_points ? ((r.score || 0) / r.total_points) * 100 : 0)).toFixed(1);
      return {
        id: r.candidate_id || `C-${i + 1}`,
        name: r.candidate_name || `Candidate ${i + 1}`,
        timeMinutes: timeMin,
        score: scorePct,
        subject: r.subject || 'General',
      };
    });
  }, [filteredResults]);

  // 3. Subject-Specific Performance Metrics
  const subjectMetricsData = useMemo(() => {
    const subjectMap: Record<
      string,
      {
        subject: string;
        count: number;
        sumPercentage: number;
        sumTime: number;
        passCount: number;
        highest: number;
        lowest: number;
      }
    > = {};

    results.forEach((r) => {
      const rawSubject = r.subject || 'General';
      const subs = rawSubject.includes(',') ? rawSubject.split(',').map((s) => s.trim()) : [rawSubject];
      const pct = r.percentage ?? (r.total_points ? ((r.score || 0) / r.total_points) * 100 : 0);
      const timeSec = r.time_spent_seconds || 0;

      subs.forEach((subName) => {
        if (!subjectMap[subName]) {
          subjectMap[subName] = {
            subject: subName,
            count: 0,
            sumPercentage: 0,
            sumTime: 0,
            passCount: 0,
            highest: -Infinity,
            lowest: Infinity,
          };
        }

        const stats = subjectMap[subName];
        stats.count++;
        stats.sumPercentage += pct;
        stats.sumTime += timeSec;
        if (pct >= 50) stats.passCount++;
        if (pct > stats.highest) stats.highest = pct;
        if (pct < stats.lowest) stats.lowest = pct;
      });
    });

    return Object.values(subjectMap)
      .map((s) => ({
        subject: s.subject,
        candidates: s.count,
        avgScore: +(s.sumPercentage / s.count).toFixed(1),
        passRate: +((s.passCount / s.count) * 100).toFixed(1),
        avgTimeMinutes: +(s.sumTime / s.count / 60).toFixed(1),
        highest: s.highest === -Infinity ? 0 : +s.highest.toFixed(1),
        lowest: s.lowest === Infinity ? 0 : +s.lowest.toFixed(1),
      }))
      .sort((a, b) => b.candidates - a.candidates);
  }, [results]);

  // Radar chart data comparing subjects
  const subjectRadarData = useMemo(() => {
    return subjectMetricsData.slice(0, 7).map((s) => ({
      subject: s.subject.length > 14 ? s.subject.substring(0, 12) + '…' : s.subject,
      fullName: s.subject,
      avgScore: s.avgScore,
      passRate: s.passRate,
      benchmark: 70, // Standard 70% target
    }));
  }, [subjectMetricsData]);

  // Helper function to format seconds into readable time
  const formatSeconds = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}m ${secs}s`;
  };

  // Seed rich simulated test data for analytics visualization demo
  const handleSeedSimulatedResults = async () => {
    setIsSeedingDemo(true);
    try {
      const subjectsPool = HIDE_JAMB_CONTENT
        ? ['EXCEL', 'MICROSOFT WORD', 'POWERPOINT', 'ACCESS']
        : [
            'English Language, Mathematics, Physics, Chemistry',
            'English Language, Biology, Chemistry, Physics',
            'English Language, Economics, Government, Mathematics',
            'English Language, Commerce, Accounting, Economics',
            'EXCEL',
            'MICROSOFT WORD',
            'POWERPOINT',
            'ACCESS',
          ];

      const firstNames = ['Aisha', 'Chinedu', 'Oluwaseun', 'Ibrahim', 'Fatima', 'Emeka', 'Blessing', 'Zainab', 'Abubakar', 'Ngozi', 'Yusuf', 'Kehinde', 'Amara', 'Bello', 'Tariq', 'Grace', 'Musa', 'David', 'Halima', 'Tunde'];
      const lastNames = ['Bello', 'Okonkwo', 'Adeyemi', 'Suleiman', 'Mohammed', 'Eze', 'Danladi', 'Balogun', 'Garba', 'Okafor', 'Ibrahim', 'Lawal', 'Kalu', 'Yakubu', 'Mustapha', 'Nwosu'];

      const sampleBatch = Array.from({ length: 32 }).map((_, i) => {
        const fName = firstNames[i % firstNames.length];
        const lName = lastNames[(i * 3) % lastNames.length];
        const regNo = HIDE_JAMB_CONTENT
          ? `DITM-2026-${(1001 + i).toString().padStart(4, '0')}`
          : `JAMB-2026-${(1001 + i).toString().padStart(4, '0')}`;
        const sub = subjectsPool[i % subjectsPool.length];
        
        // Realistic distribution with mean ~65, std dev ~15
        const randSeed = Math.sin(i * 999) * 10000;
        const normRand = ((randSeed - Math.floor(randSeed)) + (Math.sin(i * 123) - Math.floor(Math.sin(i * 123)))) / 2;
        let percentage = Math.min(98, Math.max(18, Math.round(40 + normRand * 55)));
        
        // Duration: between 25 mins (1500s) and 115 mins (6900s)
        const durationSec = Math.round(1800 + ((100 - percentage) * 45) + (Math.random() * 1200));
        const totalPoints = HIDE_JAMB_CONTENT ? 100 : 180;
        const score = Math.round((percentage / 100) * totalPoints);
        const correctCount = HIDE_JAMB_CONTENT ? Math.round((percentage / 100) * 100) : score;
        const incorrectCount = HIDE_JAMB_CONTENT
          ? Math.round((100 - correctCount) * 0.85)
          : Math.round((totalPoints - score) * 0.85);
        const unansweredCount = (HIDE_JAMB_CONTENT ? 100 : totalPoints) - correctCount - incorrectCount;

        return {
          candidate_id: regNo,
          candidate_name: `${fName} ${lName}`,
          exam_title: HIDE_JAMB_CONTENT ? 'DITM CBT Assessment' : 'JAMB UTME CBT Assessment',
          subject: sub,
          score,
          total_points: totalPoints,
          percentage,
          time_spent_seconds: durationSec,
          correct_count: correctCount,
          incorrect_count: incorrectCount,
          unanswered_count: Math.max(0, unansweredCount),
          created_at: new Date(Date.now() - (i * 3600000 * 4)).toISOString(),
          security_logs: i % 7 === 0 ? [{ type: 'tab_switch', timestamp: new Date().toISOString() }] : [],
          user_id: 'simulated_batch',
        };
      });

      for (const item of sampleBatch) {
        await addDoc(collection(db, 'exam_results'), item);
      }

      if (onRefresh) onRefresh();
    } catch (err: any) {
      console.error('Failed to seed simulated results:', err);
    } finally {
      setIsSeedingDemo(false);
    }
  };

  return (
    <div id="admin-analytics-container" className="space-y-8 pb-12 transition-colors">
      {/* Header & Controls Bar */}
      <div className={`flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 p-6 rounded-2xl border transition-colors ${
        isDarkMode
          ? 'bg-slate-900 border-slate-800 text-slate-100 shadow-slate-950/40 shadow-sm'
          : 'bg-white border-slate-200 text-slate-800 shadow-sm'
      }`}>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`p-1.5 rounded-lg ${isDarkMode ? 'bg-blue-950/80 text-blue-400 border border-blue-900' : 'bg-blue-50 text-blue-700'}`}>
              <BarChart2 className="w-5 h-5" />
            </span>
            <h2 className={`text-xl font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
              Examination Performance & Score Analytics
            </h2>
          </div>
          <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            Real-time visual distribution of student scores, duration benchmarks, and subject metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          {/* Subject Filter Dropdown */}
          <div className={`flex items-center border rounded-xl px-3 py-1.5 text-xs transition-colors ${
            isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}>
            <Filter className={`w-3.5 h-3.5 mr-1.5 shrink-0 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`} />
            <select
              value={selectedSubjectFilter}
              onChange={(e) => setSelectedSubjectFilter(e.target.value)}
              className={`bg-transparent border-none text-xs font-semibold focus:outline-none cursor-pointer pr-2 ${
                isDarkMode ? 'text-slate-200 [&>option]:bg-slate-800 [&>option]:text-slate-200' : 'text-slate-800 [&>option]:bg-white [&>option]:text-slate-800'
              }`}
              aria-label="Filter by subject"
            >
              <option value="all">All Subjects ({availableSubjects.length})</option>
              {availableSubjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          {/* Time Range Filter */}
          <div className={`flex items-center border rounded-xl px-3 py-1.5 text-xs transition-colors ${
            isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}>
            <Clock className="w-3.5 h-3.5 mr-1.5 text-slate-400 shrink-0" />
            <select
              value={timeRangeFilter}
              onChange={(e) => setTimeRangeFilter(e.target.value as any)}
              className={`bg-transparent border-none text-xs font-semibold focus:outline-none cursor-pointer pr-2 ${
                isDarkMode ? 'text-slate-200 [&>option]:bg-slate-800 [&>option]:text-slate-200' : 'text-slate-800 [&>option]:bg-white [&>option]:text-slate-800'
              }`}
              aria-label="Filter by timeframe"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">Past 7 Days</option>
              <option value="month">Past 30 Days</option>
            </select>
          </div>

          {/* Score Tier Filter */}
          <div className={`flex items-center border rounded-xl px-3 py-1.5 text-xs transition-colors ${
            isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}>
            <Award className="w-3.5 h-3.5 mr-1.5 text-slate-400 shrink-0" />
            <select
              value={scoreTierFilter}
              onChange={(e) => setScoreTierFilter(e.target.value as any)}
              className={`bg-transparent border-none text-xs font-semibold focus:outline-none cursor-pointer pr-2 ${
                isDarkMode ? 'text-slate-200 [&>option]:bg-slate-800 [&>option]:text-slate-200' : 'text-slate-800 [&>option]:bg-white [&>option]:text-slate-800'
              }`}
              aria-label="Filter by pass status"
            >
              <option value="all">All Scores</option>
              <option value="pass">Pass Only (≥50%)</option>
              <option value="fail">Below Pass (&lt;50%)</option>
            </select>
          </div>

          {/* Refresh & Demo Data Generator */}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className={`p-2 rounded-xl border transition-colors shadow-sm cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-300'
                  : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-600'
              }`}
              title="Refresh Analytics"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-400' : ''}`} />
            </button>
          )}

          {results.length < 5 && (
            <button
              type="button"
              onClick={handleSeedSimulatedResults}
              disabled={isSeedingDemo}
              className={`px-3.5 py-1.5 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer ${
                isDarkMode
                  ? 'bg-blue-950/80 text-blue-300 hover:bg-blue-900 border border-blue-800'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>{isSeedingDemo ? 'Generating...' : 'Seed Analytics Demo'}</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Candidates Examined */}
        <div className={`p-5 rounded-2xl border shadow-sm relative overflow-hidden transition-colors ${
          isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200'
        }`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Candidates Analyzed
              </p>
              <h3 className={`text-2xl md:text-3xl font-bold mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                {kpis.totalCandidates}
              </h3>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isDarkMode ? 'bg-blue-950/70 text-blue-400 border border-blue-900' : 'bg-blue-50 text-blue-600'
            }`}>
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className={`mt-3 pt-3 border-t flex items-center justify-between text-xs ${
            isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-600'
          }`}>
            <span>Pass Rate:</span>
            <span className={`font-bold ${kpis.passRate >= 60 ? 'text-emerald-500' : kpis.passRate >= 45 ? 'text-amber-500' : 'text-red-500'}`}>
              {kpis.passRate}%
            </span>
          </div>
        </div>

        {/* Average Score */}
        <div className={`p-5 rounded-2xl border shadow-sm relative overflow-hidden transition-colors ${
          isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200'
        }`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Mean Score / Benchmark
              </p>
              <h3 className={`text-2xl md:text-3xl font-bold mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                {kpis.averagePercentage}%
              </h3>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isDarkMode ? 'bg-emerald-950/70 text-emerald-400 border border-emerald-900' : 'bg-emerald-50 text-emerald-600'
            }`}>
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className={`mt-3 pt-3 border-t flex items-center justify-between text-xs ${
            isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-600'
          }`}>
            <span>Median Score:</span>
            <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{kpis.medianPercentage}%</span>
          </div>
        </div>

        {/* Average Time Spent */}
        <div className={`p-5 rounded-2xl border shadow-sm relative overflow-hidden transition-colors ${
          isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200'
        }`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Avg Time Spent
              </p>
              <h3 className={`text-2xl md:text-3xl font-bold mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                {formatSeconds(kpis.averageTimeSeconds)}
              </h3>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isDarkMode ? 'bg-indigo-950/70 text-indigo-400 border border-indigo-900' : 'bg-indigo-50 text-indigo-600'
            }`}>
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className={`mt-3 pt-3 border-t flex items-center justify-between text-xs ${
            isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-600'
          }`}>
            <span>Avg Per Min Pace:</span>
            <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
              {kpis.averageTimeSeconds > 0 ? (kpis.averageTimeSeconds / 60).toFixed(1) : 0} mins
            </span>
          </div>
        </div>

        {/* Score Range: High & Low */}
        <div className={`p-5 rounded-2xl border shadow-sm relative overflow-hidden transition-colors ${
          isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200'
        }`}>
          <div className="flex justify-between items-start">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Score Spread
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl md:text-2xl font-bold text-emerald-500">{kpis.highestScore}%</span>
                <span className={`text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>max /</span>
                <span className={`text-lg font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>{kpis.lowestScore}%</span>
                <span className={`text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>min</span>
              </div>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isDarkMode ? 'bg-amber-950/70 text-amber-400 border border-amber-900' : 'bg-amber-50 text-amber-600'
            }`}>
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className={`mt-3 pt-3 border-t flex items-center justify-between text-xs ${
            isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-600'
          }`}>
            <span>Questions Logged:</span>
            <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{kpis.totalQuestionsAnswered}</span>
          </div>
        </div>
      </div>

      {/* Chart Navigation Tabs */}
      <div className={`flex border-b gap-2 sm:gap-6 ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
        <button
          type="button"
          onClick={() => setActiveChartTab('distribution')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeChartTab === 'distribution'
              ? 'border-blue-500 text-blue-400'
              : isDarkMode
                ? 'border-transparent text-slate-400 hover:text-slate-200'
                : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>1. Score Distribution</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveChartTab('time')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeChartTab === 'time'
              ? 'border-blue-500 text-blue-400'
              : isDarkMode
                ? 'border-transparent text-slate-400 hover:text-slate-200'
                : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>2. Time Spent Analysis</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveChartTab('subjects')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeChartTab === 'subjects'
              ? 'border-blue-500 text-blue-400'
              : isDarkMode
                ? 'border-transparent text-slate-400 hover:text-slate-200'
                : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>3. Subject Performance</span>
        </button>
      </div>

      {/* SECTION 1: SCORE DISTRIBUTION VIEW */}
      {activeChartTab === 'distribution' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Primary Score Distribution Bar Chart */}
            <div className={`lg:col-span-2 p-6 rounded-2xl border shadow-sm transition-colors ${
              isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200'
            }`}>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className={`text-base font-bold flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                    <BarChart2 className="w-4 h-4 text-blue-500" />
                    Student Score Distribution (Histogram)
                  </h3>
                  <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Frequency count and percentage of candidates across defined performance tiers.
                  </p>
                </div>
                <div className="text-right">
                  <span className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                    isDarkMode ? 'bg-blue-950 text-blue-300 border-blue-800' : 'bg-blue-50 text-blue-700 border-blue-200'
                  }`}>
                    N = {filteredResults.length} Submissions
                  </span>
                </div>
              </div>

              <div className="h-72 w-full">
                {scoreDistributionData.every((b) => b.count === 0) ? (
                  <div className={`h-full flex flex-col items-center justify-center text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                    <BarChart2 className={`w-8 h-8 mb-2 ${isDarkMode ? 'text-slate-600' : 'text-slate-300'}`} />
                    No score data matches current filter criteria.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={scoreDistributionData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#334155' : '#f1f5f9'} />
                      <XAxis
                        dataKey="range"
                        tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 12 }}
                        axisLine={{ stroke: isDarkMode ? '#475569' : '#cbd5e1' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 12 }}
                        axisLine={{ stroke: isDarkMode ? '#475569' : '#cbd5e1' }}
                        tickLine={false}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1 border border-slate-700">
                                <p className="font-bold text-sm text-yellow-300">{data.label}</p>
                                <p className="text-slate-300">
                                  Grade Equivalent: <span className="font-bold text-white">{data.grade}</span>
                                </p>
                                <p className="text-slate-300">
                                  Candidates:{' '}
                                  <span className="font-bold text-white">
                                    {data.count} ({data.percentageOfTotal}%)
                                  </span>
                                </p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={55}>
                        {scoreDistributionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                      <ReferenceLine
                        y={Math.max(...scoreDistributionData.map((d) => d.count)) / 2}
                        stroke={isDarkMode ? '#475569' : '#94a3b8'}
                        strokeDasharray="3 3"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Bracket Summary Cards */}
              <div className={`grid grid-cols-5 gap-2 mt-4 pt-4 border-t text-center ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                {scoreDistributionData.map((b) => (
                  <div key={b.range} className={`p-2 rounded-xl border transition-colors ${
                    isDarkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-100'
                  }`}>
                    <span className={`block text-[11px] font-bold truncate ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>{b.range}</span>
                    <span className={`block text-sm md:text-base font-bold mt-0.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{b.count}</span>
                    <span className={`block text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>{b.percentageOfTotal}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Performance Tier Donut Chart */}
            <div className={`p-6 rounded-2xl border shadow-sm flex flex-col justify-between transition-colors ${
              isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200'
            }`}>
              <div>
                <h3 className={`text-base font-bold flex items-center gap-2 mb-1 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                  <PieIcon className="w-4 h-4 text-emerald-500" />
                  Score Tiers Composition
                </h3>
                <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Breakdown of candidate mastery levels across grading brackets.
                </p>
              </div>

              <div className="h-56 w-full my-2">
                {scoreTierPieData.length === 0 ? (
                  <div className={`h-full flex items-center justify-center text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                    No score records available
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={scoreTierPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={78}
                        paddingAngle={3}
                        dataKey="count"
                      >
                        {scoreTierPieData.map((entry, index) => (
                          <Cell key={`pie-cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const d = payload[0].payload;
                            const total = filteredResults.length || 1;
                            return (
                              <div className="bg-slate-900 text-white p-2.5 rounded-lg text-xs shadow-lg border border-slate-700">
                                <p className="font-bold">{d.name}</p>
                                <p className="text-slate-300">
                                  {d.count} candidates ({((d.count / total) * 100).toFixed(1)}%)
                                </p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Legend List */}
              <div className={`space-y-1.5 pt-3 border-t text-xs ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                {scoreTierPieData.map((tier) => {
                  const total = filteredResults.length || 1;
                  return (
                    <div key={tier.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2 truncate">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: tier.color }} />
                        <span className={`truncate ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>{tier.name}</span>
                      </div>
                      <span className={`font-bold shrink-0 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                        {tier.count} ({((tier.count / total) * 100).toFixed(0)}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: TIME SPENT ANALYSIS VIEW */}
      {activeChartTab === 'time' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Average Score vs Time Bracket Bar Chart */}
            <div className={`lg:col-span-2 p-6 rounded-2xl border shadow-sm transition-colors ${
              isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200'
            }`}>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className={`text-base font-bold flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                    <Clock className="w-4 h-4 text-indigo-400" />
                    Average Score by Exam Duration Bracket
                  </h3>
                  <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Evaluates how candidate exam pacing influences overall average performance.
                  </p>
                </div>
                <div className="text-right text-xs">
                  <span className={`font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Avg Overall Time: </span>
                  <span className={`font-bold ${isDarkMode ? 'text-indigo-400' : 'text-indigo-700'}`}>{formatSeconds(kpis.averageTimeSeconds)}</span>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={timeBracketData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#334155' : '#f1f5f9'} />
                    <XAxis dataKey="bracket" tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 12 }} axisLine={{ stroke: isDarkMode ? '#475569' : '#cbd5e1' }} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 12 }} axisLine={{ stroke: isDarkMode ? '#475569' : '#cbd5e1' }} tickLine={false} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1 border border-slate-700">
                              <p className="font-bold text-sm text-yellow-300">Time: {data.bracket}</p>
                              <p className="text-slate-300">
                                Candidates: <span className="font-bold text-white">{data.candidates}</span>
                              </p>
                              <p className="text-slate-300">
                                Avg Score: <span className="font-bold text-emerald-400">{data.avgScore}%</span>
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <ReferenceLine y={50} stroke="#ef4444" strokeDasharray="3 3" label={{ value: '50% Pass Mark', fill: '#ef4444', fontSize: 10, position: 'insideTopRight' }} />
                    <Bar dataKey="avgScore" name="Avg Score (%)" fill="#6366f1" radius={[8, 8, 0, 0]} maxBarSize={55}>
                      {timeBracketData.map((_, idx) => (
                        <Cell key={`time-cell-${idx}`} fill={idx % 2 === 0 ? '#6366f1' : '#4f46e5'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Time Bracket Metrics */}
              <div className={`grid grid-cols-5 gap-2 mt-4 pt-4 border-t text-center ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                {timeBracketData.map((b) => (
                  <div key={b.bracket} className={`p-2 rounded-xl border transition-colors ${
                    isDarkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-100'
                  }`}>
                    <span className={`block text-[11px] font-bold truncate ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>{b.bracket}</span>
                    <span className={`block text-sm md:text-base font-bold mt-0.5 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-700'}`}>
                      {b.candidates > 0 ? `${b.avgScore}%` : '—'}
                    </span>
                    <span className={`block text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>{b.candidates} students</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Time Insights & Benchmarks Card */}
            <div className={`p-6 rounded-2xl border shadow-sm space-y-4 transition-colors ${
              isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200'
            }`}>
              <div>
                <h3 className={`text-base font-bold flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                  <Activity className="w-4 h-4 text-blue-500" />
                  Pacing & Time Insights
                </h3>
                <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Detailed timing efficiency metrics and completion velocity.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <div className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
                  isDarkMode ? 'bg-blue-950/40 border-blue-900' : 'bg-blue-50/60 border-blue-100'
                }`}>
                  <div>
                    <span className={`text-xs block ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Average Duration</span>
                    <span className={`text-sm font-bold ${isDarkMode ? 'text-blue-300' : 'text-blue-900'}`}>{formatSeconds(kpis.averageTimeSeconds)}</span>
                  </div>
                  <Clock className="w-5 h-5 text-blue-500" />
                </div>

                <div className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
                  isDarkMode ? 'bg-emerald-950/40 border-emerald-900' : 'bg-emerald-50/60 border-emerald-100'
                }`}>
                  <div>
                    <span className={`text-xs block ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Optimal Pacing Bracket</span>
                    <span className={`text-sm font-bold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-900'}`}>
                      {timeBracketData.reduce((prev, curr) => (curr.avgScore > prev.avgScore && curr.candidates > 0 ? curr : prev), timeBracketData[0])?.bracket || '40-60m'}
                    </span>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                </div>

                <div className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
                  isDarkMode ? 'bg-indigo-950/40 border-indigo-900' : 'bg-indigo-50/60 border-indigo-100'
                }`}>
                  <div>
                    <span className={`text-xs block ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Time Per Question</span>
                    <span className={`text-sm font-bold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-900'}`}>
                      {kpis.totalQuestionsAnswered > 0 && kpis.totalCandidates > 0
                        ? `${Math.round(kpis.averageTimeSeconds / (kpis.totalQuestionsAnswered / kpis.totalCandidates))}s / item`
                        : 'approx. 40s / item'}
                    </span>
                  </div>
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                </div>
              </div>

              <p className={`text-[11px] leading-relaxed p-3 rounded-xl border ${
                isDarkMode ? 'text-slate-400 bg-slate-800/80 border-slate-700' : 'text-slate-500 bg-slate-50 border-slate-100'
              }`}>
                💡 <strong>Observation:</strong> Candidates spending between 40 to 60 minutes typically demonstrate highest accuracy without running into last-minute auto-submission pressure.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: SUBJECT-SPECIFIC PERFORMANCE METRICS VIEW */}
      {activeChartTab === 'subjects' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Subject Average Score & Pass Rate Bar Chart */}
            <div className={`lg:col-span-2 p-6 rounded-2xl border shadow-sm transition-colors ${
              isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200'
            }`}>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className={`text-base font-bold flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                    <BookOpen className="w-4 h-4 text-blue-500" />
                    Subject-Specific Performance Comparison
                  </h3>
                  <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Average percentage score and pass rates across individual subjects.
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-blue-500">
                    <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 inline-block" /> Avg Score (%)
                  </span>
                  <span className="flex items-center gap-1.5 text-emerald-500">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Pass Rate (%)
                  </span>
                </div>
              </div>

              <div className="h-72 w-full">
                {subjectMetricsData.length === 0 ? (
                  <div className={`h-full flex items-center justify-center text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                    No subject data recorded yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={subjectMetricsData.slice(0, 8)}
                      margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#334155' : '#f1f5f9'} />
                      <XAxis
                        dataKey="subject"
                        tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 11 }}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                        axisLine={{ stroke: isDarkMode ? '#475569' : '#cbd5e1' }}
                        tickLine={false}
                      />
                      <YAxis domain={[0, 100]} tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 12 }} axisLine={{ stroke: isDarkMode ? '#475569' : '#cbd5e1' }} tickLine={false} />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const d = payload[0].payload;
                            return (
                              <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1 border border-slate-700">
                                <p className="font-bold text-sm text-yellow-300">{d.subject}</p>
                                <p className="text-slate-300">
                                  Average Score: <span className="font-bold text-blue-400">{d.avgScore}%</span>
                                </p>
                                <p className="text-slate-300">
                                  Pass Rate: <span className="font-bold text-emerald-400">{d.passRate}%</span>
                                </p>
                                <p className="text-slate-300">
                                  Candidates Tested: <span className="font-bold text-white">{d.candidates}</span>
                                </p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <ReferenceLine y={50} stroke={isDarkMode ? '#475569' : '#cbd5e1'} strokeDasharray="3 3" />
                      <Bar dataKey="avgScore" name="Avg Score" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={32} />
                      <Bar dataKey="passRate" name="Pass Rate" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Radar Chart: Subject Mastery Profile */}
            <div className={`p-6 rounded-2xl border shadow-sm flex flex-col justify-between transition-colors ${
              isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200'
            }`}>
              <div>
                <h3 className={`text-base font-bold flex items-center gap-2 mb-1 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  Subject Mastery Radar
                </h3>
                <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Multi-axial overview of mean score vs. 70% proficiency target.
                </p>
              </div>

              <div className="h-60 w-full my-1">
                {subjectRadarData.length < 3 ? (
                  <div className={`h-full flex items-center justify-center text-xs text-center px-4 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                    Requires 3+ subjects in database to render radar profile.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={subjectRadarData}>
                      <PolarGrid stroke={isDarkMode ? '#334155' : '#e2e8f0'} />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: isDarkMode ? '#cbd5e1' : '#475569', fontSize: 10, fontWeight: 600 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: isDarkMode ? '#64748b' : '#94a3b8', fontSize: 9 }} />
                      <Radar name="Average Score" dataKey="avgScore" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.4} />
                      <Radar name="Target (70%)" dataKey="benchmark" stroke={isDarkMode ? '#64748b' : '#94a3b8'} fill={isDarkMode ? '#64748b' : '#94a3b8'} fillOpacity={0.1} strokeDasharray="3 3" />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className={`flex justify-center gap-4 text-xs pt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                <span className="flex items-center gap-1.5 text-blue-400 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" /> Actual Average
                </span>
                <span className={`flex items-center gap-1.5 font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  <span className={`w-2.5 h-2.5 rounded-full inline-block ${isDarkMode ? 'bg-slate-600' : 'bg-slate-300'}`} /> 70% Target
                </span>
              </div>
            </div>
          </div>

          {/* Subject Metrics Table */}
          <div className={`rounded-2xl border shadow-sm overflow-hidden transition-colors ${
            isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <div className={`p-5 border-b flex justify-between items-center ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
              <div>
                <h4 className={`font-bold text-sm ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>Subject Performance Breakdown Table</h4>
                <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Summary of all candidate scores and time metrics by subject.</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs md:text-sm">
                <thead>
                  <tr className={`border-b font-bold ${
                    isDarkMode ? 'bg-slate-800/80 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}>
                    <th className="py-3 px-4">Subject Name</th>
                    <th className="py-3 px-4">Attempts</th>
                    <th className="py-3 px-4">Average Score</th>
                    <th className="py-3 px-4">Pass Rate</th>
                    <th className="py-3 px-4">Avg Duration</th>
                    <th className="py-3 px-4">High / Low Score</th>
                  </tr>
                </thead>
                <tbody>
                  {subjectMetricsData.map((sub) => (
                    <tr key={sub.subject} className={`border-b transition-colors ${
                      isDarkMode ? 'border-slate-800/80 hover:bg-slate-800/50' : 'border-slate-100 hover:bg-slate-50/80'
                    }`}>
                      <td className={`py-3 px-4 font-bold flex items-center gap-2 ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                        <BookOpen className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span>{sub.subject}</span>
                      </td>
                      <td className={`py-3 px-4 font-medium ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>{sub.candidates}</td>
                      <td className="py-3 px-4">
                        <span className={`font-bold ${sub.avgScore >= 60 ? 'text-emerald-500' : sub.avgScore >= 45 ? 'text-amber-500' : 'text-red-500'}`}>
                          {sub.avgScore}%
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-md font-bold text-xs ${
                          sub.passRate >= 60
                            ? isDarkMode ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : isDarkMode ? 'bg-amber-950/80 text-amber-300 border border-amber-800' : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {sub.passRate}%
                        </span>
                      </td>
                      <td className={`py-3 px-4 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>{sub.avgTimeMinutes} mins</td>
                      <td className="py-3 px-4 font-mono text-xs">
                        <span className="text-emerald-500 font-bold">{sub.highest}%</span> / <span className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>{sub.lowest}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
