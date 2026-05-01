import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api, type KioskQuizPayload } from "../api";
import BottomBar from "../components/BottomBar";
import KioskBackdrop from "../components/KioskBackdrop";
import KioskLanguageRail from "../components/KioskLanguageRail";
import { useA11yBodyClass } from "../hooks/useA11yBodyClass";
import { useKioskShell } from "../hooks/useKioskShell";
import { playQuizCelebration, playQuizFeedback } from "../lib/quizSounds";
import { openKioskLangDialog } from "../lib/langDialog";

type Phase = "loading" | "playing" | "feedback" | "done" | "empty" | "error";

export default function QuizPage() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const number = sp.get("number") || "1";
  const { t, i18n } = useTranslation();
  const lang = ((i18n.language || "fr").slice(0, 2) as "fr" | "en" | "ar") || "fr";

  const [payload, setPayload] = useState<KioskQuizPayload | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [err, setErr] = useState("");
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedbackCorrect, setFeedbackCorrect] = useState<boolean | null>(null);
  const [explanation, setExplanation] = useState("");
  const [blocked, setBlocked] = useState(false);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useA11yBodyClass();
  useKioskShell({ cartelNumber: number, enabled: true });

  const loadQuiz = useCallback(async () => {
    setPhase("loading");
    setErr("");
    try {
      const { data } = await api.get<KioskQuizPayload>("/api/kiosk/quiz", {
        params: { number, lang },
      });
      if (!data.questions?.length) {
        setPayload(data);
        setPhase("empty");
        return;
      }
      setPayload(data);
      setIdx(0);
      setScore(0);
      setFeedbackCorrect(null);
      setExplanation("");
      setBlocked(false);
      setPhase("playing");
    } catch (e: unknown) {
      const code =
        typeof e === "object" && e !== null && "response" in e
          ? (e as { response?: { data?: { error?: string } } }).response?.data?.error
          : "";
      setErr(code === "no_quiz" ? "no_quiz" : "load_error");
      setPayload(null);
      setPhase("error");
    }
  }, [number, lang]);

  useEffect(() => {
    void loadQuiz();
  }, [loadQuiz]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const current = payload?.questions[idx];
  const totalQ = payload?.questions.length ?? 0;
  const pointsPer = payload?.settings.pointsPerQuestion ?? 1;
  const maxScore = totalQ * pointsPer;

  const progressPct = useMemo(() => {
    if (!totalQ) return 0;
    return Math.round(((idx + 1) / totalQ) * 100);
  }, [idx, totalQ]);

  const finalizeMessage = useMemo(() => {
    if (!payload) return "";
    const { perfect, good, retry } = payload.settings.messages;
    const ratio = maxScore > 0 ? score / maxScore : 0;
    if (perfect?.trim() && ratio >= 1) return perfect;
    if (good?.trim() && ratio >= 0.5) return good;
    if (retry?.trim()) return retry;
    if (ratio >= 1) return t("quiz.msgPerfect");
    if (ratio >= 0.5) return t("quiz.msgGood");
    return t("quiz.msgRetry");
  }, [payload, score, maxScore, t]);

  const submitAnswer = async (selectedIndex: number) => {
    if (!payload || !current || blocked || phase !== "playing") return;
    setBlocked(true);
    try {
      const { data } = await api.post<{
        correct: boolean;
        explanation: string;
        pointsEarned: number;
      }>("/api/kiosk/quiz/answer", {
        number,
        questionId: current.id,
        selectedIndex,
        lang,
      });

      const soundsOn = payload.settings.soundsEnabled !== false;
      const animOn = payload.settings.animationsEnabled !== false;
      if (soundsOn) {
        playQuizFeedback(data.correct ? "success" : "error");
      }

      setFeedbackCorrect(data.correct);
      setExplanation(data.explanation || "");
      if (data.correct) setScore((s) => s + data.pointsEarned);
      setPhase("feedback");

      const delay = animOn ? 2200 : 900;
      const qc = payload.questions.length;
      const ms = qc * (payload.settings.pointsPerQuestion ?? 1);

      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => {
        setIdx((curIdx) => {
          const nextIdx = curIdx + 1;
          if (nextIdx >= qc) {
            setPhase("done");
            setScore((fs) => {
              if (soundsOn && ms > 0 && fs >= ms) playQuizCelebration();
              return fs;
            });
            setBlocked(false);
            return curIdx;
          }
          setFeedbackCorrect(null);
          setExplanation("");
          setPhase("playing");
          setBlocked(false);
          return nextIdx;
        });
      }, delay);
    } catch {
      setBlocked(false);
    }
  };

  const replay = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIdx(0);
    setScore(0);
    setFeedbackCorrect(null);
    setExplanation("");
    setBlocked(false);
    if (payload?.questions?.length) {
      setPhase("playing");
    } else {
      void loadQuiz();
    }
  };

  const isRtl = lang === "ar";

  if (phase === "loading" && !err) {
    return (
      <div className="kiosk-page">
        <div className="kiosk-shell flex min-h-screen items-center justify-center">
          <div className="kiosk-loading-bubble">{t("loading")}</div>
        </div>
      </div>
    );
  }

  if (phase === "error" || phase === "empty") {
    return (
      <div className="kiosk-page" dir={isRtl ? "rtl" : "ltr"}>
        <KioskBackdrop />
        <KioskLanguageRail onOpenSettings={() => void openKioskLangDialog()} />
        <div className="kiosk-shell pb-32 pt-10 px-4 max-w-2xl mx-auto text-center">
          <p className="text-xl font-semibold text-white mb-6">
            {phase === "empty" ? t("quiz.noQuestions") : err === "no_quiz" ? t("quiz.noQuiz") : t("quiz.loadError")}
          </p>
          <button
            type="button"
            className="kiosk-quiz-primary-btn"
            onClick={() => nav(`/?number=${encodeURIComponent(number)}`)}
          >
            {t("quiz.backHome")}
          </button>
        </div>
        <BottomBar cartelNumber={number} showBack onLangMenu={() => void openKioskLangDialog()} />
      </div>
    );
  }

  if (!payload) return null;

  const showShake =
    phase === "feedback" && feedbackCorrect === false && payload.settings.animationsEnabled !== false;
  const showPop =
    phase === "feedback" && feedbackCorrect === true && payload.settings.animationsEnabled !== false;

  return (
    <div className="kiosk-page" dir={isRtl ? "rtl" : "ltr"}>
      <KioskBackdrop />
      <KioskLanguageRail onOpenSettings={() => void openKioskLangDialog()} />

      <div className="kiosk-shell pb-36 pt-6 md:pt-10 px-4 max-w-3xl mx-auto">
        <header className="text-center mb-8">
          <p className="kiosk-header-chip inline-flex flex-wrap justify-center gap-2 mb-3">
            <span>{t("quiz.badge")}</span>
            <span className="opacity-80">#{number}</span>
          </p>
          <h1 className="kiosk-hero-title text-3xl md:text-4xl mb-2">{payload.title}</h1>
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm opacity-90">
            <span className="kiosk-quiz-score-pill">
              {t("quiz.score")}: <strong>{score}</strong> / {maxScore}
            </span>
            {phase !== "done" && totalQ > 0 && (
              <span>
                {t("quiz.questionOf", { current: idx + 1, total: totalQ })}
              </span>
            )}
          </div>
        </header>

        {phase !== "done" && totalQ > 0 && (
          <div className="kiosk-quiz-progress mb-8" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="kiosk-quiz-progress__track">
              <div className="kiosk-quiz-progress__fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        )}

        {phase === "done" && (
          <div className="kiosk-quiz-card kiosk-quiz-card--result text-center kiosk-fade-up">
            <div className="text-6xl mb-4" aria-hidden="true">
              {score >= maxScore * 0.5 ? "🌊" : "💙"}
            </div>
            <h2 className="text-2xl md:text-3xl font-bold mb-2">{t("quiz.finalTitle")}</h2>
            <p className="text-lg mb-1">
              <strong>{score}</strong> / {maxScore} {t("quiz.points")}
            </p>
            <p className="text-base opacity-95 mb-8 max-w-xl mx-auto leading-relaxed">{finalizeMessage}</p>
            <button type="button" className="kiosk-quiz-primary-btn" onClick={replay}>
              {t("quiz.replay")}
            </button>
          </div>
        )}

        {phase !== "done" && current && (
          <div
            className={`kiosk-quiz-card relative overflow-hidden ${showShake ? "kiosk-quiz-shake" : ""} ${showPop ? "kiosk-quiz-pop" : ""}`}
          >
            {phase === "feedback" && (
              <div
                className={`kiosk-quiz-feedback-ribbon ${feedbackCorrect ? "is-ok" : "is-bad"}`}
                role="status"
              >
                <span className="text-3xl me-2" aria-hidden="true">
                  {feedbackCorrect ? "✓" : "✗"}
                </span>
                <span>{feedbackCorrect ? t("quiz.correct") : t("quiz.incorrect")}</span>
              </div>
            )}

            <h2 className="text-xl md:text-2xl font-semibold mb-8 leading-snug text-center">{current.stem}</h2>

            <div className="grid gap-3 md:gap-4">
              {current.options.map((label, oi) => (
                <button
                  key={oi}
                  type="button"
                  disabled={blocked || phase === "feedback"}
                  className={`kiosk-quiz-option ${phase === "feedback" ? "is-disabled" : ""}`}
                  onClick={() => void submitAnswer(oi)}
                >
                  <span className="kiosk-quiz-option__idx">{String.fromCharCode(65 + oi)}</span>
                  <span className="text-left flex-1">{label}</span>
                </button>
              ))}
            </div>

            {phase === "feedback" && explanation.trim() && (
              <p className="mt-8 text-center text-sm opacity-95 leading-relaxed border-t border-white/20 pt-6">
                {explanation}
              </p>
            )}
          </div>
        )}
      </div>

      <BottomBar cartelNumber={number} showBack onLangMenu={() => void openKioskLangDialog()} />
    </div>
  );
}
