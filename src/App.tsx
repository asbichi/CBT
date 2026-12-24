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
import { CalculatorModal } from "./components/CalculatorModal";

import { useTimer } from "./hooks/useTimer";
import { useSecurity } from "./hooks/useSecurity";
import { mockQuestions, CANDIDATE_INFO, EXAM_DURATION_SECONDS } from "./data";
import { recruitmentQuestions } from "./lib/recruitmentQuestions";
import {
  HIDE_JAMB_CONTENT,
  isJambQuestion,
  isJambSubject,
  isRecruitmentQuestion,
  isRecruitmentSubject,
} from "./lib/jambArchive";
import { registerTextExplanations } from "./lib/questionExplanations";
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
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  writeBatch,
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

const getSafeDocId = (id: string) =>
  String(id || "unknown").replace(/[\/.#$\[\]\s]+/g, "_");

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const isRetryableFirestoreError = (err: unknown): boolean => {
  const code = String((err as any)?.code || "").toLowerCase();
  const msg = String((err as any)?.message || err || "").toLowerCase();
  if (
    code.includes("permission-denied") ||
    code.includes("invalid-argument") ||
    msg.includes("insufficient permissions")
  ) {
    return false;
  }
  return true;
};

async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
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
  const [pendingSubmissionData, setPendingSubmissionData] = useState<{
    docId: string;
    payload: Record<string, any>;
    candidateId: string;
  } | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [isRetryingUpload, setIsRetryingUpload] = useState(false);
  const [activeSessionPreview, setActiveSessionPreview] = useState<{
    answeredCount: number;
    totalQuestions: number;
    secondsRemaining: number;
  } | null>(null);
  const [questionOrder, setQuestionOrder] = useState<string[]>([]);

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
  const [showCalculator, setShowCalculator] = useState(false);

  useEffect(() => {
    (window as any).__OPEN_CALCULATOR__ = () => setShowCalculator(true);
    return () => {
      delete (window as any).__OPEN_CALCULATOR__;
    };
  }, []);

  // Concurrency & idempotency guards for simultaneous submissions
  const isSubmittingRef = useRef(false);
  const hasSubmittedRef = useRef(false);
  const sessionSyncTimerRef = useRef<number | null>(null);
  const lastCloudSyncRef = useRef<number>(0);
  const latestSessionPayloadRef = useRef<Record<string, any> | null>(null);
  const sessionsClearedAtRef = useRef<number>(0);
  const latestFinalSubmitRef = useRef<(isAutoSubmit?: boolean) => Promise<void>>(async () => {});

  const { securityStats, warnings, requestFullscreen, dismissWarning, clearWarnings } =
    useSecurity(appState === "exam");

  const handleTimerExpire = useCallback(() => {
    latestFinalSubmitRef.current(true);
  }, []);

  const {
    formattedTime,
    start: startTimer,
    stop: stopTimer,
    reset: resetTimer,
    secondsRemaining,
    isWarning,
    isCritical,
  } = useTimer(examDuration, handleTimerExpire);

  // Validate connection once on boot
  useEffect(() => {
    testConnection();
  }, []);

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

  // Fallback check when timer reaches 0 (guarded by isSubmittingRef/hasSubmittedRef)
  useEffect(() => {
    if (secondsRemaining <= 0 && appState === "exam") {
      latestFinalSubmitRef.current(true);
    }
  }, [secondsRemaining, appState]);

  // Local persistence instant sync + debounced Firestore cloud sync + 30s timer heartbeat + flush on pagehide
  useEffect(() => {
    if (appState === "exam" && candidateInfo.id && !hasSubmittedRef.current) {
      const cacheKey = `exam_cache_${candidateInfo.id}`;
      const orderIds =
        questionOrder.length > 0
          ? questionOrder
          : examQuestions.map((q) => q.id);
      const stateToSave = {
        mode: HIDE_JAMB_CONTENT ? "recruitment" : "jamb",
        subjects: candidateInfo.subjects || [],
        questionOrder: orderIds,
        answers,
        examStatus,
        currentQuestionIndex,
        secondsRemaining,
        updatedAt: Date.now(),
      };
      latestSessionPayloadRef.current = stateToSave;

      try {
        localStorage.setItem(cacheKey, JSON.stringify(stateToSave));
      } catch (e) {
        console.error("Local cache save error", e);
      }

      const safeId = getSafeDocId(candidateInfo.id);
      const answersChanged = previousAnswersRef.current !== answers;
      const heartbeatDue = Date.now() - lastCloudSyncRef.current >= 30000;

      if (answersChanged) {
        setShowSaveToast(true);
        const toastTimer = setTimeout(() => setShowSaveToast(false), 2000);
        previousAnswersRef.current = answers;

        if (sessionSyncTimerRef.current) {
          window.clearTimeout(sessionSyncTimerRef.current);
        }

        // Debounce + slight jitter (3.5-4.5s) keeps Firestore write load low under high traffic while saving edits quickly
        const jitterMs = 3500 + Math.floor(Math.random() * 1000);
        sessionSyncTimerRef.current = window.setTimeout(() => {
          if (!hasSubmittedRef.current && !isSubmittingRef.current && latestSessionPayloadRef.current) {
            lastCloudSyncRef.current = Date.now();
            setDoc(doc(db, "exam_sessions", safeId), latestSessionPayloadRef.current, { merge: true }).catch((e) =>
              console.error("Failed to sync session to firestore", e),
            );
          }
        }, jitterMs);

        return () => {
          clearTimeout(toastTimer);
        };
      } else if (heartbeatDue && orderIds.length > 0) {
        lastCloudSyncRef.current = Date.now();
        setDoc(doc(db, "exam_sessions", safeId), stateToSave, { merge: true }).catch((e) =>
          console.error("Failed to heartbeat session to firestore", e),
        );
      }
    }
  }, [
    answers,
    examStatus,
    currentQuestionIndex,
    secondsRemaining,
    appState,
    candidateInfo.id,
    questionOrder,
    examQuestions,
  ]);

  // Flush latest session immediately if tab closes / reloads / power-save triggers visibility change
  useEffect(() => {
    const flushNow = () => {
      if (
        appState === "exam" &&
        candidateInfo.id &&
        !hasSubmittedRef.current &&
        !isSubmittingRef.current &&
        latestSessionPayloadRef.current
      ) {
        try {
          localStorage.setItem(
            `exam_cache_${candidateInfo.id}`,
            JSON.stringify(latestSessionPayloadRef.current),
          );
        } catch {
          // ignore storage quota errors
        }
        const safeId = getSafeDocId(candidateInfo.id);
        lastCloudSyncRef.current = Date.now();
        setDoc(doc(db, "exam_sessions", safeId), latestSessionPayloadRef.current, { merge: true }).catch(() => {});
      }
    };

    const handleVisibility = () => {
      if (document.hidden) flushNow();
    };

    window.addEventListener("pagehide", flushNow);
    window.addEventListener("beforeunload", flushNow);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("pagehide", flushNow);
      window.removeEventListener("beforeunload", flushNow);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (sessionSyncTimerRef.current) {
        window.clearTimeout(sessionSyncTimerRef.current);
      }
    };
  }, [appState, candidateInfo.id]);

  const handleStudentLogin = async (regNo: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const examControlDoc = await getDoc(doc(db, "settings", "exam_control")).catch(() => null);
      const examControlData = examControlDoc && examControlDoc.exists() ? examControlDoc.data() : null;
      const sessionsClearedAt = Number(examControlData?.sessionsClearedAt || 0);
      sessionsClearedAtRef.current = sessionsClearedAt;
      if (examControlData?.isFrozen === true) {
        return {
          success: false,
          error: "This examination is currently frozen by the administrator. Please wait for further instructions.",
        };
      }

      const rawInput = regNo.replace(/[\s\-()]+/g, "").trim();
      if (!rawInput) {
        return { success: false, error: "Please enter your registered Phone Number." };
      }

      // Normalize Nigerian phone formats (+234... or missing leading 0) while keeping exact ID as primary
      const candidateIdVariants = Array.from(
        new Set(
          [
            rawInput,
            rawInput.toUpperCase(),
            rawInput.toLowerCase(),
            rawInput.startsWith("+234") && rawInput.length === 14
              ? `0${rawInput.slice(4)}`
              : null,
            rawInput.startsWith("234") && rawInput.length === 13
              ? `0${rawInput.slice(3)}`
              : null,
            /^[789]\d{9}$/.test(rawInput) ? `0${rawInput}` : null,
          ].filter((v): v is string => Boolean(v)),
        ),
      );

      let cleanRegNo = candidateIdVariants[0];

      // Query candidate registration record by indexed candidate_id (avoid full-collection scan when already matched)
      const qC = query(
        collection(db, "candidates"),
        where("candidate_id", "in", candidateIdVariants),
        limit(1),
      );
      const examQ = query(
        collection(db, "exams"),
        orderBy("created_at", "desc"),
        limit(1),
      );
      const [querySnapshot, questionsSnapshot, examSnapshot, subjectsSnapshot] =
        await Promise.all([
          getDocs(qC).catch(() => ({ empty: true, docs: [] as any[] })),
          HIDE_JAMB_CONTENT
            ? getDocs(query(collection(db, "questions"), limit(250))).catch(() => ({ forEach: () => {} } as any))
            : getDocs(collection(db, "questions")),
          getDocs(examQ).catch(() => ({ empty: true, docs: [] as any[] })),
          HIDE_JAMB_CONTENT
            ? Promise.resolve({ forEach: () => {} } as any)
            : getDocs(collection(db, "subjects")).catch(() => ({ forEach: () => {} } as any)),
        ]);

      let candidateData: any = null;

      if (!querySnapshot.empty) {
        candidateData = querySnapshot.docs[0].data();
      } else {
        // Bounded fallback scan if not matched directly by exact/case variant
        const allCandidatesSnapshot = await getDocs(query(collection(db, "candidates"), limit(500)));
        const matchedDoc = allCandidatesSnapshot.docs.find((d) => {
          const cid = d.data().candidate_id;
          if (!cid) return false;
          const normalizedCid = String(cid).replace(/[\s\-()]+/g, "").trim().toLowerCase();
          return candidateIdVariants.some((v) => v.toLowerCase() === normalizedCid);
        });
        if (matchedDoc) {
          candidateData = matchedDoc.data();
        }
      }

      // STRICT CHECK: Candidate MUST be pre-registered
      if (!candidateData) {
        return {
          success: false,
          error: `Phone / Registration Number "${rawInput}" is not registered. Please verify your digits or contact the administrator.`,
        };
      }

      cleanRegNo = candidateData.candidate_id || cleanRegNo;
      const safeDocId = getSafeDocId(cleanRegNo);

      // Flush any unsent offline/traffic-queued submission for this candidate first (unless cleared by admin afterwards)
      const pendingKey = `pending_submission_${cleanRegNo}`;
      const pendingRaw = localStorage.getItem(pendingKey);
      if (pendingRaw) {
        try {
          const pendingObj = JSON.parse(pendingRaw);
          const pendingTimestamp = Number(
            pendingObj?.payload?.created_at_ms ||
              Date.parse(pendingObj?.payload?.created_at || "") ||
              0,
          );
          if (sessionsClearedAt > 0 && pendingTimestamp > 0 && pendingTimestamp < sessionsClearedAt) {
            localStorage.removeItem(pendingKey);
            localStorage.removeItem(`exam_cache_${cleanRegNo}`);
          } else if (pendingObj?.payload) {
            const payloadToCommit = { ...pendingObj.payload };
            if (!HIDE_JAMB_CONTENT && Number(payloadToCommit.total_points) !== 400) {
              const breakdown = payloadToCommit.mcq_breakdown;
              let computedRaw400: number | null = null;
              if (breakdown && typeof breakdown === "object" && questionsSnapshot) {
                const qSubjectMap = new Map<string, string>();
                questionsSnapshot.forEach((qd: any) => {
                  const data = qd.data();
                  qSubjectMap.set(qd.id, String(data.subject || "General").trim().toLowerCase());
                });
                const bySub = new Map<string, { total: number; correct: number }>();
                for (const [qId, isOk] of Object.entries(breakdown)) {
                  const subKey = qSubjectMap.get(qId);
                  if (!subKey) continue;
                  const entry = bySub.get(subKey) || { total: 0, correct: 0 };
                  entry.total += 1;
                  if (isOk === true) entry.correct += 1;
                  bySub.set(subKey, entry);
                }
                if (bySub.size > 0) {
                  const marksPerSub = 400 / bySub.size;
                  computedRaw400 = 0;
                  bySub.forEach((entry) => {
                    if (entry.total > 0) {
                      computedRaw400! += (entry.correct / entry.total) * marksPerSub;
                    }
                  });
                }
              }
              const oldTotal = Number(payloadToCommit.total_points) || 180;
              const oldScore = Number(payloadToCommit.score) || 0;
              const finalRaw400 = computedRaw400 !== null ? computedRaw400 : (oldTotal > 0 ? (oldScore / oldTotal) * 400 : 0);
              payloadToCommit.score = Math.round(finalRaw400);
              payloadToCommit.total_points = 400;
              payloadToCommit.percentage = Number(((finalRaw400 / 400) * 100).toFixed(1));
            }
            const batch = writeBatch(db);
            batch.set(doc(db, "exam_results", safeDocId), payloadToCommit);
            batch.delete(doc(db, "exam_sessions", safeDocId));
            await batch.commit();
            localStorage.removeItem(pendingKey);
            localStorage.removeItem(`exam_cache_${cleanRegNo}`);
          }
        } catch (flushErr) {
          console.error("Pending submission flush failed:", flushErr);
        }
      }

      // Check if candidate has already completed the exam (fast point read + legacy query check)
      const [directResultDoc, existingResultSnapshot] = await Promise.all([
        getDoc(doc(db, "exam_results", safeDocId)).catch(() => null),
        getDocs(
          query(
            collection(db, "exam_results"),
            where("candidate_id", "==", cleanRegNo),
            limit(1),
          ),
        ),
      ]);

      if ((directResultDoc && directResultDoc.exists()) || !existingResultSnapshot.empty) {
        return {
          success: false,
          error: "You have already completed and submitted this examination. Retakes are not permitted.",
        };
      }

      setCandidateInfo({
        name: `${candidateData.first_name || ''} ${candidateData.last_name || ''}`.trim() || `Candidate ${cleanRegNo}`,
        id: cleanRegNo,
        examTitle: HIDE_JAMB_CONTENT ? "DIALOGUE RECRUITMENT APTITUDE TEST" : CANDIDATE_INFO.examTitle,
        subject: HIDE_JAMB_CONTENT ? "Recruitment Aptitude Test" : "JAMB",
      });

      const allQuestions: Question[] = [];
      const seenTexts = new Set<string>();
      questionsSnapshot.forEach((doc) => {
        const d = doc.data();
        const rawType = (d.question_type || d.type || (d.options?.length ? 'mcq' : 'essay')).toLowerCase();
        let qType: QuestionType = 'mcq';
        if (rawType.includes('tf') || rawType.includes('true')) qType = 'tf';
        else if (rawType.includes('mrx') || rawType.includes('multi')) qType = 'mrx';
        else if (rawType.includes('fill')) qType = 'fill';
        else if (rawType.includes('essay')) qType = 'essay';
        else qType = 'mcq';

        const parsedQuestion: Question = {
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
          explanation: d.explanation || undefined,
        };

        const includeQuestion = HIDE_JAMB_CONTENT
          ? !isJambQuestion(parsedQuestion)
          : !isRecruitmentQuestion(parsedQuestion);

        if (includeQuestion) {
          const norm = parsedQuestion.text.trim().toLowerCase();
          if (norm && !seenTexts.has(norm)) {
            seenTexts.add(norm);
            allQuestions.push(parsedQuestion);
          }
        }
      });
      registerTextExplanations(mockQuestions);
      registerTextExplanations(allQuestions);

      if (HIDE_JAMB_CONTENT) {
        recruitmentQuestions.forEach((rq) => {
          const norm = rq.text.trim().toLowerCase();
          if (!seenTexts.has(norm)) {
            seenTexts.add(norm);
            allQuestions.push(rq);
          }
        });
      }

      setAllFetchedQuestions(allQuestions);

      const availableSubs: string[] = [];
      subjectsSnapshot.forEach((doc) => {
        const subName = doc.data().name;
        const includeSub = HIDE_JAMB_CONTENT
          ? !isJambSubject(subName)
          : !isRecruitmentSubject(subName);
        if (subName && includeSub) {
          availableSubs.push(subName);
        }
      });
      if (!HIDE_JAMB_CONTENT) {
        if (availableSubs.length === 0) {
          const fallbackSubSet = new Set<string>();
          (allQuestions.length > 0 ? allQuestions : mockQuestions).forEach((q) => {
            if (q.subject && !isRecruitmentSubject(q.subject)) {
              fallbackSubSet.add(q.subject);
            }
          });
          availableSubs.push(...Array.from(fallbackSubSet));
        }
        availableSubs.sort((a, b) => {
          if (a.toLowerCase() === "english language") return -1;
          if (b.toLowerCase() === "english language") return 1;
          return a.localeCompare(b);
        });
      }
      setAvailableSubjects(availableSubs);

      setExamDuration(HIDE_JAMB_CONTENT ? 60 * 60 : 120 * 60);

      if (!examSnapshot.empty) {
        const examData = examSnapshot.docs[0].data();
        const titleLower = (examData.title || "").toLowerCase();
        const isAllowedExamDoc = HIDE_JAMB_CONTENT
          ? !titleLower.includes("jamb")
          : !titleLower.includes("recruitment");
        if (isAllowedExamDoc) {
          if (!HIDE_JAMB_CONTENT && examData.duration_minutes) {
            setExamDuration(examData.duration_minutes * 60);
          }
          if (examData.title) {
            setCandidateInfo((prev) => ({ ...prev, examTitle: examData.title }));
          }
        }
      }

      // Check if candidate has an interrupted/in-progress exam session (localStorage or Firestore) to resume seamlessly
      const currentMode = HIDE_JAMB_CONTENT ? "recruitment" : "jamb";
      let localPreviewSession: any = null;
      try {
        const rawLocal = localStorage.getItem(`exam_cache_${cleanRegNo}`);
        if (rawLocal) {
          const parsedLocal = JSON.parse(rawLocal);
          if (
            sessionsClearedAt > 0 &&
            Number(parsedLocal?.updatedAt || 0) < sessionsClearedAt
          ) {
            localStorage.removeItem(`exam_cache_${cleanRegNo}`);
          } else {
            localPreviewSession = parsedLocal;
          }
        }
      } catch {
        // ignore parse errors
      }
      let cloudPreviewSession: any = null;
      try {
        let sDoc = await getDoc(doc(db, "exam_sessions", safeDocId));
        if (!sDoc.exists() && safeDocId !== cleanRegNo) {
          sDoc = await getDoc(doc(db, "exam_sessions", cleanRegNo));
        }
        if (sDoc.exists()) cloudPreviewSession = sDoc.data();
      } catch {
        // ignore network issues
      }

      const rawBestSession =
        localPreviewSession && cloudPreviewSession
          ? (Number(cloudPreviewSession.updatedAt || 0) > Number(localPreviewSession.updatedAt || 0)
              ? cloudPreviewSession
              : localPreviewSession)
          : (localPreviewSession || cloudPreviewSession);

      const bestSession =
        rawBestSession && (!rawBestSession.mode || rawBestSession.mode === currentMode)
          ? rawBestSession
          : null;

      if (bestSession && bestSession.examStatus && Object.keys(bestSession.examStatus).length > 0) {
        const answeredCount = Object.values(bestSession.answers || {}).filter((v: any) =>
          Array.isArray(v) ? v.length > 0 : Boolean(v && String(v).trim()),
        ).length;
        const totalQ = Array.isArray(bestSession.questionOrder) && bestSession.questionOrder.length > 0
          ? bestSession.questionOrder.length
          : Object.keys(bestSession.examStatus).length;
        const maxSessionSec = HIDE_JAMB_CONTENT ? 60 * 60 : 135 * 60;
        const remSec =
          typeof bestSession.secondsRemaining === "number" && bestSession.secondsRemaining > 0
            ? Math.min(bestSession.secondsRemaining, maxSessionSec)
            : (HIDE_JAMB_CONTENT ? 60 * 60 : 120 * 60);
        setActiveSessionPreview({
          answeredCount,
          totalQuestions: totalQ,
          secondsRemaining: remSec,
        });
      } else {
        setActiveSessionPreview(null);
      }

      setAppState("dashboard");
      return { success: true };
    } catch (e: any) {
      return {
        success: false,
        error: e?.message || "Unable to verify registration details. Please try again.",
      };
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
    setCandidateInfo((prev) => ({
      ...prev,
      subjects: HIDE_JAMB_CONTENT ? [] : selectedSubjects,
      subject: HIDE_JAMB_CONTENT
        ? "Recruitment Aptitude Test"
        : selectedSubjects.join(', '),
    }));

    const cacheKey = `exam_cache_${candidateInfo.id}`;
    const cached = localStorage.getItem(cacheKey);
    let startTime = durationMinutes ? durationMinutes * 60 : examDuration;
    let isResuming = false;
    let parsedSession: any = null;

    const safeDocId = getSafeDocId(candidateInfo.id);
    let localSession: any = null;
    let cloudSession: any = null;

    if (cached) {
      try {
        const parsedLocal = JSON.parse(cached);
        if (
          sessionsClearedAtRef.current > 0 &&
          Number(parsedLocal?.updatedAt || 0) < sessionsClearedAtRef.current
        ) {
          localStorage.removeItem(`exam_cache_${candidateInfo.id}`);
        } else {
          localSession = parsedLocal;
        }
      } catch (e) {
        console.error("Failed to restore cached exam state", e);
      }
    }

    try {
      let sessionDoc = await getDoc(doc(db, "exam_sessions", safeDocId));
      if (!sessionDoc.exists() && safeDocId !== candidateInfo.id) {
        sessionDoc = await getDoc(doc(db, "exam_sessions", candidateInfo.id));
      }
      if (sessionDoc.exists()) {
        cloudSession = sessionDoc.data();
      }
    } catch (e) {
      console.error("Failed to restore firestore exam state", e);
    }

    // Pick whichever session is more recent (or has more answers) so switching PCs or power failure never loses progress
    if (localSession && cloudSession) {
      const localUpdated = Number(localSession.updatedAt || 0);
      const cloudUpdated = Number(cloudSession.updatedAt || 0);
      const localAnsCount = Object.keys(localSession.answers || {}).length;
      const cloudAnsCount = Object.keys(cloudSession.answers || {}).length;
      parsedSession =
        cloudUpdated > localUpdated || (cloudUpdated === localUpdated && cloudAnsCount > localAnsCount)
          ? cloudSession
          : localSession;
      isResuming = true;
    } else if (localSession || cloudSession) {
      parsedSession = localSession || cloudSession;
      isResuming = true;
    }

    const activeMode = HIDE_JAMB_CONTENT ? "recruitment" : "jamb";
    if (parsedSession?.mode && parsedSession.mode !== activeMode) {
      isResuming = false;
      parsedSession = null;
    }

    const shuffle = (arr: Question[]) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    if (isResuming && parsedSession) {
      const activePool = allFetchedQuestions.length > 0 ? allFetchedQuestions : (HIDE_JAMB_CONTENT ? recruitmentQuestions : mockQuestions);
      const poolById = new Map(activePool.map((q) => [q.id, q]));

      // Preserve exact shuffled questionOrder if available, falling back to examStatus keys
      const savedOrder: string[] =
        Array.isArray(parsedSession.questionOrder) && parsedSession.questionOrder.length > 0
          ? parsedSession.questionOrder
          : Object.keys(parsedSession.examStatus || {});

      const resumedQuestions = savedOrder
        .map((id) => poolById.get(id))
        .filter((q): q is Question => Boolean(q));

      const hasAnsweredAny = Object.keys(parsedSession.answers || {}).length > 0;
      const isOutdatedCount =
        HIDE_JAMB_CONTENT &&
        !hasAnsweredAny &&
        resumedQuestions.length < Math.min(100, activePool.length);

      if (resumedQuestions.length > 0 && !isOutdatedCount) {
        setQuestionOrder(resumedQuestions.map((q) => q.id));
        if (parsedSession.answers) setAnswers(parsedSession.answers);
        if (parsedSession.examStatus) setExamStatus(parsedSession.examStatus);
        if (!HIDE_JAMB_CONTENT && Array.isArray(parsedSession.subjects) && parsedSession.subjects.length > 0) {
          setCandidateInfo((prev) => ({
            ...prev,
            subjects: parsedSession.subjects,
            subject: parsedSession.subjects.join(", "),
          }));
        }
        const safeIdx =
          typeof parsedSession.currentQuestionIndex === "number"
            ? Math.min(Math.max(0, parsedSession.currentQuestionIndex), resumedQuestions.length - 1)
            : 0;
        setCurrentQuestionIndex(safeIdx);
        const maxAllowedSec = HIDE_JAMB_CONTENT ? 60 * 60 : 135 * 60;
        const defaultSec = HIDE_JAMB_CONTENT ? 60 * 60 : (durationMinutes ? durationMinutes * 60 : 120 * 60);
        if (typeof parsedSession.secondsRemaining === "number" && parsedSession.secondsRemaining > 0) {
          startTime = Math.min(parsedSession.secondsRemaining, maxAllowedSec);
        } else {
          startTime = defaultSec;
        }
        setExamDuration(defaultSec);

        const applyStandardUtmePoints = (qs: Question[]): Question[] => {
          if (qs.length === 0) return qs;
          if (HIDE_JAMB_CONTENT) {
            const pointPerQuestion = 100 / qs.length;
            return qs.map((q) => ({ ...q, points: pointPerQuestion }));
          }
          const bySubject = new Map<string, number>();
          qs.forEach((q) => {
            const key = (q.subject || "General").trim().toLowerCase();
            bySubject.set(key, (bySubject.get(key) || 0) + 1);
          });
          const subjectCount = Math.max(1, bySubject.size);
          const marksPerSubject = 400 / subjectCount;
          return qs.map((q) => {
            const key = (q.subject || "General").trim().toLowerCase();
            const countInSub = bySubject.get(key) || 1;
            return { ...q, points: marksPerSubject / countInSub };
          });
        };

        setExamQuestions(applyStandardUtmePoints(resumedQuestions));
      } else {
        // Stale cache from a previous question bank or config: start fresh
        isResuming = false;
      }
    }

    if (!isResuming) {
      setAnswers({});
      setCurrentQuestionIndex(0);

      let markedQuestions: Question[] = [];
      let computedDuration = HIDE_JAMB_CONTENT ? 60 * 60 : (durationMinutes ? durationMinutes * 60 : 120 * 60);
      let activeSubjectsOrder: string[] = [];

      if (HIDE_JAMB_CONTENT) {
        const candidatePool = allFetchedQuestions.length > 0 ? [...allFetchedQuestions] : [...recruitmentQuestions];
        const selectedQuestions = shuffle(candidatePool).slice(0, 100);
        if (selectedQuestions.length === 0) {
          return;
        }
        const pointPerQuestion = 400 / selectedQuestions.length;
        markedQuestions = selectedQuestions.map((q) => ({
          ...q,
          points: pointPerQuestion,
        }));
      } else {
        const orderedSubs = [
          ...selectedSubjects.filter((s) => s.toLowerCase() === "english language"),
          ...selectedSubjects.filter((s) => s.toLowerCase() !== "english language"),
        ];
        activeSubjectsOrder = orderedSubs;
        const primaryPool = allFetchedQuestions.length > 0 ? allFetchedQuestions : mockQuestions;
        const selectedQuestions: Question[] = [];

        orderedSubs.forEach((sub) => {
          const subLower = sub.toLowerCase();
          const targetCount = subLower === "english language" ? englishCount : otherSubjectCount;
          let subPool = primaryPool.filter((q) => (q.subject || "").toLowerCase() === subLower);

          if (subPool.length < targetCount) {
            const seen = new Set(subPool.map((q) => q.text.trim().toLowerCase()));
            const fallback = mockQuestions.filter(
              (q) => (q.subject || "").toLowerCase() === subLower && !seen.has(q.text.trim().toLowerCase()),
            );
            subPool = [...subPool, ...fallback];
          }

          if (subLower === "english language") {
            const novel = shuffle(subPool.filter((q) => (q.section || "").toLowerCase().includes("novel")));
            const lexis = shuffle(subPool.filter((q) => (q.section || "").toLowerCase().includes("lexis")));
            const oral = shuffle(subPool.filter((q) => (q.section || "").toLowerCase().includes("oral")));
            const rest = shuffle(
              subPool.filter((q) => {
                const sec = (q.section || "").toLowerCase();
                return !sec.includes("novel") && !sec.includes("lexis") && !sec.includes("oral");
              }),
            );
            const combined = [...novel, ...lexis, ...oral, ...rest];
            selectedQuestions.push(...combined.slice(0, targetCount));
          } else {
            selectedQuestions.push(...shuffle(subPool).slice(0, targetCount));
          }
        });

        if (selectedQuestions.length === 0) {
          selectedQuestions.push(...mockQuestions.slice(0, 180));
        }

        const bySubject = new Map<string, number>();
        selectedQuestions.forEach((q) => {
          const key = (q.subject || "General").trim().toLowerCase();
          bySubject.set(key, (bySubject.get(key) || 0) + 1);
        });
        const subjectCount = Math.max(1, bySubject.size);
        const marksPerSubject = 400 / subjectCount;
        markedQuestions = selectedQuestions.map((q) => {
          const key = (q.subject || "General").trim().toLowerCase();
          const countInSub = bySubject.get(key) || 1;
          return {
            ...q,
            points: marksPerSubject / countInSub,
          };
        });
      }

      if (markedQuestions.length === 0) {
        return;
      }

      const orderIds = markedQuestions.map((q) => q.id);
      setQuestionOrder(orderIds);
      setExamQuestions(markedQuestions);
      setExamDuration(computedDuration);
      startTime = computedDuration;

      // Initialize Exam Array
      const initialStatus: Record<string, AnswerStatus> = {};
      markedQuestions.forEach((q, i) => {
        initialStatus[q.id] = i === 0 ? "unanswered" : "not-visited";
      });
      setExamStatus(initialStatus);

      // Persist initial shuffled order & session immediately so even an immediate power failure preserves the exact exam
      const initialSessionState = {
        mode: activeMode,
        subjects: activeSubjectsOrder,
        questionOrder: orderIds,
        answers: {},
        examStatus: initialStatus,
        currentQuestionIndex: 0,
        secondsRemaining: computedDuration,
        updatedAt: Date.now(),
      };
      latestSessionPayloadRef.current = initialSessionState;
      lastCloudSyncRef.current = Date.now();
      try {
        localStorage.setItem(cacheKey, JSON.stringify(initialSessionState));
      } catch {
        // ignore
      }
      if (candidateInfo.id) {
        setDoc(doc(db, "exam_sessions", safeDocId), initialSessionState, { merge: true }).catch((e) =>
          console.error("Failed to initialize firestore session", e),
        );
      }
    }

    clearWarnings();
    isSubmittingRef.current = false;
    hasSubmittedRef.current = false;
    setSubmissionError(null);
    setPendingSubmissionData(null);
    setActiveSessionPreview(null);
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

  const commitSubmissionBatch = async (
    docId: string,
    payload: Record<string, any>,
    candidateId: string,
    isAutoSubmit: boolean,
  ): Promise<boolean> => {
    const maxAttempts = 5;
    // Smooth out simultaneous auto-submissions when all workers hit 00:00 together
    if (isAutoSubmit) {
      await sleep(Math.floor(Math.random() * 1800));
    }

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, "exam_results", docId), payload);
        batch.delete(doc(db, "exam_sessions", docId));
        await batch.commit();

        // Only clear local backup after Firestore confirms commit
        if (candidateId) {
          localStorage.removeItem(`exam_cache_${candidateId}`);
          localStorage.removeItem(`pending_submission_${candidateId}`);
        }
        return true;
      } catch (err: any) {
        if (!isRetryableFirestoreError(err)) {
          handleFirestoreError(err, OperationType.WRITE, `exam_results/${docId}`);
        }
        if (attempt < maxAttempts - 1) {
          const backoffMs =
            Math.min(10000, 700 * Math.pow(2, attempt)) +
            Math.floor(Math.random() * 600);
          await sleep(backoffMs);
        }
      }
    }
    return false;
  };

  const handleRetryPendingUpload = async () => {
    if (!pendingSubmissionData || isRetryingUpload) return;
    setIsRetryingUpload(true);
    setSubmissionError(null);
    try {
      const ok = await commitSubmissionBatch(
        pendingSubmissionData.docId,
        pendingSubmissionData.payload,
        pendingSubmissionData.candidateId,
        false,
      );
      if (ok) {
        setPendingSubmissionData(null);
        setSubmissionError(null);
      } else {
        setSubmissionError(
          "Server is currently busy with high traffic. Your answers are safely saved on this device — please click Retry Upload in a few seconds.",
        );
      }
    } finally {
      setIsRetryingUpload(false);
    }
  };

  const handleFinalSubmit = async (isAutoSubmit: boolean = false) => {
    if (isSubmittingRef.current || hasSubmittedRef.current) {
      return;
    }
    isSubmittingRef.current = true;
    hasSubmittedRef.current = true;

    if (sessionSyncTimerRef.current) {
      window.clearTimeout(sessionSyncTimerRef.current);
      sessionSyncTimerRef.current = null;
    }

    stopTimer();
    setShowSubmitModal(false);
    setIsSubmitting(true);
    setSubmissionError(null);

    try {
      let score = 0;
      let totalPoints = 0;
      let correctCount = 0;
      let incorrectCount = 0;
      let unansweredCount = 0;
      const mcqBreakdown: Record<string, boolean> = {};

      const subjectTallies = new Map<string, { total: number; correct: number }>();

      examQuestions.forEach((q) => {
        totalPoints += q.points;
        const subKey = (q.subject || "General").trim().toLowerCase();
        const tally = subjectTallies.get(subKey) || { total: 0, correct: 0 };
        tally.total += 1;
        subjectTallies.set(subKey, tally);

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
          tally.correct += 1;
          correctCount++;
        } else {
          incorrectCount++;
        }
        mcqBreakdown[q.id] = isCorrect;
      });

      let targetTotal: number;
      let rawFinalScore: number;
      let percentage: number;

      if (HIDE_JAMB_CONTENT) {
        targetTotal = totalPoints > 0 ? totalPoints : 100;
        rawFinalScore = score;
        percentage = (score / targetTotal) * 100;
      } else {
        // Standard JAMB UTME marking: 400 marks total divided equally across subjects (100 marks per subject for 4 subjects)
        targetTotal = 400;
        const subjectCount = Math.max(1, subjectTallies.size);
        const marksPerSubject = 400 / subjectCount;
        rawFinalScore = 0;
        subjectTallies.forEach((tally) => {
          if (tally.total > 0) {
            rawFinalScore += (tally.correct / tally.total) * marksPerSubject;
          }
        });
        percentage = (rawFinalScore / 400) * 100;
      }

      const scaledScore = Math.round(rawFinalScore);
      const timeSpent = Math.max(0, examDuration - secondsRemaining);

      const examResult: CandidateResult = {
        score: scaledScore,
        totalPoints: Math.round(targetTotal),
        percentage: Number(percentage.toFixed(1)),
        timeSpent,
        correctCount,
        incorrectCount,
        unansweredCount,
        mcqBreakdown,
      };

      const safeDocId = getSafeDocId(candidateInfo.id);
      const resultPayload = {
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
      };

      // Save local safety backup BEFORE network upload so high traffic never loses answers
      if (candidateInfo.id) {
        try {
          localStorage.setItem(
            `pending_submission_${candidateInfo.id}`,
            JSON.stringify({ docId: safeDocId, payload: resultPayload }),
          );
        } catch (storageErr) {
          console.error("Failed to save pending backup", storageErr);
        }
      }

      const committed = await commitSubmissionBatch(
        safeDocId,
        resultPayload,
        candidateInfo.id,
        isAutoSubmit,
      );

      if (!committed) {
        setPendingSubmissionData({
          docId: safeDocId,
          payload: resultPayload,
          candidateId: candidateInfo.id,
        });
        setSubmissionError(
          "Your examination was finalized, and your answers are safely backed up locally. High network traffic delayed the server upload — click Retry Upload below to finish syncing.",
        );
      } else {
        setPendingSubmissionData(null);
      }

      setResult(examResult);
      setAppState("results");
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  latestFinalSubmitRef.current = handleFinalSubmit;

  // Auto-retry pending upload in background every 6 seconds if traffic delayed it
  useEffect(() => {
    if (appState !== "submitted" || !pendingSubmissionData) return;
    const retryInterval = window.setInterval(() => {
      handleRetryPendingUpload();
    }, 6000);
    return () => window.clearInterval(retryInterval);
  }, [appState, pendingSubmissionData]);

  const currentQuestion = examQuestions[currentQuestionIndex] || examQuestions[0];

  // Derive active subjects in this examination (must run unconditionally before any early returns)
  const examSubjects = React.useMemo(() => {
    if (HIDE_JAMB_CONTENT) return [];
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
        totalQuestions={
          HIDE_JAMB_CONTENT
            ? allFetchedQuestions.length > 0
              ? allFetchedQuestions.length
              : recruitmentQuestions.length
            : allFetchedQuestions.length > 0
              ? allFetchedQuestions.length
              : mockQuestions.length
        }
        availableSubjects={availableSubjects}
        activeSession={activeSessionPreview}
      />
    );
  }

  if (appState === "submitted") {
    const isPendingSync = Boolean(pendingSubmissionData);
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-200 space-y-6">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-inner ${isPendingSync ? "bg-amber-100 text-amber-600" : "bg-emerald-100 text-emerald-600"}`}>
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {isPendingSync ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              )}
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              {isPendingSync ? "Finalizing Submission Upload" : "Examination Submitted Successfully"}
            </h2>
            <p className="text-slate-600 text-sm mt-2 leading-relaxed">
              {submissionError ||
                "Your examination responses have been automatically submitted and recorded. Per examination regulations, individual scores and results are confidential and can only be viewed by the administrator in the Admin Portal."}
            </p>
          </div>
          <div className="pt-4 border-t border-slate-100 space-y-3">
            {isPendingSync && (
              <button
                onClick={handleRetryPendingUpload}
                disabled={isRetryingUpload}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 px-6 rounded-xl transition-colors cursor-pointer shadow-sm"
              >
                {isRetryingUpload ? "Uploading Responses..." : "Retry Upload Now"}
              </button>
            )}
            <button
              onClick={() => {
                setAppState("login");
                setResult(null);
                setAnswers({});
                setExamStatus({});
                setPendingSubmissionData(null);
                setSubmissionError(null);
                hasSubmittedRef.current = false;
              }}
              disabled={isPendingSync}
              className="w-full bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-semibold py-3 px-6 rounded-xl transition-colors cursor-pointer shadow-sm"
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
        answers={answers}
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

  if (!currentQuestion) {
    return (
      <Dashboard
        candidate={candidateInfo}
        onStart={handleStart}
        examDuration={examDuration}
        totalQuestions={HIDE_JAMB_CONTENT ? (allFetchedQuestions.length > 0 ? allFetchedQuestions.length : recruitmentQuestions.length) : examQuestions.length}
        availableSubjects={availableSubjects}
        activeSession={activeSessionPreview}
      />
    );
  }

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
        <main className="flex-1 overflow-y-auto p-4 md:p-6 xl:p-8 flex flex-col items-center justify-start">
          <div className={`w-full ${/\b(math|maths|mathematics|further math|numerical|arithmetic|quantitative)\b/i.test(currentQuestion.subject || currentSubject || '') ? 'max-w-7xl' : 'max-w-4xl'} mb-6 transition-all duration-200`}>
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
            subjectTotal={HIDE_JAMB_CONTENT ? examQuestions.length : (currentSubjectQuestions.length || 50)}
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
          onConfirm={() => handleFinalSubmit(false)}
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

      <CalculatorModal
        isOpen={showCalculator}
        onClose={() => setShowCalculator(false)}
      />
    </div>
  );
}
