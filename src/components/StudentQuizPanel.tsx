import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  FileText,
  Flame,
  Gift,
  GitBranch,
  HeartHandshake,
  Layers,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Users,
} from 'lucide-react';
import { CEFR_INFO } from '../data/osmangaziDataset';
import { QUIZ_QUESTIONS } from '../data/quizQuestions';
import { predictWithTree } from '../ml/decisionTree';
import { CHEST_REWARDS, generatePersonalReport } from '../ml/personalReport';
import {
  BinaryAnswer,
  CEFR_LEVELS,
  PredictionResult,
  StudentRecord,
  TrainedPlacementModel,
} from '../types/placement';
import { HeroIllustration } from './HeroIllustration';
import { LevelDonutCard } from './LevelDonutCard';

type QuizPhase = 'intro' | 'taking' | 'result';

interface StoredProgress {
  attempts: number;
  totalXp: number;
  bestCorrect: number;
  lastLevel: string | null;
}

const STORAGE_KEY = 'osmangazi_student_progress_v1';

const CONFETTI_PIECES = [
  { left: '7%', color: '#6841e7', delay: '0s' },
  { left: '16%', color: '#16b596', delay: '0.14s' },
  { left: '26%', color: '#f89035', delay: '0.06s' },
  { left: '38%', color: '#df4b82', delay: '0.2s' },
  { left: '50%', color: '#4e8df5', delay: '0.09s' },
  { left: '62%', color: '#8b70f8', delay: '0.18s' },
  { left: '74%', color: '#16b596', delay: '0.05s' },
  { left: '84%', color: '#f89035', delay: '0.22s' },
  { left: '92%', color: '#6841e7', delay: '0.11s' },
] as const;

function sanitizeNonNegativeInt(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(1_000_000, Math.floor(num));
}

function loadProgress(): StoredProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { attempts: 0, totalXp: 0, bestCorrect: 0, lastLevel: null };
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    const lvl =
      typeof parsed.lastLevel === 'string' &&
      (CEFR_LEVELS as readonly string[]).includes(parsed.lastLevel)
        ? parsed.lastLevel
        : null;
    return {
      attempts: sanitizeNonNegativeInt(parsed.attempts),
      totalXp: sanitizeNonNegativeInt(parsed.totalXp),
      bestCorrect: Math.min(QUIZ_QUESTIONS.length, sanitizeNonNegativeInt(parsed.bestCorrect)),
      lastLevel: lvl,
    };
  } catch {
    return { attempts: 0, totalXp: 0, bestCorrect: 0, lastLevel: null };
  }
}

function shuffleChestOrder(): number[] {
  const arr = [0, 1, 2];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function saveProgress(next: StoredProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Depolama kapalıysa sessizce yoksay
  }
}

interface StudentQuizPanelProps {
  model: TrainedPlacementModel;
  dataset: readonly StudentRecord[];
  onCompleteQuiz: (answers: BinaryAnswer[], prediction: PredictionResult) => void;
  onOpenCounselorMode: () => void;
  onInspectInTree: (prediction: PredictionResult) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function StudentQuizPanel({
  model,
  dataset,
  onCompleteQuiz,
  onOpenCounselorMode,
  onInspectInTree,
}: StudentQuizPanelProps) {
  const [phase, setPhase] = useState<QuizPhase>('intro');
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedOptions, setSelectedOptions] = useState<Array<number | null>>(() =>
    Array.from({ length: QUIZ_QUESTIONS.length }, () => null),
  );
  const [pickedChestIdx, setPickedChestIdx] = useState<number | null>(null);
  const [chestOrder, setChestOrder] = useState<number[]>([0, 1, 2]);
  const [showReview, setShowReview] = useState(false);
  const [copiedPromo, setCopiedPromo] = useState(false);
  const [progress, setProgress] = useState<StoredProgress>(() => loadProgress());

  const binaryAnswers: BinaryAnswer[] = useMemo(
    () =>
      QUIZ_QUESTIONS.map((q, idx) =>
        selectedOptions[idx] === q.correctIndex ? 1 : 0,
      ),
    [selectedOptions],
  );

  const prediction = useMemo(
    () => predictWithTree(model.root, binaryAnswers),
    [model.root, binaryAnswers],
  );

  const report = useMemo(
    () => generatePersonalReport(binaryAnswers, prediction.predictedLevel),
    [binaryAnswers, prediction.predictedLevel],
  );

  const answeredCount = selectedOptions.filter((v) => v !== null).length;

  useEffect(() => {
    if (phase === 'result' || phase === 'taking') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [phase]);

  function startQuiz() {
    setSelectedOptions(Array.from({ length: QUIZ_QUESTIONS.length }, () => null));
    setCurrentIdx(0);
    setPickedChestIdx(null);
    setShowReview(false);
    setCopiedPromo(false);
    setChestOrder(shuffleChestOrder());
    setPhase('taking');
  }

  function handleSelectOption(optIdx: number) {
    const next = [...selectedOptions];
    next[currentIdx] = optIdx;
    setSelectedOptions(next);
  }

  function finishQuiz() {
    const finalBinary: BinaryAnswer[] = QUIZ_QUESTIONS.map((q, idx) =>
      selectedOptions[idx] === q.correctIndex ? 1 : 0,
    );
    const finalPred = predictWithTree(model.root, finalBinary);
    const finalReport = generatePersonalReport(finalBinary, finalPred.predictedLevel);

    const updated: StoredProgress = {
      attempts: progress.attempts + 1,
      totalXp: progress.totalXp + finalReport.earnedXp,
      bestCorrect: Math.max(progress.bestCorrect, finalReport.correctCount),
      lastLevel: finalPred.predictedLevel,
    };
    setProgress(updated);
    saveProgress(updated);
    onCompleteQuiz(finalBinary, finalPred);
    setPhase('result');
  }

  function handleNextOrFinish() {
    if (currentIdx < QUIZ_QUESTIONS.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      finishQuiz();
    }
  }

  function pickChest(slotIndex: number) {
    if (pickedChestIdx !== null) return;
    setPickedChestIdx(slotIndex);
    const reward = CHEST_REWARDS[chestOrder[slotIndex]];
    const updated: StoredProgress = {
      ...progress,
      totalXp: progress.totalXp + reward.bonusXp,
    };
    setProgress(updated);
    saveProgress(updated);
  }

  async function copyCode(code: string) {
    let ok = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(code);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedPromo(true);
      setTimeout(() => setCopiedPromo(false), 2000);
    }
  }

  if (phase === 'intro') {
    const savedPct = Math.round((1 - model.evaluation.averageQuestionsAsked / 60) * 100);
    return (
      <div className="panel-inner">
        {/* Ferah Pastel Lavanta Hero */}
        <section className="hero-banner" aria-label="Osmangazi İngilizce Seviye Testi">
          <svg
            className="hero-waves"
            viewBox="0 0 1180 290"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M-20 210 C 210 130, 420 270, 690 165 C 900 85, 1050 175, 1210 110" />
            <path d="M-20 250 C 260 175, 480 290, 760 198 C 960 130, 1090 215, 1210 160" />
            <path d="M-20 155 C 180 90, 390 205, 640 110 C 860 28, 1020 118, 1210 55" />
          </svg>

          <div className="hero-copy">
            <span className="hero-eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              Yapay Zekâ Karar Ağacı Destekli
            </span>
            <h2>İngilizce Seviye Testi</h2>
            <p className="hero-lead">
              60 soruluk uzun sınavla vakit kaybetme — 15 akıllı soruda A1–C1 seviyeni keşfet,
              kişisel koç yorumunu al ve sınav sonu sürpriz ödül sandığını aç.
            </p>

            <div className="hero-features" aria-label="Sınav bilgileri">
              <span>
                <FileText size={16} aria-hidden="true" />
                15 soru
              </span>
              <i aria-hidden="true" />
              <span>
                <Clock3 size={16} aria-hidden="true" />
                2–4 dakika
              </span>
              <i aria-hidden="true" />
              <span>
                <Award size={16} aria-hidden="true" />
                A1 – C1
              </span>
              {progress.attempts > 0 && (
                <>
                  <i aria-hidden="true" />
                  <span className="hero-xp-inline">
                    <Flame size={15} aria-hidden="true" />
                    {progress.totalXp} XP
                    {progress.lastLevel ? ` · Son: ${progress.lastLevel}` : ''}
                  </span>
                </>
              )}
            </div>

            <div className="hero-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={startQuiz}>
                <Play size={17} aria-hidden="true" />
                <span>Kendini Test Et (15 Soru)</span>
              </button>
              <button
                type="button"
                className="btn btn-hero-secondary btn-lg"
                onClick={onOpenCounselorMode}
              >
                <Sliders size={16} aria-hidden="true" />
                <span>Danışman Hızlı Giriş</span>
              </button>
            </div>
          </div>

          <div className="hero-art">
            <HeroIllustration />
          </div>
        </section>

        {/* 3'lü Modern İstatistik Satırı (Pastel İkon + Sparkline) */}
        <section className="stat-row-3" aria-label="Osmangazi seviye tespit özeti">
          <article className="stat-card stat-purple">
            <span className="stat-tile" aria-hidden="true">
              <Users size={22} />
            </span>
            <div className="stat-content">
              <span className="stat-label">Toplam Öğrenci</span>
              <strong className="stat-value mono">{model.totalStudents}</strong>
            </div>
            <svg className="stat-spark" viewBox="0 0 96 40" aria-hidden="true">
              <defs>
                <linearGradient id="sparkPurple" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7650ed" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#7650ed" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M2 32 C16 29, 26 24, 38 25 C50 26, 60 14, 74 12 C84 10, 90 6, 94 4 L94 38 L2 38 Z"
                fill="url(#sparkPurple)"
              />
              <path
                d="M2 32 C16 29, 26 24, 38 25 C50 26, 60 14, 74 12 C84 10, 90 6, 94 4"
                fill="none"
                stroke="#7650ed"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </article>

          <article className="stat-card stat-mint">
            <span className="stat-tile" aria-hidden="true">
              <CheckCircle2 size={22} />
            </span>
            <div className="stat-content">
              <span className="stat-label">Uzun Sınav Uyuşması</span>
              <strong className="stat-value mono">
                %{(model.evaluation.withinOneAccuracy * 100).toFixed(0)}
                <small> (±1)</small>
              </strong>
            </div>
            <svg className="stat-spark" viewBox="0 0 96 40" aria-hidden="true">
              <defs>
                <linearGradient id="sparkMint" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#16b596" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#16b596" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M2 30 C18 28, 28 19, 44 20 C60 21, 70 11, 82 9 C88 8, 92 7, 94 5 L94 38 L2 38 Z"
                fill="url(#sparkMint)"
              />
              <path
                d="M2 30 C18 28, 28 19, 44 20 C60 21, 70 11, 82 9 C88 8, 92 7, 94 5"
                fill="none"
                stroke="#16b596"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </article>

          <article className="stat-card stat-peach">
            <span className="stat-tile" aria-hidden="true">
              <Layers size={22} />
            </span>
            <div className="stat-content">
              <span className="stat-label">Soru Tasarrufu</span>
              <strong className="stat-value mono">
                %{savedPct}
                <small> ({model.evaluation.averageQuestionsAsked.toFixed(1)}/60)</small>
              </strong>
            </div>
            <svg className="stat-spark" viewBox="0 0 96 40" aria-hidden="true">
              <defs>
                <linearGradient id="sparkPeach" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f89035" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#f89035" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M2 28 C16 25, 28 28, 42 20 C56 12, 70 16, 82 9 C88 7, 92 6, 94 5 L94 38 L2 38 Z"
                fill="url(#sparkPeach)"
              />
              <path
                d="M2 28 C16 25, 28 28, 42 20 C56 12, 70 16, 82 9 C88 7, 92 6, 94 5"
                fill="none"
                stroke="#f89035"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </article>
        </section>

        {/* Alt Bölüm: Sınav Akışı & Beceriler + Seviye Dağılımı Halka Grafiği */}
        <div className="landing-split">
          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Sınav Nasıl İşliyor?</h3>
                <p className="card-subtitle">
                  Dikkat dağıtmayan sınav deneyimi, gerçek karar ağacı tahmini ve sınav sonu sürpriz ödül.
                </p>
              </div>
              <span className="pill pill-accent mono">
                Birebir: %{(model.evaluation.exactAccuracy * 100).toFixed(1)}
              </span>
            </div>

            <ol className="steps-clean">
              <li>
                <span className="step-num">1</span>
                <div>
                  <strong>Odaklı 15 Çoktan Seçmeli Soru</strong>
                  <p>
                    Sınav içinde dikkat dağıtan hiçbir bildirim yok; A1 başlangıçtan C1 ileri düzeye
                    kademeli ilerlersin.
                  </p>
                </div>
              </li>
              <li>
                <span className="step-num">2</span>
                <div>
                  <strong>Karar Ağacı (CART) ile Seviye Tahmini</strong>
                  <p>
                    Yanıtların 260 öğrencilik uzun sınav verisiyle eğitilen ağaçtan ve tutarlılık
                    kontrolünden geçer.
                  </p>
                </div>
              </li>
              <li>
                <span className="step-num">3</span>
                <div>
                  <strong>3 Cümlelik Kişisel Koç Raporu &amp; Ödül Sandığı</strong>
                  <p>
                    Sonuçta doğru ve eksik konularına özel dostane bir yorum alır, 3 sürpriz
                    sandıktan birini açarsın.
                  </p>
                </div>
              </li>
            </ol>

            <div className="skill-chips-row" aria-label="Ölçülen 4 temel beceri">
              <div className="skill-mini">
                <strong>Dilbilgisi</strong>
                <span>Zamanlar, koşullar, devrik yapı</span>
              </div>
              <div className="skill-mini">
                <strong>Kelime</strong>
                <span>Günlük ve bağlam içi seçimler</span>
              </div>
              <div className="skill-mini">
                <strong>Okuma</strong>
                <span>Ana fikir ve metin çıkarımı</span>
              </div>
              <div className="skill-mini">
                <strong>Kullanım</strong>
                <span>Doğal diyalog ve akademik üslup</span>
              </div>
            </div>
          </section>

          <LevelDonutCard
            dataset={dataset}
            title="Seviye Dağılımı"
            subtitle="Kayıtlı öğrencilerin 60 soruluk sınav profili"
          />
        </div>
      </div>
    );
  }

  if (phase === 'taking') {
    const q = QUIZ_QUESTIONS[currentIdx];
    const selected = selectedOptions[currentIdx];
    const isLast = currentIdx === QUIZ_QUESTIONS.length - 1;

    return (
      <div className="panel-inner">
        <section className="exam-card" aria-label="15 soruluk İngilizce seviye sınavı">
          <div className="exam-top">
            <span className="exam-counter">
              Soru {currentIdx + 1} / {QUIZ_QUESTIONS.length}
            </span>
            <div className="toolbar">
              <span className="pill">{q.skill}</span>
              <span className="pill mono">{answeredCount} yanıtlandı</span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setPhase('intro')}
              >
                Çık
              </button>
            </div>
          </div>

          {/* 15 Segmentli Modern Mor İlerleme Şeridi */}
          <div
            className="seg-progress"
            role="progressbar"
            aria-valuenow={currentIdx + 1}
            aria-valuemin={1}
            aria-valuemax={QUIZ_QUESTIONS.length}
            aria-label="Sınav ilerlemesi"
          >
            {QUIZ_QUESTIONS.map((item, idx) => {
              const stateCls =
                idx === currentIdx
                  ? 'is-active'
                  : selectedOptions[idx] !== null || idx < currentIdx
                    ? 'is-done'
                    : '';
              return <i key={item.code} className={stateCls} />;
            })}
          </div>

          <h2 className="exam-stem">{q.prompt}</h2>

          <div className="exam-options" role="group" aria-label={`Soru ${currentIdx + 1} şıkları`}>
            {q.options.map((opt, optIdx) => {
              const isSelected = selected === optIdx;
              return (
                <button
                  key={opt}
                  type="button"
                  className="option-tile"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectOption(optIdx)}
                >
                  <span className="option-letter">{OPTION_LETTERS[optIdx]}</span>
                  <span className="option-text">{opt}</span>
                  <Check size={18} className="option-check" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="exam-footer">
            <button
              type="button"
              className="btn"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              <span>Önceki</span>
            </button>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={selected === null}
              onClick={handleNextOrFinish}
            >
              <span>{isLast ? 'Sınavı Bitir ve Sonucu Gör' : 'Sonraki Soru'}</span>
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    );
  }

  // RESULT PHASE — Ferah Kutlama, 3 Cümlelik Kişisel Koç Raporu ve Sürpriz Ödül Sandıkları
  const info = CEFR_INFO[prediction.predictedLevel];
  const wonReward = pickedChestIdx !== null ? CHEST_REWARDS[chestOrder[pickedChestIdx]] : null;

  return (
    <div className="panel-inner">
      <section className="result-banner">
        <div className="confetti-layer" aria-hidden="true">
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              className="confetti-piece"
              style={{
                left: piece.left,
                backgroundColor: piece.color,
                animationDelay: piece.delay,
              }}
            />
          ))}
        </div>

        <div className="result-banner-inner">
          <div className="result-hero-left">
            <span className={`cefr-badge cefr-badge-lg cefr-${prediction.predictedLevel}`}>
              {prediction.predictedLevel}
            </span>
            <div>
              <div className="result-chips">
                <span className="pill pill-accent">
                  <Award size={14} aria-hidden="true" />
                  {report.badgeTitle}
                </span>
                <span className="pill pill-mint mono">
                  +{report.earnedXp + (wonReward ? wonReward.bonusXp : 0)} XP
                </span>
                <span className="pill mono">
                  {report.correctCount} / {report.totalCount} Doğru
                </span>
              </div>
              <h2>{report.headline}</h2>
              <p className="result-meta">
                Önerilen Sınıf: <strong>{info.recommendedGroup}</strong> ({info.weeklyHours}) ·
                Model Güveni:{' '}
                <strong className="mono">%{(prediction.confidence * 100).toFixed(0)}</strong>
              </p>
            </div>
          </div>

          <div className="toolbar">
            <button type="button" className="btn btn-primary" onClick={startQuiz}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>Tekrar Çöz</span>
            </button>
            <button
              type="button"
              className="btn btn-hero-secondary"
              onClick={() => onInspectInTree(prediction)}
            >
              <GitBranch size={15} aria-hidden="true" />
              <span>Karar Ağacında Gör</span>
            </button>
          </div>
        </div>
      </section>

      {/* Kişiselleştirilmiş En Fazla 3 Cümlelik Dostane Sonuç Raporu */}
      <section className="coach-message-card" aria-label="Kişiselleştirilmiş seviye değerlendirmesi">
        <div className="toolbar" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <span className="coach-icon-tile" aria-hidden="true">
              <HeartHandshake size={19} />
            </span>
            <h3 style={{ fontSize: '1.08rem' }}>Osmangazi Koçundan Sana Özel Değerlendirme</h3>
          </div>
          <span className={`cefr-badge cefr-${prediction.predictedLevel}`}>{info.title}</span>
        </div>
        <p className="coach-message-text">{report.message}</p>
        {prediction.guardrailNote && (
          <p className="coach-guardrail">
            <strong>Tutarlılık Notu:</strong> {prediction.guardrailNote}
          </p>
        )}
      </section>

      {/* Sınav Sonu Sürpriz Ödül Sandığı */}
      <section className="card" aria-label="Sınav sonu sürpriz ödül sandığı">
        <div className="card-header">
          <div>
            <h3 className="card-title">Sınavını Tamamladın — Sürpriz Ödül Sandığını Seç!</h3>
            <p className="card-subtitle" aria-live="polite">
              {pickedChestIdx === null
                ? '3 kapalı sandıktan birini aç; Osmangazi Dil Kursu sürprizini ve bonus XP puanını kap!'
                : `Tebrikler! "${wonReward?.title ?? ''}" ödülünü kazandın; kodu danışmanımıza göstererek hemen kullanabilirsin.`}
            </p>
          </div>
          {wonReward && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => copyCode(wonReward.promoCode)}
            >
              {copiedPromo ? (
                <Check size={15} aria-hidden="true" />
              ) : (
                <Copy size={15} aria-hidden="true" />
              )}
              <span className="mono">{copiedPromo ? 'Kod Kopyalandı!' : wonReward.promoCode}</span>
            </button>
          )}
        </div>

        <div className="chest-grid">
          {[0, 1, 2].map((slotIdx) => {
            const reward = CHEST_REWARDS[chestOrder[slotIdx]];
            const revealed = pickedChestIdx !== null;
            const isWinner = pickedChestIdx === slotIdx;

            return (
              <button
                key={slotIdx}
                type="button"
                className={`chest-card ${revealed ? (isWinner ? 'is-winner' : 'is-other') : ''}`}
                disabled={revealed}
                onClick={() => pickChest(slotIdx)}
              >
                <span className="chest-icon" aria-hidden="true">
                  <Gift size={24} />
                </span>
                {!revealed ? (
                  <>
                    <strong style={{ fontSize: '0.98rem' }}>Sürpriz Sandık #{slotIdx + 1}</strong>
                    <span className="chest-sub">Açmak için dokun</span>
                  </>
                ) : (
                  <>
                    <span className={`pill ${isWinner ? 'pill-mint' : ''}`}>
                      {isWinner ? `Kazandın · +${reward.bonusXp} XP` : 'Diğer Sandıktaydı'}
                    </span>
                    <strong style={{ fontSize: '0.96rem' }}>{reward.title}</strong>
                    <span className="chest-sub">{reward.description}</span>
                    {isWinner && <span className="pill pill-accent mono">{reward.promoCode}</span>}
                  </>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Beceri Dağılımı + Karar Ağacı Güven Özeti */}
      <div className="two-col-grid">
        <div className="card">
          <h3 className="card-title" style={{ marginBlockEnd: '0.9rem' }}>
            Beceri Karnen
          </h3>
          <div className="skill-grid">
            {report.skillBreakdown.map((item) => (
              <div key={item.skill} className="skill-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                  <strong>{item.skill}</strong>
                  <span className="mono">
                    {item.correct}/{item.total}
                  </span>
                </div>
                <div className="bar-track" aria-hidden="true">
                  <div className="bar-fill" style={{ width: `${item.pct}%` }} />
                </div>
                <span className="kpi-hint mono">%{item.pct} başarı</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBlockEnd: '0.9rem' }}>
            Seviye Olasılık Dağılımı ({prediction.questionsUsedCount} Kritik Soru)
          </h3>
          <div className="dist-bars">
            {CEFR_LEVELS.map((lvl) => {
              const count = prediction.distribution[lvl];
              const pct =
                prediction.leafSampleCount > 0 ? (count / prediction.leafSampleCount) * 100 : 0;
              return (
                <div key={lvl} className="dist-row">
                  <span className={`cefr-badge cefr-${lvl}`}>{lvl}</span>
                  <div className="bar-track" aria-hidden="true">
                    <div className="bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="mono" style={{ textAlign: 'end', color: 'var(--text-muted)' }}>
                    %{pct.toFixed(0)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* İsteğe Bağlı Soru Bazlı Cevap Anahtarı */}
      <div className="card">
        <div className="toolbar" style={{ justifyContent: 'space-between' }}>
          <div>
            <h3 className="card-title">Soru Bazlı Yanıt Analizi</h3>
            <p className="card-subtitle">
              Hangi sorularda doğru yaptığını ve yanlışların kısa Türkçe açıklamasını incele.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShowReview((prev) => !prev)}
          >
            {showReview ? 'Listeyi Gizle' : '15 Sorunun Çözümünü Aç'}
          </button>
        </div>

        {showReview && (
          <div className="review-list">
            {QUIZ_QUESTIONS.map((q, idx) => {
              const chosen = selectedOptions[idx];
              const isOk = chosen === q.correctIndex;
              return (
                <div key={q.code} className={`review-row ${isOk ? 'ok' : 'miss'}`}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <strong>
                      <span className="mono">{q.code}</span> · {q.prompt}
                    </strong>
                    <span className={`pill ${isOk ? 'pill-mint' : 'pill-amber'}`}>
                      {isOk ? 'Doğru' : `Doğru cevap: ${q.options[q.correctIndex]}`}
                    </span>
                  </div>
                  <p style={{ margin: '0.35rem 0 0', color: 'var(--text-secondary)' }}>
                    {q.explanationTr}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
