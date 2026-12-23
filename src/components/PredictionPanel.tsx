import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  GitBranch,
  ListChecks,
  RotateCcw,
  Shuffle,
  Undo2,
  Zap,
} from 'lucide-react';
import { CEFR_INFO, INSTRUCTOR_SAMPLE_RECORDS, QUESTIONS } from '../data/osmangaziDataset';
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

type InputMode = 'full15' | 'adaptive';

interface PredictionPanelProps {
  model: TrainedPlacementModel;
  dataset: readonly StudentRecord[];
  answers: BinaryAnswer[];
  referenceStudent: StudentRecord | null;
  onChangeAnswers: (next: BinaryAnswer[], refStudent: StudentRecord | null) => void;
  onInspectInTree: (prediction: PredictionResult) => void;
}

export function PredictionPanel({
  model,
  dataset,
  answers,
  referenceStudent,
  onChangeAnswers,
  onInspectInTree,
}: PredictionPanelProps) {
  const [mode, setMode] = useState<InputMode>('full15');
  const [adaptiveMap, setAdaptiveMap] = useState<Partial<Record<number, BinaryAnswer>>>({});
  const [adaptiveHistory, setAdaptiveHistory] = useState<number[]>([]);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  const fullPrediction = useMemo(
    () => predictWithTree(model.root, answers),
    [model.root, answers],
  );

  const adaptiveWalk = useMemo(
    () => walkAdaptiveTree(model.root, adaptiveMap),
    [model.root, adaptiveMap],
  );

  const activePrediction: PredictionResult | null =
    mode === 'full15' ? fullPrediction : adaptiveWalk.done ? adaptiveWalk.result : null;

  const pathQuestionSet = useMemo(() => {
    const set = new Set<number>();
    const steps = mode === 'full15' ? fullPrediction.path : adaptiveWalk.done ? adaptiveWalk.result.path : adaptiveWalk.path;
    for (const step of steps) {
      set.add(step.questionIndex);
    }
    return set;
  }, [mode, fullPrediction, adaptiveWalk]);

  const correctTotal = answers.reduce<number>((sum, val) => sum + val, 0);

  function toggleQuestion(qIndex: number, value: BinaryAnswer) {
    const next = [...answers];
    next[qIndex] = value;
    onChangeAnswers(next, null);
  }

  function loadStudentPreset(record: StudentRecord) {
    onChangeAnswers([...record.answers], record);
    setMode('full15');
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
      `Osmangazi Dil Kursu — Seviye Tahmin Özeti`,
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
    referenceStudent && activePrediction
      ? referenceStudent.longExamLevel === activePrediction.predictedLevel
      : null;

  return (
    <div className="panel-inner">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Danışman Hızlı Seviye Tahmini</h2>
            <p className="card-subtitle">
              60 soruluk uzun sınav yerine 15 soruluk kısa testle — veya yalnızca karar ağacının
              sorduğu 3–5 kritik soruyla — anında A1–C1 seviye tahmini alın.
            </p>
          </div>

          <div className="segmented" role="group" aria-label="Test giriş modu">
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={mode === 'full15'}
              onClick={() => setMode('full15')}
            >
              <ListChecks size={16} aria-hidden="true" />
              <span>15 Soruluk Kısa Test</span>
            </button>
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={mode === 'adaptive'}
              onClick={() => setMode('adaptive')}
            >
              <Zap size={16} aria-hidden="true" />
              <span>Uyarlanabilir Mod (3–5 Soru)</span>
            </button>
          </div>
        </div>

        <div className="split-grid">
          {/* Sol: Soru girişi veya uyarlanabilir adım */}
          <div>
            {mode === 'full15' ? (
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
                    Doğru: {correctTotal} / 15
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
                              <span className="pill pill-accent" style={{ padding: '0.1rem 0.45rem', fontSize: '0.7rem' }}>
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

          {/* Sağ: Canlı Tahmin Sonucu */}
          <aside className="card" style={{ background: 'var(--bg-canvas)', padding: '1.1rem' }}>
            {activePrediction && levelInfo ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="prediction-hero" style={{ background: 'var(--bg-surface)' }}>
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

                {referenceStudent && (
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
                              className={`pill ${step.answer === 1 ? 'pill-accent' : 'pill-amber'}`}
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
                        <span>Danışman Özeti Kopyala</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <h3 style={{ fontSize: '1.05rem' }}>Canlı Karar İlerlemesi</h3>
                <p className="card-subtitle" style={{ margin: 0 }}>
                  Soldaki soruları yanıtladıkça karar ağacı olasılıkları daraltır.
                </p>
                {!adaptiveWalk.done && adaptiveWalk.path.length > 0 ? (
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
                    İlk soru (
                    <strong className="mono">
                      {!adaptiveWalk.done ? QUESTIONS[adaptiveWalk.nextQuestionIndex].code : '—'}
                    </strong>
                    ) karar ağacının kök düğümüdür ve öğrencileri iki ana gruba en keskin biçimde
                    ayırır.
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
