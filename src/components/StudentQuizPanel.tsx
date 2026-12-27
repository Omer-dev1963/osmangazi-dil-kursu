import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  FileText,
  Flame,
  Gift,
  GitBranch,
  HeartHandshake,
  Layers,
  Play,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import heroLondonImg from '../assets/hero-london-english.jpg';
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
import { EnglishPreviewCard } from './EnglishPreviewCard';
import { LevelDonutCard } from './LevelDonutCard';

type QuizPhase = 'intro' | 'taking' | 'result';

interface StoredProgress {
  attempts: number;
  totalXp: number;
  bestCorrect: number;
  lastLevel: string | null;
}

interface DraftState {
  currentIdx: number;
  selectedOptions: Array<number | null>;
}

const STORAGE_KEY = 'osmangazi_student_progress_v1';
const DRAFT_STORAGE_KEY = 'osmangazi_quiz_draft_v1';

const CONFETTI_PIECES = [
  { left: '6%', color: '#7c5cff', delay: '0s' },
  { left: '16%', color: '#22d3ee', delay: '0.14s' },
  { left: '26%', color: '#10b981', delay: '0.06s' },
  { left: '38%', color: '#f59e0b', delay: '0.2s' },
  { left: '50%', color: '#f472b6', delay: '0.09s' },
  { left: '62%', color: '#a78bfa', delay: '0.18s' },
  { left: '74%', color: '#22d3ee', delay: '0.05s' },
  { left: '84%', color: '#10b981', delay: '0.22s' },
  { left: '93%', color: '#7c5cff', delay: '0.11s' },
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

function loadDraft(): DraftState | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DraftState>;
    if (!Array.isArray(parsed.selectedOptions) || parsed.selectedOptions.length !== QUIZ_QUESTIONS.length) {
      return null;
    }
    const cleanOptions = parsed.selectedOptions.map((v) =>
      typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 3 ? v : null,
    );
    const hasAny = cleanOptions.some((v) => v !== null);
    if (!hasAny) return null;
    const idx =
      typeof parsed.currentIdx === 'number' &&
      Number.isInteger(parsed.currentIdx) &&
      parsed.currentIdx >= 0 &&
      parsed.currentIdx < QUIZ_QUESTIONS.length
        ? parsed.currentIdx
        : 0;
    return { currentIdx: idx, selectedOptions: cleanOptions };
  } catch {
    return null;
  }
}

function saveDraft(draft: DraftState | null): void {
  try {
    if (!draft) sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    else sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Depolama kapalıysa sessizce yoksay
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
  onOpenStudentReport: () => void;
  onOpenPrograms: () => void;
  onInspectInTree: (prediction: PredictionResult) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function StudentQuizPanel({
  model,
  dataset,
  onCompleteQuiz,
  onOpenStudentReport,
  onOpenPrograms,
  onInspectInTree,
}: StudentQuizPanelProps) {
  const [savedDraft] = useState<DraftState | null>(() => loadDraft());
  const [phase, setPhase] = useState<QuizPhase>('intro');
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedOptions, setSelectedOptions] = useState<Array<number | null>>(() =>
    Array.from({ length: QUIZ_QUESTIONS.length }, () => null),
  );
  const [pickedChestIdx, setPickedChestIdx] = useState<number | null>(null);
  const [chestOrder, setChestOrder] = useState<number[]>([0, 1, 2]);
  const [showReview, setShowReview] = useState(false);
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

  // Yarım kalan sınavı oturum içinde sakla
  useEffect(() => {
    if (phase === 'taking' && answeredCount > 0) {
      saveDraft({ currentIdx, selectedOptions });
    }
  }, [phase, currentIdx, selectedOptions, answeredCount]);

  function startQuiz() {
    saveDraft(null);
    setSelectedOptions(Array.from({ length: QUIZ_QUESTIONS.length }, () => null));
    setCurrentIdx(0);
    setPickedChestIdx(null);
    setShowReview(false);
    setChestOrder(shuffleChestOrder());
    setPhase('taking');
  }

  function resumeDraft() {
    if (!savedDraft) {
      startQuiz();
      return;
    }
    setSelectedOptions([...savedDraft.selectedOptions]);
    setCurrentIdx(savedDraft.currentIdx);
    setPickedChestIdx(null);
    setShowReview(false);
    setChestOrder(shuffleChestOrder());
    setPhase('taking');
  }

  const handleSelectOption = useCallback((optIdx: number) => {
    setSelectedOptions((prev) => {
      const next = [...prev];
      next[currentIdx] = optIdx;
      return next;
    });
  }, [currentIdx]);

  const finishQuiz = useCallback(() => {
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
    saveDraft(null);
    onCompleteQuiz(finalBinary, finalPred);
    setPhase('result');
  }, [selectedOptions, model.root, progress, onCompleteQuiz]);

  const handleNextOrFinish = useCallback(() => {
    if (selectedOptions[currentIdx] === null) return;
    if (currentIdx < QUIZ_QUESTIONS.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      finishQuiz();
    }
  }, [selectedOptions, currentIdx, finishQuiz]);

  // Sınav sırasında klavye kısayolları: A/B/C/D veya 1-4 ile şık seç, Enter ile ilerle
  useEffect(() => {
    if (phase !== 'taking') return;
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const key = e.key.toUpperCase();
      if (key === '1' || key === 'A') handleSelectOption(0);
      else if (key === '2' || key === 'B') handleSelectOption(1);
      else if (key === '3' || key === 'C') handleSelectOption(2);
      else if (key === '4' || key === 'D') handleSelectOption(3);
      else if (e.key === 'Enter' && selectedOptions[currentIdx] !== null) {
        e.preventDefault();
        handleNextOrFinish();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, currentIdx, selectedOptions, handleSelectOption, handleNextOrFinish]);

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

  if (phase === 'intro') {
    const draftAnswered = savedDraft
      ? savedDraft.selectedOptions.filter((v) => v !== null).length
      : 0;

    return (
      <div className="panel-inner">
        {/* Koyu Gece Mavisi + Londra/İngilizce 3D İllüstrasyonlu Öğrenci Hero */}
        <section className="hero-banner" aria-label="Osmangazi İngilizce Seviye Testi">
          <div className="hero-glow hero-glow-violet" aria-hidden="true" />
          <div className="hero-glow hero-glow-cyan" aria-hidden="true" />

          <div className="hero-copy">
            <span className="hero-eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              CEFR A1–C1 · Osmangazi Dil Kursu Akademi
            </span>
            <h2>
              İngilizce Seviyeni <span className="text-gradient">15 Akıllı Soruda</span> Keşfet
            </h2>
            <p className="hero-lead">
              60 soruluk yorucu sınavlarla vakit kaybetme — A1 başlangıçtan C1 ileri düzeye kadar
              seçilmiş 15 soruda İngilizce seviyeni hemen öğren, dijital CEFR belgeni ve konu bazlı
              kişisel karneni al.
            </p>

            <div className="hero-features" aria-label="Sınav özellikleri">
              <span className="hero-meta-chip">
                <FileText size={15} aria-hidden="true" />
                15 Soru
              </span>
              <span className="hero-meta-chip">
                <Clock3 size={15} aria-hidden="true" />
                2–4 Dakika
              </span>
              <span className="hero-meta-chip">
                <ShieldCheck size={15} aria-hidden="true" />
                Kayıt Gerekmez
              </span>
              {progress.attempts > 0 && (
                <span className="hero-meta-chip hero-meta-xp">
                  <Flame size={15} aria-hidden="true" />
                  {progress.totalXp} XP
                  {progress.lastLevel ? ` · Son: ${progress.lastLevel}` : ''}
                </span>
              )}
            </div>

            <div className="hero-actions">
              <button type="button" className="btn btn-primary btn-lg btn-glow" onClick={startQuiz}>
                <Play size={17} aria-hidden="true" />
                <span>Kendini Test Et — Hemen Başla</span>
              </button>
              {draftAnswered > 0 && (
                <button
                  type="button"
                  className="btn btn-hero-secondary btn-lg"
                  onClick={resumeDraft}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>Kaldığın Yerden Devam ({draftAnswered}/15)</span>
                </button>
              )}
              <button
                type="button"
                className="btn btn-hero-secondary btn-lg"
                onClick={onOpenPrograms}
              >
                <BookOpen size={16} aria-hidden="true" />
                <span>Eğitim Programlarını İncele</span>
              </button>
            </div>
          </div>

          <div className="hero-art">
            <div className="hero-visual-frame">
              <img
                src={heroLondonImg}
                alt="Açık İngilizce kitaptan yükselen Londra silüeti, ses dalgaları ve kulaklık illüstrasyonu"
                className="hero-photo"
                width={960}
                height={720}
                decoding="async"
                fetchPriority="high"
              />
              <div className="hero-float-badge badge-top" aria-hidden="true">
                <span className="pulse-dot" />
                <span>EN · CEFR Standard</span>
              </div>
              <div className="hero-float-badge badge-bottom" aria-hidden="true">
                <Award size={15} />
                <span>A1 → C1 Dijital Belge</span>
              </div>
            </div>
          </div>
        </section>

        {/* Öğrenci Güven Şeridi (Teknik jargondan tamamen arındırılmış) */}
        <div className="trust-strip" aria-label="Akademi güvenceleri">
          <span>
            <ShieldCheck size={15} aria-hidden="true" />
            Avrupa Ortak Dil Çerçevesi (CEFR A1–C1)
          </span>
          <span>
            <CheckCircle2 size={15} aria-hidden="true" />
            Ücretsiz &amp; Kayıtsız Seviye Ölçümü
          </span>
          <span>
            <ClipboardCheck size={15} aria-hidden="true" />
            Konu Bazlı Eksik Analizi
          </span>
          <span>
            <Award size={15} aria-hidden="true" />
            Yazdırılabilir Dijital Seviye Belgesi
          </span>
        </div>

        {/* Canlı İngilizce & Telaffuz Önizlemesi */}
        <EnglishPreviewCard />

        {/* 3'lü Öğrenci Odaklı Özet Satırı */}
        <section className="stat-row-3" aria-label="Osmangazi seviye tespit özellikleri">
          <article className="stat-card stat-purple">
            <span className="stat-tile" aria-hidden="true">
              <Users size={22} />
            </span>
            <div className="stat-content">
              <span className="stat-label">Kayıtlı Öğrenci Profili</span>
              <strong className="stat-value mono">{dataset.length}</strong>
            </div>
            <svg className="stat-spark" viewBox="0 0 96 40" aria-hidden="true">
              <defs>
                <linearGradient id="sparkPurpleDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#9b82ff" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#9b82ff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M2 32 C16 29, 26 24, 38 25 C50 26, 60 14, 74 12 C84 10, 90 6, 94 4 L94 38 L2 38 Z"
                fill="url(#sparkPurpleDark)"
              />
              <path
                d="M2 32 C16 29, 26 24, 38 25 C50 26, 60 14, 74 12 C84 10, 90 6, 94 4"
                fill="none"
                stroke="#9b82ff"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
            </svg>
          </article>

          <article className="stat-card stat-mint">
            <span className="stat-tile" aria-hidden="true">
              <CheckCircle2 size={22} />
            </span>
            <div className="stat-content">
              <span className="stat-label">Ölçülen Temel Beceri</span>
              <strong className="stat-value mono">
                4 <small>Alan</small>
              </strong>
            </div>
            <svg className="stat-spark" viewBox="0 0 96 40" aria-hidden="true">
              <defs>
                <linearGradient id="sparkMintDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M2 30 C18 28, 28 19, 44 20 C60 21, 70 11, 82 9 C88 8, 92 7, 94 5 L94 38 L2 38 Z"
                fill="url(#sparkMintDark)"
              />
              <path
                d="M2 30 C18 28, 28 19, 44 20 C60 21, 70 11, 82 9 C88 8, 92 7, 94 5"
                fill="none"
                stroke="#2dd4bf"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
            </svg>
          </article>

          <article className="stat-card stat-peach">
            <span className="stat-tile" aria-hidden="true">
              <Layers size={22} />
            </span>
            <div className="stat-content">
              <span className="stat-label">Seviye Skalası</span>
              <strong className="stat-value mono">
                A1–C1 <small>(5 Kur)</small>
              </strong>
            </div>
            <svg className="stat-spark" viewBox="0 0 96 40" aria-hidden="true">
              <defs>
                <linearGradient id="sparkPeachDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M2 28 C16 25, 28 28, 42 20 C56 12, 70 16, 82 9 C88 7, 92 6, 94 5 L94 38 L2 38 Z"
                fill="url(#sparkPeachDark)"
              />
              <path
                d="M2 28 C16 25, 28 28, 42 20 C56 12, 70 16, 82 9 C88 7, 92 6, 94 5"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
            </svg>
          </article>
        </section>

        {/* Alt Bölüm: Sınav Akışı & 4 Beceri + Öğrenci Seviye Dağılımı */}
        <div className="landing-split">
          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Sınav Nasıl İşliyor?</h3>
                <p className="card-subtitle">
                  Dikkat dağıtmayan 15 soruluk İngilizce testi, konu bazlı eksik karnesi ve anında
                  sınıf önerisi.
                </p>
              </div>
              <span className="pill pill-accent">2–4 Dakika</span>
            </div>

            <ol className="steps-clean">
              <li>
                <span className="step-num">01</span>
                <div>
                  <strong>Odaklı 15 Çoktan Seçmeli İngilizce Sorusu</strong>
                  <p>
                    Sınav sırasında dikkat dağıtan hiçbir bildirim yok; A1 temelinden C1 ileri
                    düzeye kadar kademeli ilerlersin.
                  </p>
                </div>
              </li>
              <li>
                <span className="step-num">02</span>
                <div>
                  <strong>Anında CEFR Seviye Tespiti &amp; Konu Eksiği Karnesi</strong>
                  <p>
                    Yanıtların anında analiz edilir; hangi konularda sağlam olduğun ve hangilerini
                    tekrar etmen gerektiği tek tek çıkarılır.
                  </p>
                </div>
              </li>
              <li>
                <span className="step-num">03</span>
                <div>
                  <strong>Dijital Seviye Belgesi, 3 Cümlelik Koç Yorumu &amp; Çalışma Sandığı</strong>
                  <p>
                    Sonuç ekranında yazdırılabilir seviyeni, sana özel dostane koç raporunu ve 3
                    eğitim ödülü sandığından birini açarsın.
                  </p>
                </div>
              </li>
            </ol>

            <div className="skill-chips-row" aria-label="Ölçülen 4 temel beceri">
              <div className="skill-mini">
                <strong>Grammar · Dilbilgisi</strong>
                <span>Zamanlar, koşullar, devrik yapı</span>
              </div>
              <div className="skill-mini">
                <strong>Vocabulary · Kelime</strong>
                <span>Günlük ve bağlam içi seçimler</span>
              </div>
              <div className="skill-mini">
                <strong>Reading · Okuma</strong>
                <span>Ana fikir ve metin çıkarımı</span>
              </div>
              <div className="skill-mini">
                <strong>Use of English</strong>
                <span>Doğal diyalog ve akademik üslup</span>
              </div>
            </div>
          </section>

          <LevelDonutCard
            dataset={dataset}
            title="Öğrenci Seviye Dağılımı"
            subtitle="Osmangazi Dil Kursu’ndaki mevcut sınıfların A1–C1 dağılımı"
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
            <span className="exam-counter mono">
              QUESTION {String(currentIdx + 1).padStart(2, '0')} / {QUIZ_QUESTIONS.length}
            </span>
            <div className="toolbar">
              <span className="pill pill-accent">{q.skill}</span>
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

          <div key={q.code} className="anim-fade-slide">
            <h2 className="exam-stem" lang="en">
              {q.prompt}
            </h2>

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
                    <span className="option-text" lang="en">
                      {opt}
                    </span>
                    <Check size={18} className="option-check" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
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

            <span className="exam-kbd-hint">
              Kısayol: <kbd>A</kbd>–<kbd>D</kbd> seç · <kbd>Enter</kbd> ilerle
            </span>

            <button
              type="button"
              className="btn btn-primary btn-lg btn-glow"
              disabled={selected === null}
              onClick={handleNextOrFinish}
            >
              <span>{isLast ? 'Sınavı Bitir ve Belgeni Al' : 'Sonraki Soru'}</span>
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    );
  }

  // RESULT PHASE — Yazdırılabilir Dijital CEFR Belgesi, 3 Cümlelik Koç Yorumu & 3 Eğitim Ödülü Sandığı
  const info = CEFR_INFO[prediction.predictedLevel];
  const wonReward = pickedChestIdx !== null ? CHEST_REWARDS[chestOrder[pickedChestIdx]] : null;
  const certCode = `OSM-2026-${prediction.predictedLevel}-${String(report.correctCount).padStart(2, '0')}`;

  return (
    <div className="panel-inner">
      <section className="result-banner anim-fade-slide">
        <div className="confetti-layer no-print" aria-hidden="true">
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

        <div className="cert-ribbon">
          <span className="cert-brand">
            <ShieldCheck size={15} aria-hidden="true" />
            OSMANGAZİ DİL KURSU · DİJİTAL CEFR SEVİYE BELGESİ
          </span>
          <span className="mono cert-id">#{certCode}</span>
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
                Önerilen Sınıf: <strong>{info.recommendedGroup}</strong> ({info.weeklyHours})
              </p>
            </div>
          </div>

          <div className="toolbar no-print">
            <button type="button" className="btn btn-primary btn-glow" onClick={onOpenStudentReport}>
              <ClipboardCheck size={16} aria-hidden="true" />
              <span>Konu Eksiklerim &amp; Karne</span>
            </button>
            <button
              type="button"
              className="btn btn-hero-secondary"
              onClick={() => window.print()}
            >
              <Printer size={15} aria-hidden="true" />
              <span>Belgeyi Yazdır / PDF</span>
            </button>
            <button type="button" className="btn btn-hero-secondary" onClick={startQuiz}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>Tekrar Çöz</span>
            </button>
          </div>
        </div>
      </section>

      {/* Kişiselleştirilmiş En Fazla 3 Cümlelik Dostane Sonuç Raporu */}
      <section className="coach-message-card" aria-label="Kişiselleştirilmiş seviye değerlendirmesi">
        <div className="toolbar" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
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
            <strong>Değerlendirme Notu:</strong> {prediction.guardrailNote}
          </p>
        )}
      </section>

      {/* Sınav Sonu Sürpriz Çalışma & Rozet Sandığı (Ticari İndirimsiz, Tamamen Eğitsel) */}
      <section className="card no-print" aria-label="Sınav sonu sürpriz çalışma sandığı">
        <div className="card-header">
          <div>
            <h3 className="card-title">Sınavını Tamamladın — Sürpriz Çalışma Sandığını Seç!</h3>
            <p className="card-subtitle" aria-live="polite">
              {pickedChestIdx === null
                ? '3 kapalı sandıktan birini aç; bonus XP puanı ve sana özel İngilizce çalışma rehberini hemen kazan!'
                : `Tebrikler! "${wonReward?.title ?? ''}" rehberini ve +${wonReward?.bonusXp ?? 0} bonus XP kazandın.`}
            </p>
          </div>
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
                  </>
                )}
              </button>
            );
          })}
        </div>

        {wonReward && (
          <div className="chest-tip-box anim-fade-slide">
            <strong>{wonReward.badge}:</strong> {wonReward.studyTip}
          </div>
        )}
      </section>

      {/* Beceri Karnesi + Sonraki Adım Kartı */}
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
          <h3 className="card-title" style={{ marginBlockEnd: '0.45rem' }}>
            Senin İçin Sonraki Adım
          </h3>
          <p className="card-subtitle" style={{ marginBlockEnd: '0.95rem' }}>
            <strong>{info.recommendedGroup}</strong> programımız ({info.weeklyHours}) mevcut
            seviyene en uygun başlangıç noktasıdır.
          </p>
          <p style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            {info.summary}
          </p>
          <div className="toolbar no-print">
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenPrograms}>
              <BookOpen size={15} aria-hidden="true" />
              <span>Program Detayı &amp; Görüşme Notu</span>
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onInspectInTree(prediction)}
            >
              <GitBranch size={15} aria-hidden="true" />
              <span>Karar Ağacında Gör (YZ Paneli)</span>
            </button>
          </div>
        </div>
      </div>

      {/* İsteğe Bağlı Soru Bazlı Cevap Anahtarı */}
      <div className="card no-print">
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
