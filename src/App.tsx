/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Dashboard } from "./components/Dashboard";
import { SecurityAlerts } from "./components/SecurityAlerts";
import { SubmissionModal } from "./components/SubmissionModal";
import { Results } from "./components/Results";
import { Header } from "./components/Header";
import { Navigator } from "./components/Navigator";
import { QuestionArea } from "./components/QuestionArea";
import { FooterControls } from "./components/FooterControls";
import { Login } from "./components/Login";
import { AdminDashboard } from "./components/AdminDashboard";
import { ExamSummary } from "./components/ExamSummary";
import { EarlyWarningModal } from "./components/EarlyWarningModal";

import { useTimer } from "./hooks/useTimer";
import { useSecurity } from "./hooks/useSecurity";
import { mockQuestions, CANDIDATE_INFO, EXAM_DURATION_SECONDS } from "./data";
import {
  AnswerStatus,
  CandidateResult,
  CandidateInfo,
  Question,
  QuestionType,
} from "./types";

import { db, auth } from "./lib/firebase";
import {
  collection,
  query,
  where,
  getDocs,
  limit,
  orderBy,
  addDoc,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
} from "firebase/firestore";

enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

type AppState = "login" | "dashboard" | "exam" | "results" | "admin" | "submitted";

export default function App() {
  const [appState, setAppState] = useState<AppState>("login");
  const [candidateInfo, setCandidateInfo] =
    useState<CandidateInfo>(CANDIDATE_INFO);
  const [examDuration, setExamDuration] = useState(EXAM_DURATION_SECONDS);
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [allFetchedQuestions, setAllFetchedQuestions] = useState<Question[]>([]);
  const [availableSubjects, setAvailableSubjects] = useState<string[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<CandidateResult | null>(null);
  const [showSaveToast, setShowSaveToast] = useState(false);

  // Exam State
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const previousAnswersRef = useRef(answers);
  const [examStatus, setExamStatus] = useState<Record<string, AnswerStatus>>(
    {},
  );
  const [showSummary, setShowSummary] = useState(false);
  const [theme, setTheme] = useState<string>("red");
  const [showEarlyWarningModal, setShowEarlyWarningModal] = useState(false);
  const [hasDismissedEarlyWarning, setHasDismissedEarlyWarning] = useState(false);

  const { securityStats, warnings, requestFullscreen, dismissWarning } =
    useSecurity();

  const handleTimerExpire = useCallback(() => {
    handleFinalSubmit();
  }, [answers, examStatus]); // Requires deps if referenced inside, let's keep it simple

  const {
    formattedTime,
    start: startTimer,
    stop: stopTimer,
    reset: resetTimer,
    secondsRemaining,
    isWarning,
    isCritical,
  } = useTimer(examDuration, handleTimerExpire);

  // Early 5-minute warning trigger before timer expires
  useEffect(() => {
    if (
      appState === "exam" &&
      secondsRemaining > 0 &&
      secondsRemaining <= 300 &&
      !hasDismissedEarlyWarning
    ) {
      setShowEarlyWarningModal(true);
    }
  }, [secondsRemaining, appState, hasDismissedEarlyWarning]);

  useEffect(() => {
    // Fetch global theme
    const fetchTheme = async () => {
      try {
        const themeDoc = await getDoc(doc(db, "settings", "global_theme"));
        if (themeDoc.exists()) {
          setTheme(themeDoc.data().theme || "red");
        }
      } catch (e) {
        console.log("Could not load global theme, falling back to default.", e);
      }
    };
    fetchTheme();
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Update logic to handle late-bound callback closure issue
  useEffect(() => {
    if (secondsRemaining <= 0 && appState === "exam") {
      handleFinalSubmit();
    }
  }, [secondsRemaining, appState]);

  // Local persistence sync
  useEffect(() => {
    if (appState === "exam" && candidateInfo.id) {
      const cacheKey = `exam_cache_${candidateInfo.id}`;
      const stateToSave = {
        answers,
        examStatus,
        currentQuestionIndex,
        secondsRemaining,
      };

      localStorage.setItem(
        cacheKey,
        JSON.stringify(stateToSave),
      );

      if (previousAnswersRef.current !== answers) {
          setShowSaveToast(true);
          const timer = setTimeout(() => setShowSaveToast(false), 2000);
          previousAnswersRef.current = answers;
          
          // Also persist to Firestore so they can resume on another device
          setDoc(doc(db, "exam_sessions", candidateInfo.id), stateToSave, { merge: true })
            .catch(e => console.error("Failed to save session to firestore", e));

          return () => clearTimeout(timer);
      }
    }
  }, [
    answers,
    examStatus,
    currentQuestionIndex,
    secondsRemaining,
    appState,
    candidateInfo.id,
  ]);

  const handleStudentLogin = async (regNo: string) => {
    try {
      const cleanRegNo = regNo.trim();
      if (!cleanRegNo) {
        throw new Error("Please enter a valid Registration Number.");
      }

      // Check if candidate has already completed the exam
      const existingResultQuery = query(
        collection(db, "exam_results"),
        where("candidate_id", "==", cleanRegNo),
        limit(1)
      );
      const existingResultSnapshot = await getDocs(existingResultQuery);
      
      if (!existingResultSnapshot.empty) {
        throw new Error("You have already completed and submitted this examination. Retakes are not permitted.");
      }

      // Query candidate registration record
      const qC = query(
        collection(db, "candidates"),
        where("candidate_id", "==", cleanRegNo),
        limit(1),
      );
      const examQ = query(
        collection(db, "exams"),
        orderBy("created_at", "desc"),
        limit(1),
      );
      const [querySnapshot, questionsSnapshot, examSnapshot, subjectsSnapshot] =
        await Promise.all([
          getDocs(qC),
          getDocs(collection(db, "questions")),
          getDocs(examQ),
          getDocs(collection(db, "subjects")),
        ]);

      let candidateData: any = null;

      if (!querySnapshot.empty) {
        candidateData = querySnapshot.docs[0].data();
      } else {
        // Fallback check case-insensitively across candidates
        const allCandidatesSnapshot = await getDocs(collection(db, "candidates"));
        const matchedDoc = allCandidatesSnapshot.docs.find((d) => {
          const cid = d.data().candidate_id;
          return cid && String(cid).trim().toLowerCase() === cleanRegNo.toLowerCase();
        });
        if (matchedDoc) {
          candidateData = matchedDoc.data();
        }
      }

      // STRICT CHECK: Candidate MUST be pre-registered in the candidates collection
      if (!candidateData) {
        throw new Error(
          `Registration Number "${cleanRegNo}" is not registered. Candidates must be pre-registered by the administrator to access the examination.`
        );
      }

      setCandidateInfo({
        name: `${candidateData.first_name || ''} ${candidateData.last_name || ''}`.trim() || `Candidate ${cleanRegNo}`,
        id: candidateData.candidate_id || cleanRegNo,
        examTitle: CANDIDATE_INFO.examTitle,
        subject: "JAMB",
      });

      const allQuestions: Question[] = [];
      questionsSnapshot.forEach((doc) => {
        const d = doc.data();
        const rawType = (d.question_type || d.type || (d.options?.length ? 'mcq' : 'essay')).toLowerCase();
        let qType: QuestionType = 'mcq';
        if (rawType.includes('tf') || rawType.includes('true')) qType = 'tf';
        else if (rawType.includes('mrx') || rawType.includes('multi')) qType = 'mrx';
        else if (rawType.includes('fill')) qType = 'fill';
        else if (rawType.includes('essay')) qType = 'essay';
        else qType = 'mcq';

        allQuestions.push({
          id: doc.id,
          type: qType,
          text: d.question_text || d.text || '',
          options: d.options || [],
          correctAnswer: d.correct_answer || d.correctAnswer,
          points: Number(d.points) || 1,
          subject: d.subject || "General",
          section: d.section || undefined,
          topic: d.topic || undefined,
          difficulty: d.difficulty || "Beginner",
        });
      });
      setAllFetchedQuestions(allQuestions);

      const availableSubs: string[] = [];
      subjectsSnapshot.forEach((doc) => {
        if (doc.data().name) {
          availableSubs.push(doc.data().name);
        }
      });
      setAvailableSubjects(availableSubs);

      if (!examSnapshot.empty) {
        const examData = examSnapshot.docs[0].data();
        if (examData.duration_minutes) {
          setExamDuration(examData.duration_minutes * 60);
          setCandidateInfo((prev) => ({ ...prev, examTitle: examData.title }));
        }
      }

      setAppState("dashboard");
    } catch (e: any) {
      console.error("Login Error:", e);
      throw e; // Rethrow so Login form can display error message and block entry
    }
  };

  const handleAdminLogin = () => {
    setAppState("admin");
  };

  const handleStart = async (
    selectedSubjects: string[], 
    englishCount: number = 60, 
    otherSubjectCount: number = 40, 
    durationMinutes?: number
  ) => {
    await requestFullscreen();
    setCandidateInfo((prev) => ({ ...prev, subjects: selectedSubjects, subject: selectedSubjects.join(', ') }));

    const cacheKey = `exam_cache_${candidateInfo.id}`;
    const cached = localStorage.getItem(cacheKey);
    let startTime = durationMinutes ? durationMinutes * 60 : examDuration;
    let isResuming = false;
    let parsedSession: any = null;

    if (cached) {
      try {
        parsedSession = JSON.parse(cached);
        isResuming = true;
      } catch (e) {
        console.error("Failed to restore cached exam state", e);
      }
    } else {
      try {
        const sessionDoc = await getDoc(doc(db, "exam_sessions", candidateInfo.id));
        if (sessionDoc.exists()) {
          parsedSession = sessionDoc.data();
          isResuming = true;
        }
      } catch (e) {
        console.error("Failed to restore firestore exam state", e);
      }
    }

    if (isResuming && parsedSession) {
      if (parsedSession.answers) setAnswers(parsedSession.answers);
      if (parsedSession.examStatus) setExamStatus(parsedSession.examStatus);
      if (typeof parsedSession.currentQuestionIndex === "number") {
        setCurrentQuestionIndex(parsedSession.currentQuestionIndex);
      }
      if (typeof parsedSession.secondsRemaining === "number") {
        startTime = Math.max(parsedSession.secondsRemaining, 0);
      }

      // Reconstruct selectedQuestions from examStatus keys
      const savedQuestionIds = Object.keys(parsedSession.examStatus || {});
      let resumedQuestions = allFetchedQuestions.filter(q => savedQuestionIds.includes(q.id)).map(q => ({
        ...q,
        points: 100 / 60
      }));
      
      if (resumedQuestions.length === 0) {
        resumedQuestions = mockQuestions.slice(0, 60).map(q => ({
          ...q,
          points: 100 / 60
        }));
      } else {
        resumedQuestions = resumedQuestions.map(q => ({
          ...q,
          points: 100 / 60
        }));
      }
      setExamQuestions(resumedQuestions);

    } else {
      let candidatePool: Question[] = [];
      allFetchedQuestions.forEach((q) => {
        const sub = (q.subject || "General");
        if (selectedSubjects.length === 0 || selectedSubjects.includes(sub)) {
          candidatePool.push(q);
        }
      });

      if (candidatePool.length === 0) {
        candidatePool = allFetchedQuestions.length > 0 ? allFetchedQuestions : mockQuestions;
      }

      const shuffle = (arr: Question[]) => {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      };

      // Extract 60 questions randomly from uploaded questions and mark out of 100 total points
      let selectedQuestions = shuffle(candidatePool).slice(0, 60).map(q => ({
        ...q,
        points: 100 / 60
      }));

      if (selectedQuestions.length === 0) {
        selectedQuestions = mockQuestions.slice(0, 60).map(q => ({
          ...q,
          points: 100 / 60
        }));
      } else {
        selectedQuestions = selectedQuestions.map(q => ({
          ...q,
          points: 100 / 60
        }));
      }

      setExamQuestions(selectedQuestions);

      // 45 minutes duration for 60 questions
      const computedDuration = 45 * 60;
      setExamDuration(computedDuration);
      startTime = computedDuration;

      // Initialize Exam Array
      const initialStatus: Record<string, AnswerStatus> = {};
      selectedQuestions.forEach((q, i) => {
        initialStatus[q.id] = i === 0 ? "unanswered" : "not-visited";
      });
      setExamStatus(initialStatus);
    }

    setAppState("exam");
    setHasDismissedEarlyWarning(false);
    setShowEarlyWarningModal(false);
    resetTimer(startTime);
    startTimer();
  };

  const handleAnswerChange = (newAnswer: string | string[]) => {
    const q = examQuestions[currentQuestionIndex];
    if (!q) return;
    setAnswers((prev) => ({ ...prev, [q.id]: newAnswer }));

    const hasAnswer = Array.isArray(newAnswer)
      ? newAnswer.length > 0
      : !!newAnswer;
    if (examStatus[q.id] !== "marked-for-review") {
      setExamStatus((prev) => ({
        ...prev,
        [q.id]: hasAnswer ? "answered" : "unanswered",
      }));
    }
  };

  const handleClear = () => {
    const q = examQuestions[currentQuestionIndex];
    if (!q) return;
    const newAnswers = { ...answers };
    delete newAnswers[q.id];
    setAnswers(newAnswers);
    setExamStatus((prev) => ({ ...prev, [q.id]: "unanswered" }));
  };

  const handleMarkReview = () => {
    const q = examQuestions[currentQuestionIndex];
    if (!q) return;
    const current = examStatus[q.id];
    setExamStatus((prev) => ({
      ...prev,
      [q.id]:
        current === "marked-for-review"
          ? answers[q.id]
            ? "answered"
            : "unanswered"
          : "marked-for-review",
    }));
  };

  const navigateTo = (index: number) => {
    setCurrentQuestionIndex(index);
    const qId = examQuestions[index].id;
    if (examStatus[qId] === "not-visited") {
      setExamStatus((prev) => ({ ...prev, [qId]: "unanswered" }));
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < examQuestions.length - 1) {
      navigateTo(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      navigateTo(currentQuestionIndex - 1);
    }
  };

  const handleFinalSubmit = async () => {
    stopTimer();
    setShowSubmitModal(false);
    setIsSubmitting(true);

    // Clear local storage cache
    if (candidateInfo.id) {
      localStorage.removeItem(`exam_cache_${candidateInfo.id}`);
      deleteDoc(doc(db, "exam_sessions", candidateInfo.id)).catch(e => console.error("Failed to clear firestore session", e));
    }

    let score = 0;
    let totalPoints = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    const mcqBreakdown: Record<string, boolean> = {};

    examQuestions.forEach((q) => {
      totalPoints += q.points;
      const ans = answers[q.id];

      if (!ans || (Array.isArray(ans) && ans.length === 0)) {
        unansweredCount++;
        mcqBreakdown[q.id] = false;
        return;
      }

      let isCorrect = false;

      if (q.type === "mcq" || q.type === "tf" || q.type === "fill") {
        if (typeof ans === "string" && typeof q.correctAnswer === "string") {
          isCorrect =
            ans.toLowerCase().trim() === q.correctAnswer.toLowerCase().trim();
        }
      } else if (q.type === "mrx") {
        if (Array.isArray(ans) && Array.isArray(q.correctAnswer)) {
          if (ans.length === q.correctAnswer.length) {
            isCorrect = ans.every((a) =>
              (q.correctAnswer as string[]).includes(a),
            );
          }
        }
      } else if (q.type === "essay") {
        isCorrect = typeof ans === "string" && ans.length > 50;
      }

      if (isCorrect) {
        score += q.points;
        correctCount++;
      } else {
        incorrectCount++;
      }
      mcqBreakdown[q.id] = isCorrect;
    });

    const timeSpent = examDuration - secondsRemaining;

    const examResult: CandidateResult = {
      score,
      totalPoints,
      percentage: (score / totalPoints) * 100,
      timeSpent,
      correctCount,
      incorrectCount,
      unansweredCount,
      mcqBreakdown,
    };

    try {
      await addDoc(collection(db, "exam_results"), {
        candidate_id: candidateInfo.id,
        candidate_name: candidateInfo.name,
        exam_title: candidateInfo.examTitle,
        subject: candidateInfo.subject,
        score: examResult.score,
        total_points: examResult.totalPoints,
        percentage: examResult.percentage,
        time_spent_seconds: examResult.timeSpent,
        correct_count: examResult.correctCount,
        incorrect_count: examResult.incorrectCount,
        unanswered_count: examResult.unansweredCount,
        mcq_breakdown: examResult.mcqBreakdown,
        security_logs: securityStats.violations,
        created_at: new Date().toISOString(),
        user_id: auth.currentUser?.uid || "guest",
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, "exam_results");
    }

    setIsSubmitting(false);
    setResult(examResult);
    setAppState("submitted");
  };

  if (appState === "login") {
    return (
      <Login
        onStudentLogin={handleStudentLogin}
        onAdminLogin={handleAdminLogin}
      />
    );
  }

  if (appState === "admin") {
    return <AdminDashboard onLogout={() => setAppState("login")} />;
  }

  if (appState === "dashboard") {
    return (
      <Dashboard
        candidate={candidateInfo}
        onStart={handleStart}
        examDuration={examDuration}
        totalQuestions={examQuestions.length}
        availableSubjects={availableSubjects}
      />
    );
  }

  if (appState === "submitted") {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-200 space-y-6">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Examination Submitted Successfully</h2>
            <p className="text-slate-600 text-sm mt-2 leading-relaxed">
              Your examination responses have been automatically submitted and recorded. Per examination regulations, individual scores and results are confidential and can only be viewed by the administrator in the Admin Portal.
            </p>
          </div>
          <div className="pt-4 border-t border-slate-100">
            <button
              onClick={() => {
                setAppState("login");
                setResult(null);
                setAnswers({});
                setExamStatus({});
              }}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-6 rounded-xl transition-colors cursor-pointer shadow-sm"
            >
              Return to Login Portal
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (appState === "results" && result) {
    return (
      <Results
        result={result}
        candidate={candidateInfo}
        questions={examQuestions}
      />
    );
  }

  if (appState === "exam" && showSummary) {
    return (
      <>
        <ExamSummary
          questions={examQuestions}
          answers={answers}
          examStatus={examStatus}
          onNavigate={(index) => {
            setShowSummary(false);
            navigateTo(index);
          }}
          onReturn={() => setShowSummary(false)}
          onConfirm={() => {
            setShowSummary(false);
            setShowSubmitModal(true);
          }}
          formattedTime={formattedTime}
          candidate={candidateInfo}
        />
        <EarlyWarningModal
          isOpen={showEarlyWarningModal}
          formattedTime={formattedTime}
          secondsRemaining={secondsRemaining}
          totalQuestions={examQuestions.length}
          examStatus={examStatus}
          onClose={() => {
            setShowEarlyWarningModal(false);
            setHasDismissedEarlyWarning(true);
          }}
          onOpenReviewSummary={() => {
            setShowEarlyWarningModal(false);
            setHasDismissedEarlyWarning(true);
            setShowSummary(true);
          }}
          onSubmitNow={() => {
            setShowEarlyWarningModal(false);
            setHasDismissedEarlyWarning(true);
            setShowSubmitModal(true);
          }}
        />
      </>
    );
  }

  const currentQuestion = examQuestions[currentQuestionIndex];

  // Derive active subjects in this examination
  const examSubjects = React.useMemo(() => {
    if (candidateInfo.subjects && candidateInfo.subjects.length > 0) {
      return candidateInfo.subjects;
    }
    const set = new Set<string>();
    examQuestions.forEach(q => {
      if (q.subject) set.add(q.subject);
    });
    return Array.from(set);
  }, [candidateInfo.subjects, examQuestions]);

  // Compute stats per subject
  const subjectStats = React.useMemo(() => {
    const stats: Record<string, { answered: number; total: number }> = {};
    examSubjects.forEach(sub => {
      stats[sub] = { answered: 0, total: 0 };
    });

    examQuestions.forEach(q => {
      const sub = q.subject || 'General';
      if (!stats[sub]) {
        stats[sub] = { answered: 0, total: 0 };
      }
      stats[sub].total++;
      const ans = answers[q.id];
      if (ans && (Array.isArray(ans) ? ans.length > 0 : String(ans).trim().length > 0)) {
        stats[sub].answered++;
      }
    });

    return stats;
  }, [examSubjects, examQuestions, answers]);

  const currentSubject = currentQuestion?.subject || 'General';
  const currentSubjectQuestions = React.useMemo(() => {
    return examQuestions.filter(q => (q.subject || 'General') === currentSubject);
  }, [examQuestions, currentSubject]);

  const subjectQuestionIndex = React.useMemo(() => {
    if (!currentQuestion) return 0;
    const idx = currentSubjectQuestions.findIndex(q => q.id === currentQuestion.id);
    return idx >= 0 ? idx : 0;
  }, [currentSubjectQuestions, currentQuestion]);

  const handleSelectSubject = (targetSubject: string) => {
    const targetIdx = examQuestions.findIndex(
      q => (q.subject || 'General').toLowerCase() === targetSubject.toLowerCase()
    );
    if (targetIdx !== -1) {
      navigateTo(targetIdx);
    }
  };

  if (!currentQuestion) return null;

  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden font-sans">
      <Header
        candidate={candidateInfo}
        formattedTime={formattedTime}
        isWarning={isWarning}
        isCritical={isCritical}
        isFullscreen={securityStats.isFullscreen}
        onOpenReviewSummary={() => setShowSummary(true)}
        onOpenTimeWarning={() => setShowEarlyWarningModal(true)}
      />

      <div className="flex flex-1 overflow-hidden relative">
        {/* Main Question Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col items-center justify-start">
          <div className="w-full max-w-4xl mb-6">
            <div className="flex justify-between items-end mb-2">
              <span className="text-sm font-semibold text-slate-600 uppercase tracking-wider">
                Overall Exam Progress
              </span>
              <span className="text-sm font-medium text-slate-500">
                {
                  Object.keys(answers).filter((id) =>
                    Array.isArray(answers[id])
                      ? answers[id].length > 0
                      : !!answers[id],
                  ).length
                }{" "}
                of {examQuestions.length} Answered
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2.5">
              <div
                className="bg-blue-600 h-2.5 rounded-full transition-all duration-300 ease-in-out"
                style={{
                  width: `${(Object.keys(answers).filter((id) => (Array.isArray(answers[id]) ? answers[id].length > 0 : !!answers[id])).length / Math.max(examQuestions.length, 1)) * 100}%`,
                }}
              ></div>
            </div>
          </div>
          <QuestionArea
            question={currentQuestion}
            currentIndex={currentQuestionIndex}
            totalQuestions={examQuestions.length}
            answer={answers[currentQuestion.id] || ""}
            onAnswerChange={handleAnswerChange}
            selectedSubjects={examSubjects}
            activeSubject={currentSubject}
            onSelectSubject={handleSelectSubject}
            subjectQuestions={currentSubjectQuestions}
            subjectQuestionIndex={subjectQuestionIndex}
            subjectTotal={currentSubjectQuestions.length || 50}
            subjectStats={subjectStats}
          />
        </main>

        {/* Side Navigator */}
        <Navigator
          questions={examQuestions}
          currentQuestionIndex={currentQuestionIndex}
          examStatus={examStatus}
          onNavigate={navigateTo}
          isPanelOpen={isPanelOpen}
          togglePanel={() => setIsPanelOpen(!isPanelOpen)}
          onViewSummary={() => setShowSummary(true)}
          selectedSubjects={examSubjects}
          activeSubject={currentSubject}
          onSelectSubject={handleSelectSubject}
        />
      </div>

      {/* Toast Notification */}
      <div 
        className={`fixed bottom-24 left-1/2 transform -translate-x-1/2 bg-slate-800 text-white px-4 py-2 rounded-full shadow-lg text-sm transition-all duration-300 z-50 flex items-center gap-2 ${showSaveToast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}
      >
        <svg className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        Draft saved locally
      </div>

      <FooterControls
        onPrevious={handlePrevious}
        onNext={handleNext}
        onMarkReview={handleMarkReview}
        onClear={handleClear}
        onSubmit={() => setShowSummary(true)}
        onReviewSummary={() => setShowSummary(true)}
        isFirst={currentQuestionIndex === 0}
        isLast={currentQuestionIndex === examQuestions.length - 1}
        currentStatus={examStatus[currentQuestion.id] || "not-visited"}
      />

      {showSubmitModal && !isSubmitting && (
        <SubmissionModal
          examStatus={examStatus}
          totalQuestions={examQuestions.length}
          onConfirm={handleFinalSubmit}
          onCancel={() => setShowSubmitModal(false)}
        />
      )}

      <EarlyWarningModal
        isOpen={showEarlyWarningModal}
        formattedTime={formattedTime}
        secondsRemaining={secondsRemaining}
        totalQuestions={examQuestions.length}
        examStatus={examStatus}
        onClose={() => {
          setShowEarlyWarningModal(false);
          setHasDismissedEarlyWarning(true);
        }}
        onOpenReviewSummary={() => {
          setShowEarlyWarningModal(false);
          setHasDismissedEarlyWarning(true);
          setShowSummary(true);
        }}
        onSubmitNow={() => {
          setShowEarlyWarningModal(false);
          setHasDismissedEarlyWarning(true);
          setShowSubmitModal(true);
        }}
      />

      {isSubmitting && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white p-6 rounded-xl shadow-xl flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
            <p className="text-slate-800 font-medium font-sans">
              Submitting examination data securely...
            </p>
          </div>
        </div>
      )}

      <SecurityAlerts warnings={warnings} onDismiss={dismissWarning} />
    </div>
  );
}
