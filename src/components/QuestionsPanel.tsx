import { Award, Scissors, TrendingUp } from 'lucide-react';
import { QUESTIONS } from '../data/osmangaziDataset';
import { CEFR_LEVELS, TrainedPlacementModel } from '../types/placement';

interface QuestionsPanelProps {
  model: TrainedPlacementModel;
}

export function QuestionsPanel({ model }: QuestionsPanelProps) {
  const { importances, questionCountCurve } = model;
  const maxGini = Math.max(1, ...importances.map((item) => item.giniImportance));

  const topSix = importances.slice(0, 6);
  const weakItems = importances.filter(
    (item) => item.giniImportance < 1 && item.discriminationIndex < 0.35,
  );

  // SVG Grafik koordinatları (Soru Sayısı -> Doğruluk)
  const svgW = 640;
  const svgH = 240;
  const padL = 46;
  const padR = 20;
  const padT = 22;
  const padB = 36;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const maxCount = Math.max(
    15,
    questionCountCurve[questionCountCurve.length - 1]?.questionCount ?? 15,
  );

  const toX = (qCount: number) => padL + ((qCount - 1) / Math.max(1, maxCount - 1)) * plotW;
  const toY = (pct01: number) => padT + (1 - Math.min(1, Math.max(0, pct01))) * plotH;

  const exactLine = questionCountCurve
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(pt.questionCount).toFixed(1)} ${toY(pt.exactAccuracy).toFixed(1)}`)
    .join(' ');

  const withinOneLine = questionCountCurve
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(pt.questionCount).toFixed(1)} ${toY(pt.withinOneAccuracy).toFixed(1)}`)
    .join(' ');

  const pointAt6 = questionCountCurve.find((pt) => pt.questionCount === 6);

  return (
    <div className="panel-inner">
      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Az Sayıda Soru ile Güvenilir Tahmin</h2>
              <p className="card-subtitle">
                En ayırt edici ilk <strong>N</strong> soru seçildiğinde 60 soruluk sınavla uyuşma
                nasıl değişiyor?
              </p>
            </div>
            {pointAt6 && (
              <span className="pill pill-accent mono">
                İlk 6 soru: %{(pointAt6.exactAccuracy * 100).toFixed(1)}
              </span>
            )}
          </div>

          <div
            className="scroll-region"
            tabIndex={0}
            role="region"
            aria-label="Soru sayısına göre uzun sınav uyuşma grafiği"
            style={{ padding: '0.5rem' }}
          >
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              style={{ width: '100%', minWidth: '340px', height: 'auto', display: 'block' }}
              role="img"
              aria-label="İlk N ayırt edici soru kullanıldığında tam uyuşma ve ±1 seviye uyuşma eğrisi"
            >
              {[0.25, 0.5, 0.75, 1].map((tick) => {
                const y = toY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      x2={svgW - padR}
                      y1={y}
                      y2={y}
                      stroke="rgba(148, 163, 184, 0.2)"
                      strokeDasharray={tick === 1 ? undefined : '4 4'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill="#94a3b8"
                      fontFamily="var(--font-mono)"
                    >
                      %{Math.round(tick * 100)}
                    </text>
                  </g>
                );
              })}

              <path
                d={withinOneLine}
                fill="none"
                stroke="#2dd4bf"
                strokeWidth="2.6"
                strokeDasharray="6 4"
              />
              <path d={exactLine} fill="none" stroke="#8b5cf6" strokeWidth="3.2" />

              {questionCountCurve.map((pt) => {
                const x = toX(pt.questionCount);
                const yExact = toY(pt.exactAccuracy);
                const yNear = toY(pt.withinOneAccuracy);
                return (
                  <g key={pt.questionCount}>
                    <circle cx={x} cy={yNear} r="3.5" fill="#2dd4bf" />
                    <circle cx={x} cy={yExact} r="4.5" fill="#8b5cf6" stroke="#080d1a" strokeWidth="1.5" />
                    <text
                      x={x}
                      y={svgH - 12}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#cbd5e1"
                      fontFamily="var(--font-mono)"
                    >
                      {pt.questionCount}
                    </text>
                  </g>
                );
              })}

              <text
                x={padL + plotW / 2}
                y={svgH - 1}
                textAnchor="middle"
                fontSize="11"
                fill="#94a3b8"
              >
                Kullanılan en ayırt edici soru sayısı (N)
              </text>
            </svg>
          </div>

          <div className="toolbar" style={{ marginBlockStart: '0.75rem', fontSize: '0.8rem' }}>
            <span className="pill pill-accent">
              <TrendingUp size={13} aria-hidden="true" />
              Düz çizgi: Birebir uyuşma
            </span>
            <span className="pill pill-mint">Kesikli çizgi: ±1 seviye uyuşması</span>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Kurs Müdürü Esra Hanım İçin Özet</h3>
              <p className="card-subtitle">
                Karar ağacının veriden doğrudan çıkardığı soru önerileri
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div className="callout callout-accent">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBlockEnd: '0.35rem' }}>
                <Award size={16} aria-hidden="true" />
                <strong>En Ayırt Edici Çekirdek Sorular</strong>
              </div>
              <div className="toolbar">
                {topSix.map((item) => {
                  const q = QUESTIONS[item.questionIndex];
                  return (
                    <span key={q.id} className="pill" style={{ background: 'var(--bg-surface)' }}>
                      <strong className="mono">{q.code}</strong> ({q.targetLevel}) · %
                      {item.giniImportance.toFixed(0)}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="callout">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBlockEnd: '0.35rem' }}>
                <Scissors size={16} aria-hidden="true" />
                <strong>Testten Çıkarılabilecek Düşük Ayırt Edici Sorular</strong>
              </div>
              {weakItems.length > 0 ? (
                <p style={{ margin: 0 }}>
                  {weakItems.map((w) => QUESTIONS[w.questionIndex].code).join(', ')} soruları
                  seviyeler arasında tutarlı ayrım sağlamıyor (ayırt edicilik indeksi{' '}
                  <span className="mono">D &lt; 0.35</span>). Kısa testten çıkarılmaları sınav
                  süresini kısaltırken doğruluğu düşürmez.
                </p>
              ) : (
                <p style={{ margin: 0 }}>
                  Mevcut veri setindeki soruların tamamı belirgin ayrım gücü gösteriyor.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">15 Sorunun Tam Ayırt Edicilik Sıralaması</h3>
            <p className="card-subtitle">
              Gini bilgi kazancı (karar ağacı önemi), psikometrik ayırt edicilik (D = Üst − Alt
              seviye doğru oranı) ve A1–C1 doğru yanıtlama profili
            </p>
          </div>
        </div>

        <div
          className="scroll-region"
          tabIndex={0}
          role="region"
          aria-labelledby="importance-table-caption"
        >
          <table className="data-table">
            <caption id="importance-table-caption">
              S1–S15 sorularının karar ağacı önem puanları ve seviyelere göre doğru yanıt yüzdeleri
            </caption>
            <thead>
              <tr>
                <th scope="col">Sıra</th>
                <th scope="col">Soru</th>
                <th scope="col">Konu</th>
                <th scope="col">Gini Önemi</th>
                <th scope="col">Ayırt Edicilik (D)</th>
                <th scope="col">Ağaç Konumu</th>
                {CEFR_LEVELS.map((lvl) => (
                  <th key={lvl} scope="col" className="matrix-cell">
                    {lvl}
                  </th>
                ))}
                <th scope="col">Durum</th>
              </tr>
            </thead>
            <tbody>
              {importances.map((item, rankIdx) => {
                const q = QUESTIONS[item.questionIndex];
                const status =
                  item.giniImportance >= 10
                    ? { label: 'Kritik Eşik', cls: 'pill-accent' }
                    : item.discriminationIndex < 0.35 && item.giniImportance < 1
                      ? { label: 'Elenebilir', cls: 'pill-amber' }
                      : { label: 'Destekleyici', cls: '' };

                return (
                  <tr key={q.id}>
                    <th scope="row" className="mono">
                      #{rankIdx + 1}
                    </th>
                    <td>
                      <strong className="mono">{q.code}</strong>{' '}
                      <span className={`cefr-badge cefr-${q.targetLevel}`}>{q.targetLevel}</span>
                    </td>
                    <td style={{ whiteSpace: 'normal', minInlineSize: '180px' }}>{q.topic}</td>
                    <td style={{ minInlineSize: '140px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="bar-track" style={{ flex: 1 }}>
                          <div
                            className="bar-fill"
                            style={{ width: `${(item.giniImportance / maxGini) * 100}%` }}
                          />
                        </div>
                        <span className="mono">%{item.giniImportance.toFixed(1)}</span>
                      </div>
                    </td>
                    <td className="mono">
                      {item.discriminationIndex >= 0 ? '+' : ''}
                      {item.discriminationIndex.toFixed(2)}
                    </td>
                    <td className="mono">
                      {item.minDepth === null
                        ? 'Kullanılmadı'
                        : item.minDepth === 0
                          ? 'Kök (Derinlik 0)'
                          : `Derinlik ${item.minDepth}`}
                    </td>
                    {CEFR_LEVELS.map((lvl) => {
                      const rate = item.levelCorrectRates[lvl];
                      const alpha = 0.08 + rate * 0.45;
                      return (
                        <td
                          key={lvl}
                          className="matrix-cell"
                          style={{ background: `rgba(124, 92, 255, ${alpha.toFixed(2)})` }}
                        >
                          %{Math.round(rate * 100)}
                        </td>
                      );
                    })}
                    <td>
                      <span className={`pill ${status.cls}`}>{status.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
