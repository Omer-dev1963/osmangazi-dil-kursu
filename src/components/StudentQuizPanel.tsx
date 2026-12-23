import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flame,
  Gift,
  GitBranch,
  HeartHandshake,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { CEFR_INFO } from '../data/osmangaziDataset';
import { QUIZ_QUESTIONS } from '../data/quizQuestions';
import { predictWithTree } from '../ml/decisionTree';
import { CHEST_REWARDS, generatePersonalReport } from '../ml/personalReport';
import {
  BinaryAnswer,
  CEFR_LEVELS,
  PredictionResult,
  TrainedPlacementModel,
} from '../types/placement';

type QuizPhase = 'intro' | 'taking' | 'result';

interface StoredProgress {
  attempts: number;
  totalXp: number;
  bestCorrect: number;
  lastLevel: string | null;
}

const STORAGE_KEY = 'osmangazi_student_progress_v1';

const CONFETTI_PIECES = [
  { left: '6%', color: '#fbbf24', delay: '0s' },
  { left: '14%', color: '#34d399', delay: '0.15s' },
  { left: '24%', color: '#f472b6', delay: '0.05s' },
  { left: '34%', color: '#60a5fa', delay: '0.22s' },
  { left: '46%', color: '#fbbf24', delay: '0.1s' },
  { left: '58%', color: '#a78bfa', delay: '0.18s' },
  { left: '69%', color: '#34d399', delay: '0.07s' },
  { left: '79%', color: '#fb923c', delay: '0.25s' },
  { left: '89%', color: '#fde047', delay: '0.12s' },
  { left: '95%', color: '#38bdf8', delay: '0.2s' },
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
  onCompleteQuiz: (answers: BinaryAnswer[], prediction: PredictionResult) => void;
  onOpenCounselorMode: () => void;
  onInspectInTree: (prediction: PredictionResult) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function StudentQuizPanel({
  model,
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
    if (phase === 'result') {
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
    return (
      <div className="panel-inner">
        <section className="hero-welcome">
          <span className="hero-chip" style={{ marginBlockEnd: '0.75rem' }}>
            <Sparkles size={15} aria-hidden="true" />
            Osmangazi Dil Kursu · Yapay Zekâ Seviye Testi
          </span>
          <h2>60 Soruyla Vakit Kaybetme — 15 Soruda İngilizce Seviyeni Keşfet!</h2>
          <p style={{ margin: '0.65rem 0 0', fontSize: '0.98rem' }}>
            Gerçek 15 çoktan seçmeli soruyu çöz; Karar Ağacı (Decision Tree) modelimiz A1–C1
            seviyeni anında belirlesin, sana özel 3 cümlelik değerlendirme raporunu ve sınav sonu{' '}
            <strong>sürpriz ödül sandığını</strong> aç!
          </p>

          <div className="hero-stats-row">
            <span className="hero-chip">
              <Zap size={15} aria-hidden="true" />
              Yaklaşık 2 Dakika
            </span>
            <span className="hero-chip">
              <Trophy size={15} aria-hidden="true" />
              %{(model.evaluation.withinOneAccuracy * 100).toFixed(1)} Uzun Sınav Uyuşması
            </span>
            <span className="hero-chip">
              <Gift size={15} aria-hidden="true" />
              Sınav Sonu Sürpriz Ödül Sandığı
            </span>
            {progress.attempts > 0 && (
              <span className="hero-chip">
                <Flame size={15} aria-hidden="true" />
                {progress.totalXp} XP · {progress.attempts} Deneme
                {progress.lastLevel ? ` · Son: ${progress.lastLevel}` : ''}
              </span>
            )}
          </div>

          <div className="toolbar" style={{ gap: '0.75rem' }}>
            <button type="button" className="btn-chunky" onClick={startQuiz}>
              <Play size={18} aria-hidden="true" />
              <span>Kendini Test Et (15 Soru)</span>
            </button>
            <button
              type="button"
              className="btn-chunky-ghost"
              onClick={onOpenCounselorMode}
            >
              <span>Danışman Hızlı Girişine Geç</span>
            </button>
          </div>
        </section>

        <div className="two-col-grid">
          <div className="card">
            <h3 className="card-title" style={{ marginBlockEnd: '0.45rem' }}>
              Sınav Nasıl İşliyor?
            </h3>
            <ol className="path-list">
              <li className="path-step">
                <span>
                  <strong>1. Sade ve Odaklı 15 Soru:</strong> Sınav sırasında dikkat dağıtan hiçbir
                  uyarı yok; sadece soruna odaklan.
                </span>
              </li>
              <li className="path-step">
                <span>
                  <strong>2. Gerçek Karar Ağacı Tahmini:</strong> Yanıtların 260 öğrencilik uzun
                  sınav verisiyle eğitilmiş CART ağacından geçer.
                </span>
              </li>
              <li className="path-step">
                <span>
                  <strong>3. Kişisel Rapor &amp; Sürpriz Sandık:</strong> Sonuçta sana özel 3
                  cümlelik koç yorumunu al ve 3 ödül sandığından birini seç!
                </span>
              </li>
            </ol>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBlockEnd: '0.45rem' }}>
              Ölçülen 4 Temel Beceri
            </h3>
            <p className="card-subtitle" style={{ marginBlockEnd: '0.75rem' }}>
              A1 Başlangıç seviyesinden C1 Akademik seviyeye kadar kademeli sorular:
            </p>
            <div className="skill-grid">
              <div className="skill-box">
                <strong>Dilbilgisi</strong>
                <span className="kpi-hint">Zamanlar, koşullar, devrik yapı</span>
              </div>
              <div className="skill-box">
                <strong>Kelime</strong>
                <span className="kpi-hint">Günlük ve bağlam içi seçimler</span>
              </div>
              <div className="skill-box">
                <strong>Okuma</strong>
                <span className="kpi-hint">Ana fikir ve metin çıkarımı</span>
              </div>
              <div className="skill-box">
                <strong>Kullanım</strong>
                <span className="kpi-hint">Doğal diyalog ve akademik üslup</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'taking') {
    const q = QUIZ_QUESTIONS[currentIdx];
    const selected = selectedOptions[currentIdx];
    const progressPct = ((currentIdx + 1) / QUIZ_QUESTIONS.length) * 100;
    const isLast = currentIdx === QUIZ_QUESTIONS.length - 1;

    return (
      <div className="panel-inner">
        <section className="exam-card" aria-label="15 soruluk İngilizce seviye sınavı">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            <div className="toolbar" style={{ justifyContent: 'space-between' }}>
              <span className="pill pill-accent mono">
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
            <div
              className="exam-progress-bar"
              role="progressbar"
              aria-valuenow={currentIdx + 1}
              aria-valuemin={1}
              aria-valuemax={QUIZ_QUESTIONS.length}
              aria-label="Sınav ilerlemesi"
            >
              <div className="exam-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <div className="exam-question-box">{q.prompt}</div>

          <div className="exam-options" role="group" aria-label={`Soru ${currentIdx + 1} şıkları`}>
            {q.options.map((opt, optIdx) => (
              <button
                key={opt}
                type="button"
                className="option-tile"
                aria-pressed={selected === optIdx}
                onClick={() => handleSelectOption(optIdx)}
              >
                <span className="option-letter">{OPTION_LETTERS[optIdx]}</span>
                <span>{opt}</span>
              </button>
            ))}
          </div>

          <div className="toolbar" style={{ justifyContent: 'space-between', marginBlockStart: '0.25rem' }}>
            <button
              type="button"
              className="btn"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              <span>Önceki Soru</span>
            </button>

            <button
              type="button"
              className={`btn-chunky ${isLast ? '' : 'btn-chunky-teal'}`}
              disabled={selected === null}
              onClick={handleNextOrFinish}
            >
              <span>{isLast ? 'Sınavı Bitir ve Sonucu Gör' : 'Sonraki Soru'}</span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    );
  }

  // RESULT PHASE — Post-Exam Celebration, 3-Sentence Personal Coach Report & Mystery Reward Chests!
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

        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <span className={`cefr-badge cefr-badge-lg cefr-${prediction.predictedLevel}`}>
              {prediction.predictedLevel}
            </span>
            <div>
              <div className="hero-stats-row" style={{ margin: '0 0 0.35rem' }}>
                <span className="hero-chip">
                  <Award size={14} aria-hidden="true" />
                  {report.badgeTitle}
                </span>
                <span className="hero-chip mono">
                  +{report.earnedXp + (wonReward ? wonReward.bonusXp : 0)} XP
                </span>
                <span className="hero-chip mono">
                  {report.correctCount} / {report.totalCount} Doğru
                </span>
              </div>
              <h2>{report.headline}</h2>
              <p style={{ margin: '0.2rem 0 0', opacity: 0.92, fontSize: '0.94rem' }}>
                Önerilen Sınıf: <strong>{info.recommendedGroup}</strong> ({info.weeklyHours}) ·
                Model Güveni: <strong className="mono">%{(prediction.confidence * 100).toFixed(0)}</strong>
              </p>
            </div>
          </div>

          <div className="toolbar">
            <button type="button" className="btn-chunky" onClick={startQuiz}>
              <RotateCcw size={16} aria-hidden="true" />
              <span>Tekrar Çöz</span>
            </button>
            <button
              type="button"
              className="btn-chunky-ghost"
              onClick={() => onInspectInTree(prediction)}
            >
              <GitBranch size={16} aria-hidden="true" />
              <span>Karar Ağacında Gör</span>
            </button>
          </div>
        </div>
      </section>

      {/* Kişiselleştirilmiş En Fazla 3 Cümlelik Dostane Sonuç Raporu */}
      <section className="coach-message-card" aria-label="Kişiselleştirilmiş seviye değerlendirmesi">
        <div className="toolbar" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <HeartHandshake size={20} color="#b85d19" aria-hidden="true" />
            <h3 style={{ fontSize: '1.08rem' }}>Osmangazi Koçundan Sana Özel Değerlendirme</h3>
          </div>
          <span className="pill pill-amber mono">{info.title}</span>
        </div>
        <p className="coach-message-text">{report.message}</p>
        {prediction.guardrailNote && (
          <p style={{ margin: '0.6rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <strong>Tutarlılık Notu:</strong> {prediction.guardrailNote}
          </p>
        )}
      </section>

      {/* Sınav Sonu Sürpriz Ödül Sandığı (Duolingo-Tarzı Ödül Mekaniği) */}
      <section className="card" aria-label="Sınav sonu sürpriz ödül sandığı">
        <div className="card-header">
          <div>
            <h3 className="card-title">Sınavını Tamamladın — Sürpriz Ödül Sandığını Aç!</h3>
            <p className="card-subtitle" aria-live="polite">
              {pickedChestIdx === null
                ? '3 kapalı sandıktan birini seç; Osmangazi Dil Kursu sürprizini ve bonus XP puanını kap!'
                : `Tebrikler! "${wonReward?.title ?? ''}" ödülünü kazandın; kodu danışmanımıza göstererek hemen kullanabilirsin.`}
            </p>
          </div>
          {wonReward && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => copyCode(wonReward.promoCode)}
            >
              {copiedPromo ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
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
                <Gift size={28} aria-hidden="true" />
                {!revealed ? (
                  <>
                    <strong style={{ fontSize: '1rem' }}>Sürpriz Sandık #{slotIdx + 1}</strong>
                    <span style={{ fontSize: '0.82rem' }}>Açmak için dokun!</span>
                  </>
                ) : (
                  <>
                    <span className={`pill ${isWinner ? 'pill-accent' : ''}`}>
                      {isWinner ? `Kazandın · +${reward.bonusXp} XP` : 'Diğer Sandıktaydı'}
                    </span>
                    <strong style={{ fontSize: '0.96rem' }}>{reward.title}</strong>
                    <span style={{ fontSize: '0.8rem' }}>{reward.description}</span>
                    {isWinner && <span className="pill mono">{reward.promoCode}</span>}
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
          <h3 className="card-title" style={{ marginBlockEnd: '0.8rem' }}>
            Beceri Karnen
          </h3>
          <div className="skill-grid">
            {report.skillBreakdown.map((item) => (
              <div key={item.skill} className="skill-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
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
          <h3 className="card-title" style={{ marginBlockEnd: '0.8rem' }}>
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong>
                      <span className="mono">{q.code}</span> · {q.prompt}
                    </strong>
                    <span className={`pill ${isOk ? 'pill-accent' : 'pill-amber'}`}>
                      {isOk ? 'Doğru' : `Doğru cevap: ${q.options[q.correctIndex]}`}
                    </span>
                  </div>
                  <p style={{ margin: '0.3rem 0 0', color: 'var(--text-secondary)' }}>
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
