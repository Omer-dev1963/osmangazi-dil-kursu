import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  GitBranch,
  ListChecks,
  Lock,
  Play,
  RotateCcw,
  Shuffle,
  Sliders,
  Undo2,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import { CEFR_INFO, INSTRUCTOR_SAMPLE_RECORDS, QUESTIONS } from '../data/osmangaziDataset';
import { QUIZ_QUESTIONS } from '../data/quizQuestions';
import { predictWithTree } from '../ml/decisionTree';
import { walkAdaptiveTree } from '../ml/placementEngine';
import {
  BinaryAnswer,
  CEFR_LEVELS,
  CEFRLevel,
  PredictionResult,
  StudentRecord,
  TrainedPlacementModel,
} from '../types/placement';

export interface StudentQuizSubmission {
  answers: BinaryAnswer[];
  prediction: PredictionResult;
}

type AdvisorMode = 'report' | 'sim15' | 'adaptive';
type ReportFilter = 'all' | 'wrong' | 'correct';

interface PredictionPanelProps {
  model: TrainedPlacementModel;
  dataset: readonly StudentRecord[];
  studentSubmission: StudentQuizSubmission | null;
  answers: BinaryAnswer[];
  referenceStudent: StudentRecord | null;
  openSimulatorSignal: number;
  onChangeAnswers: (next: BinaryAnswer[], refStudent: StudentRecord | null) => void;
  onInspectInTree: (prediction: PredictionResult) => void;
  onStartQuiz: () => void;
}

export function PredictionPanel({
  model,
  dataset,
  studentSubmission,
  answers,
  referenceStudent,
  openSimulatorSignal,
  onChangeAnswers,
  onInspectInTree,
  onStartQuiz,
}: PredictionPanelProps) {
  const [mode, setMode] = useState<AdvisorMode>('report');
  const [reportFilter, setReportFilter] = useState<ReportFilter>('all');
  const [adaptiveMap, setAdaptiveMap] = useState<Partial<Record<number, BinaryAnswer>>>({});
  const [adaptiveHistory, setAdaptiveHistory] = useState<number[]>([]);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  // Başka bir sekmeden "Öğrenciyi İncele" ile gelindiyse simülasyon görünümünü aç
  useEffect(() => {
    if (openSimulatorSignal > 0) {
      setMode('sim15');
    }
  }, [openSimulatorSignal]);

  const levelCohortStats = useMemo(() => {
    const counts: Record<CEFRLevel, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
    for (const rec of dataset) {
      counts[rec.longExamLevel] += 1;
    }
    const total = dataset.length;
    return { counts, total };
  }, [dataset]);

  const simPrediction = useMemo(
    () => predictWithTree(model.root, answers),
    [model.root, answers],
  );

  const adaptiveWalk = useMemo(
    () => walkAdaptiveTree(model.root, adaptiveMap),
    [model.root, adaptiveMap],
  );

  const activePrediction: PredictionResult | null =
    mode === 'report'
      ? studentSubmission?.prediction ?? null
      : mode === 'sim15'
        ? simPrediction
        : adaptiveWalk.done
          ? adaptiveWalk.result
          : null;

  const pathQuestionSet = useMemo(() => {
    const set = new Set<number>();
    const steps =
      mode === 'report'
        ? studentSubmission?.prediction.path ?? []
        : mode === 'sim15'
          ? simPrediction.path
          : adaptiveWalk.done
            ? adaptiveWalk.result.path
            : adaptiveWalk.path;
    for (const step of steps) {
      set.add(step.questionIndex);
    }
    return set;
  }, [mode, studentSubmission, simPrediction, adaptiveWalk]);

  const simCorrectTotal = answers.reduce<number>((sum, val) => sum + val, 0);
  const studentCorrectTotal = studentSubmission
    ? studentSubmission.answers.reduce<number>((sum, val) => sum + val, 0)
    : 0;
  const studentWrongTotal = studentSubmission ? QUIZ_QUESTIONS.length - studentCorrectTotal : 0;

  function toggleQuestion(qIndex: number, value: BinaryAnswer) {
    const next = [...answers];
    next[qIndex] = value;
    onChangeAnswers(next, null);
  }

  function loadStudentPreset(record: StudentRecord) {
    onChangeAnswers([...record.answers], record);
    setMode('sim15');
  }

  function loadRandomStudent() {
    if (dataset.length === 0) return;
    const picked = dataset[Math.floor(Math.random() * dataset.length)];
    loadStudentPreset(picked);
  }

  function answerAdaptive(qIndex: number, value: BinaryAnswer) {
    const nextMap = { ...adaptiveMap, [qIndex]: value };
    setAdaptiveMap(nextMap);
    setAdaptiveHistory((prev) => [...prev, qIndex]);

    const nextAnswers = [...answers];
    nextAnswers[qIndex] = value;
    onChangeAnswers(nextAnswers, null);
  }

  function undoAdaptive() {
    if (adaptiveHistory.length === 0) return;
    const lastQ = adaptiveHistory[adaptiveHistory.length - 1];
    const nextHistory = adaptiveHistory.slice(0, -1);
    const nextMap = { ...adaptiveMap };
    delete nextMap[lastQ];
    setAdaptiveHistory(nextHistory);
    setAdaptiveMap(nextMap);
  }

  function resetAdaptive() {
    setAdaptiveMap({});
    setAdaptiveHistory([]);
  }

  async function copyCounselorSummary(prediction: PredictionResult) {
    const info = CEFR_INFO[prediction.predictedLevel];
    const trace = prediction.path
      .map((s) => `${QUESTIONS[s.questionIndex].code}=${s.answer === 1 ? 'Doğru' : 'Yanlış'}`)
      .join(' -> ');

    const text = [
      `Osmangazi Dil Kursu — Danışmanlık & Seviye Raporu`,
      `Tahmin Edilen Seviye: ${prediction.predictedLevel} (${info.title})`,
      `Önerilen Sınıf: ${info.recommendedGroup} (${info.weeklyHours})`,
      `Model Güven Oranı: %${(prediction.confidence * 100).toFixed(0)} (${prediction.leafSampleCount} benzer öğrenci)`,
      `Karar Yolu (${prediction.questionsUsedCount} soru): ${trace}`,
    ].join('\n');

    let ok = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        ok = false;
      }
    }

    if (!ok) {
      try {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        ok = document.execCommand('copy');
        document.body.removeChild(helper);
      } catch {
        ok = false;
      }
    }

    setCopyStatus(ok ? 'copied' : 'failed');
    setTimeout(() => setCopyStatus('idle'), 2400);
  }

  const levelInfo = activePrediction ? CEFR_INFO[activePrediction.predictedLevel] : null;
  const exactRefMatch =
    mode === 'sim15' && referenceStudent && activePrediction
      ? referenceStudent.longExamLevel === activePrediction.predictedLevel
      : null;

  const activeLevelCohortCount = activePrediction
    ? levelCohortStats.counts[activePrediction.predictedLevel]
    : null;
  const activeLevelCohortPct =
    activeLevelCohortCount !== null && levelCohortStats.total > 0
      ? Math.round((activeLevelCohortCount / levelCohortStats.total) * 100)
      : null;

  return (
    <div className="panel-inner">
      {/* Kursumuzda Seviyelere Göre Öğrenci İstatistik Şeridi */}
      <section className="card cohort-card" aria-label="Osmangazi Dil Kursu seviye istatistikleri">
        <div className="card-header" style={{ marginBlockEnd: '0.85rem' }}>
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={18} color="var(--cyan)" aria-hidden="true" />
              Osmangazi&apos;de Seviyelere Göre Mevcut Öğrenci Dağılımı
            </h3>
            <p className="card-subtitle">
              {activePrediction && activeLevelCohortCount !== null
                ? `Senin düzeyin olan ${activePrediction.predictedLevel} seviyesinde şu an ${activeLevelCohortCount} öğrencimiz (%${activeLevelCohortPct}) yer alıyor.`
                : `Kayıtlı ${levelCohortStats.total} öğrencimizin A1–C1 düzeylerine dağılımı — seviyene uygun grup her dönem açılır.`}
            </p>
          </div>
          <span className="pill pill-accent mono">{levelCohortStats.total} Aktif Veri</span>
        </div>

        <div className="cohort-grid">
          {CEFR_LEVELS.map((lvl) => {
            const count = levelCohortStats.counts[lvl];
            const pct =
              levelCohortStats.total > 0 ? Math.round((count / levelCohortStats.total) * 100) : 0;
            const isActive = activePrediction?.predictedLevel === lvl;
            return (
              <div key={lvl} className={`cohort-tile ${isActive ? 'is-active' : ''}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`cefr-badge cefr-${lvl}`}>{lvl}</span>
                  {isActive && <span className="pill pill-mint" style={{ fontSize: '0.7rem', padding: '0.12rem 0.45rem' }}>Senin Seviyen</span>}
                </div>
                <strong className="mono cohort-count">
                  {count} <small>öğrenci</small>
                </strong>
                <div className="bar-track" aria-hidden="true">
                  <div className="bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="kpi-hint">%{pct} · {CEFR_INFO[lvl].recommendedGroup}</span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              {mode === 'report'
                ? 'Kişisel Sınav Karnen & Konu Eksik Analizi'
                : mode === 'sim15'
                  ? 'Danışman Simülasyonu (Örnek 301 / 302)'
                  : 'Uyarlanabilir Hızlı Görüşme (3–5 Soru)'}
            </h2>
            <p className="card-subtitle">
              {mode === 'report'
                ? '15 soruluk sınavındaki doğru (yeşil) ve yanlış (kırmızı) yanıtların burada kilitli olarak gösterilir; her yanlış soruda konuna özel eksik açıklaması yer alır.'
                : mode === 'sim15'
                  ? 'Eğitmen ve danışman testleri için örnek kayıtları (301/302) veya özel yanıt senaryolarını deneyebilirsiniz.'
                  : 'Karar ağacının yalnızca 3–5 kritik soruyla nasıl seviye tahmin ettiğini canlı deneyimleyin.'}
            </p>
          </div>

          <div className="segmented" role="group" aria-label="Danışmanlık görünüm modu">
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={mode === 'report'}
              onClick={() => setMode('report')}
            >
              <ClipboardCheck size={15} aria-hidden="true" />
              <span>Sınav Karnem</span>
            </button>
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={mode === 'sim15'}
              onClick={() => setMode('sim15')}
            >
              <Sliders size={15} aria-hidden="true" />
              <span>Simülasyon</span>
            </button>
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={mode === 'adaptive'}
              onClick={() => setMode('adaptive')}
            >
              <Zap size={15} aria-hidden="true" />
              <span>3–5 Soru</span>
            </button>
          </div>
        </div>

        <div className="split-grid">
          {/* Sol: Kilitli Öğrenci Karnesi veya Simülasyon/Uyarlanabilir Mod */}
          <div>
            {mode === 'report' ? (
              !studentSubmission ? (
                <div className="locked-empty-state">
                  <span className="locked-empty-icon" aria-hidden="true">
                    <Lock size={24} />
                  </span>
                  <h3>Henüz 15 Soruluk Seviye Testini Tamamlamadın</h3>
                  <p>
                    Seviye testini bitirdiğinde doğru yaptığın sorular <strong>yeşil</strong>,
                    yanlış yaptığın sorular <strong>kırmızı</strong> olarak burada kilitli biçimde
                    açılacak; her yanlış sorunun altında hangi konuda eksiğin olduğu tek tek
                    açıklanacak.
                  </p>
                  <div className="toolbar" style={{ justifyContent: 'center', marginTop: '0.5rem' }}>
                    <button type="button" className="btn btn-primary btn-lg btn-glow" onClick={onStartQuiz}>
                      <Play size={16} aria-hidden="true" />
                      <span>15 Soruluk Seviye Testine Başla</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-hero-secondary"
                      onClick={() => setMode('sim15')}
                    >
                      <ListChecks size={15} aria-hidden="true" />
                      <span>Örnek 301 / 302 ile Simülasyonu Gör</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="toolbar" style={{ justifyContent: 'space-between', marginBlockEnd: '0.9rem' }}>
                    <div className="toolbar">
                      <span className="pill pill-accent">
                        <Lock size={13} aria-hidden="true" />
                        Sınav Yanıtlarına Göre Kilitli
                      </span>
                      <span className="pill pill-mint mono">{studentCorrectTotal} Doğru</span>
                      <span className="pill pill-danger mono">{studentWrongTotal} Eksik Konu</span>
                    </div>

                    <div className="segmented" role="group" aria-label="Soru filtresi">
                      <button
                        type="button"
                        className="segmented-btn"
                        aria-pressed={reportFilter === 'all'}
                        onClick={() => setReportFilter('all')}
                      >
                        Tümü (15)
                      </button>
                      <button
                        type="button"
                        className="segmented-btn"
                        aria-pressed={reportFilter === 'wrong'}
                        onClick={() => setReportFilter('wrong')}
                      >
                        Eksikler ({studentWrongTotal})
                      </button>
                      <button
                        type="button"
                        className="segmented-btn"
                        aria-pressed={reportFilter === 'correct'}
                        onClick={() => setReportFilter('correct')}
                      >
                        Doğrular ({studentCorrectTotal})
                      </button>
                    </div>
                  </div>

                  <div className="locked-report-list">
                    {reportFilter === 'wrong' && studentWrongTotal === 0 && (
                      <div className="callout callout-accent">
                        Harika! 15 sorunun tamamını doğru yanıtladın — şu an eksik konun bulunmuyor.
                      </div>
                    )}
                    {reportFilter === 'correct' && studentCorrectTotal === 0 && (
                      <div className="callout">
                        Bu denemede henüz doğru yanıt yok; tüm soruların eksik konu önerilerini
                        &quot;Eksikler&quot; görünümünden inceleyebilirsin.
                      </div>
                    )}
                    {QUIZ_QUESTIONS.map((q) => {
                      const ans = studentSubmission.answers[q.index];
                      const isCorrect = ans === 1;
                      if (reportFilter === 'wrong' && isCorrect) return null;
                      if (reportFilter === 'correct' && !isCorrect) return null;
                      const usedInPath = pathQuestionSet.has(q.index);

                      return (
                        <article
                          key={q.code}
                          className={`locked-q-card ${isCorrect ? 'is-ok' : 'is-wrong'} ${usedInPath ? 'is-path' : ''}`}
                        >
                          <div className="locked-q-top">
                            <div className="question-meta">
                              <div className="question-head">
                                <span className="question-code">{q.code}</span>
                                <span className={`cefr-badge cefr-${q.targetLevel}`}>
                                  {q.targetLevel}
                                </span>
                                <span className="pill">{q.skill}</span>
                                {usedInPath && (
                                  <span
                                    className="pill pill-accent"
                                    style={{ padding: '0.1rem 0.45rem', fontSize: '0.7rem' }}
                                  >
                                    Karar yolu
                                  </span>
                                )}
                              </div>
                              <p className="locked-q-topic">{q.shortTopic}</p>
                            </div>

                            {/* Kilitli (değiştirilemez) Yeşil / Kırmızı Durum Göstergesi */}
                            <div
                              className="locked-status-pair"
                              aria-label={`${q.code} sonucu: ${isCorrect ? 'Doğru (kilitli)' : 'Yanlış (kilitli)'}`}
                            >
                              <span
                                className={`locked-ind ${isCorrect ? 'ind-ok' : 'ind-dim'}`}
                                aria-hidden="true"
                              >
                                <CheckCircle2 size={14} />
                                Doğru
                              </span>
                              <span
                                className={`locked-ind ${!isCorrect ? 'ind-wrong' : 'ind-dim'}`}
                                aria-hidden="true"
                              >
                                <XCircle size={14} />
                                Yanlış
                              </span>
                            </div>
                          </div>

                          {isCorrect ? (
                            <p className="locked-q-ok-note">
                              <Check size={14} aria-hidden="true" />
                              <span>
                                Bu kazanımda sağlamsın — <strong>{q.skill}</strong> alanındaki{' '}
                                {q.shortTopic} sorusunu doğru yanıtladın.
                              </span>
                            </p>
                          ) : (
                            <div className="locked-q-gap-box">
                              <AlertCircle size={15} aria-hidden="true" />
                              <span>{q.gapAdviceTr}</span>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </>
              )
            ) : mode === 'sim15' ? (
              <>
                <div className="toolbar" style={{ marginBlockEnd: '0.85rem' }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => loadStudentPreset(INSTRUCTOR_SAMPLE_RECORDS[0])}
                  >
                    Örnek 301 <span className="cefr-badge cefr-A2">A2</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => loadStudentPreset(INSTRUCTOR_SAMPLE_RECORDS[1])}
                  >
                    Örnek 302 <span className="cefr-badge cefr-B2">B2</span>
                  </button>
                  <button type="button" className="btn btn-sm" onClick={loadRandomStudent}>
                    <Shuffle size={14} aria-hidden="true" />
                    <span>Rastgele Öğrenci</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      onChangeAnswers(
                        Array.from({ length: 15 }, () => 0),
                        null,
                      )
                    }
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>Sıfırla</span>
                  </button>
                  <span className="pill mono" style={{ marginInlineStart: 'auto' }}>
                    Doğru: {simCorrectTotal} / 15
                  </span>
                </div>

                <div className="question-grid">
                  {QUESTIONS.map((q) => {
                    const ans = answers[q.index];
                    const usedInPath = pathQuestionSet.has(q.index);
                    return (
                      <div
                        key={q.id}
                        className={`question-item ${ans === 1 ? 'is-correct' : ''} ${usedInPath ? 'is-path' : ''}`}
                      >
                        <div className="question-meta">
                          <div className="question-head">
                            <span className="question-code">{q.code}</span>
                            <span className={`cefr-badge cefr-${q.targetLevel}`}>
                              {q.targetLevel}
                            </span>
                            {usedInPath && (
                              <span
                                className="pill pill-accent"
                                style={{ padding: '0.1rem 0.45rem', fontSize: '0.7rem' }}
                              >
                                Karar yolu
                              </span>
                            )}
                          </div>
                          <p className="question-topic">{q.topic}</p>
                        </div>

                        <div className="toggle-pair" role="group" aria-label={`${q.code} yanıtı`}>
                          <button
                            type="button"
                            className={`ans-btn ${ans === 1 ? 'active-1' : ''}`}
                            aria-pressed={ans === 1}
                            aria-label={`${q.code} doğru`}
                            onClick={() => toggleQuestion(q.index, 1)}
                          >
                            1
                          </button>
                          <button
                            type="button"
                            className={`ans-btn ${ans === 0 ? 'active-0' : ''}`}
                            aria-pressed={ans === 0}
                            aria-label={`${q.code} yanlış`}
                            onClick={() => toggleQuestion(q.index, 0)}
                          >
                            0
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="adaptive-stage">
                <div className="toolbar" style={{ justifyContent: 'space-between' }}>
                  <span className="pill pill-accent mono">
                    Adım {adaptiveHistory.length + (adaptiveWalk.done ? 0 : 1)}
                    {!adaptiveWalk.done
                      ? ` · En fazla ${adaptiveWalk.estimatedRemainingMax} soru kaldı`
                      : ' · Tahmin tamamlandı'}
                  </span>
                  <div className="toolbar">
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={adaptiveHistory.length === 0}
                      onClick={undoAdaptive}
                    >
                      <Undo2 size={14} aria-hidden="true" />
                      <span>Geri Al</span>
                    </button>
                    <button type="button" className="btn btn-sm" onClick={resetAdaptive}>
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>Baştan Başla</span>
                    </button>
                  </div>
                </div>

                {!adaptiveWalk.done ? (
                  (() => {
                    const q = QUESTIONS[adaptiveWalk.nextQuestionIndex];
                    return (
                      <>
                        <div>
                          <div className="question-head" style={{ marginBlockEnd: '0.45rem' }}>
                            <span className="pill pill-amber mono">{q.code}</span>
                            <span className={`cefr-badge cefr-${q.targetLevel}`}>
                              Hedef: {q.targetLevel}
                            </span>
                            <span className="pill">{q.skill}</span>
                          </div>
                          <h3 style={{ fontSize: '1.15rem' }}>{q.topic}</h3>
                          <p className="card-subtitle">
                            Karar ağacı bu noktada en yüksek Gini bilgi kazancını{' '}
                            <strong className="mono">{q.code}</strong> sorusundan elde ediyor (
                            {adaptiveWalk.sampleCount} eğitim öğrencisi inceleniyor).
                          </p>
                        </div>

                        <div className="adaptive-prompt">{q.sampleDescription}</div>

                        <div className="adaptive-actions">
                          <button
                            type="button"
                            className="btn btn-success"
                            onClick={() => answerAdaptive(q.index, 1)}
                          >
                            <Check size={18} aria-hidden="true" />
                            <span>Doğru Yaptı (1)</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline"
                            onClick={() => answerAdaptive(q.index, 0)}
                          >
                            <span>Yanlış / Boş (0)</span>
                          </button>
                        </div>
                      </>
                    );
                  })()
                ) : (
                  <div className="callout callout-accent">
                    <strong>Yalnızca {adaptiveWalk.result.questionsUsedCount} soru</strong> ile
                    karar ağacının yaprağına ulaşıldı! 60 soruluk klasik sınava göre{' '}
                    <strong>
                      %{((1 - adaptiveWalk.result.questionsUsedCount / 60) * 100).toFixed(0)} zaman
                      tasarrufu
                    </strong>{' '}
                    sağlandı. Tahmin özetinden önerilen sınıfı ve karar yolunu inceleyebilirsiniz.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sağ: Canlı Tahmin & Sınıf Önerisi Özeti */}
          <aside className="card" style={{ background: 'var(--bg-canvas)', padding: '1.15rem' }}>
            {activePrediction && levelInfo ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="prediction-hero">
                  <span className={`cefr-badge cefr-badge-lg cefr-${activePrediction.predictedLevel}`}>
                    {activePrediction.predictedLevel}
                  </span>
                  <div style={{ minInlineSize: 0 }}>
                    <h3 style={{ fontSize: '1.08rem' }}>{levelInfo.title}</h3>
                    <p className="card-subtitle" style={{ marginTop: '0.15rem' }}>
                      <strong>{levelInfo.recommendedGroup}</strong> · {levelInfo.weeklyHours}
                    </p>
                  </div>
                </div>

                {activePrediction.guardrailNote && (
                  <div className="callout" style={{ padding: '0.68rem 0.85rem', fontSize: '0.82rem' }}>
                    <strong>Tutarlılık Kalibrasyonu:</strong> {activePrediction.guardrailNote}
                  </div>
                )}

                {mode === 'sim15' && referenceStudent && (
                  <div
                    className={`callout ${exactRefMatch ? 'callout-accent' : ''}`}
                    style={{ padding: '0.65rem 0.85rem' }}
                  >
                    <strong>Öğrenci #{referenceStudent.id}</strong> — 60 soruluk gerçek sınav:{' '}
                    <span className={`cefr-badge cefr-${referenceStudent.longExamLevel}`}>
                      {referenceStudent.longExamLevel}
                    </span>{' '}
                    {exactRefMatch
                      ? '· Birebir uyuştu!'
                      : `· Model tahmini: ${activePrediction.predictedLevel}`}
                  </div>
                )}

                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {levelInfo.summary}
                </p>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      marginBlockEnd: '0.35rem',
                    }}
                  >
                    <span>Yaprak Güven Oranı</span>
                    <span className="mono">
                      %{(activePrediction.confidence * 100).toFixed(0)} (
                      {activePrediction.leafSampleCount} öğrenci)
                    </span>
                  </div>
                  <div className="dist-bars">
                    {CEFR_LEVELS.map((lvl: CEFRLevel) => {
                      const count = activePrediction.distribution[lvl];
                      const pct =
                        activePrediction.leafSampleCount > 0
                          ? (count / activePrediction.leafSampleCount) * 100
                          : 0;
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

                <div>
                  <h4 style={{ fontSize: '0.92rem', marginBlockEnd: '0.45rem' }}>
                    Neden {activePrediction.predictedLevel}? (Karar Yolu ·{' '}
                    {activePrediction.questionsUsedCount} soru)
                  </h4>
                  {activePrediction.path.length === 0 ? (
                    <div className="callout">
                      Veri setindeki eğitim örnekleri tek bir sınıfta toplandığı için ek soru
                      bölünmesi gerekmedi.
                    </div>
                  ) : (
                    <ol className="path-list">
                      {activePrediction.path.map((step, idx) => {
                        const q = QUESTIONS[step.questionIndex];
                        return (
                          <li key={step.nodeId} className="path-step">
                            <span>
                              <strong className="mono">
                                {idx + 1}. {q.code}
                              </strong>{' '}
                              — {q.topic}
                            </span>
                            <span
                              className={`pill ${step.answer === 1 ? 'pill-mint' : 'pill-danger'}`}
                            >
                              {step.answer === 1 ? 'Doğru (1)' : 'Yanlış (0)'}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>

                <div className="toolbar">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onInspectInTree(activePrediction)}
                  >
                    <GitBranch size={15} aria-hidden="true" />
                    <span>Ağaçta Bu Yolu Gör</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => copyCounselorSummary(activePrediction)}
                  >
                    {copyStatus === 'copied' ? (
                      <>
                        <Check size={15} aria-hidden="true" />
                        <span>Kopyalandı</span>
                      </>
                    ) : copyStatus === 'failed' ? (
                      <>
                        <Copy size={15} aria-hidden="true" />
                        <span>Kopyalama Engellendi</span>
                      </>
                    ) : (
                      <>
                        <Copy size={15} aria-hidden="true" />
                        <span>Raporu Kopyala</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <h3 style={{ fontSize: '1.05rem' }}>
                  {mode === 'report' ? 'Danışmanlık Raporun Bekleniyor' : 'Canlı Karar İlerlemesi'}
                </h3>
                <p className="card-subtitle" style={{ margin: 0 }}>
                  {mode === 'report'
                    ? '15 soruluk seviye testini tamamladığın anda önerilen sınıfın, model güven dağılımı ve karar yolu burada otomatik açılır.'
                    : 'Soldaki soruları yanıtladıkça karar ağacı olasılıkları daraltır.'}
                </p>
                {mode === 'adaptive' && !adaptiveWalk.done && adaptiveWalk.path.length > 0 ? (
                  <ol className="path-list">
                    {adaptiveWalk.path.map((step, idx) => (
                      <li key={step.nodeId} className="path-step">
                        <span>
                          <strong className="mono">
                            {idx + 1}. {QUESTIONS[step.questionIndex].code}
                          </strong>{' '}
                          ({step.answer === 1 ? 'Doğru' : 'Yanlış'})
                        </span>
                        <span className={`cefr-badge cefr-${step.majorityAfter}`}>
                          Olası: {step.majorityAfter}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="callout">
                    {mode === 'report' ? (
                      <>
                        İstersen üstten <strong>Simülasyon</strong> moduna geçip müşteri dosyasındaki{' '}
                        <strong className="mono">301 (A2)</strong> ve{' '}
                        <strong className="mono">302 (B2)</strong> kayıtlarını da inceleyebilirsin.
                      </>
                    ) : (
                      <>
                        İlk soru (
                        <strong className="mono">
                          {!adaptiveWalk.done ? QUESTIONS[adaptiveWalk.nextQuestionIndex].code : '—'}
                        </strong>
                        ) karar ağacının kök düğümüdür ve öğrencileri iki ana gruba en keskin
                        biçimde ayırır.
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
