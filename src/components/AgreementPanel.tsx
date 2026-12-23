import { useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { CEFR_LEVELS, StudentRecord, TrainedPlacementModel } from '../types/placement';
import { ClassDistributionCard } from './ClassDistributionCard';

interface AgreementPanelProps {
  model: TrainedPlacementModel;
  onInspectStudent: (student: StudentRecord) => void;
}

export function AgreementPanel({ model, onInspectStudent }: AgreementPanelProps) {
  const [showAllMisclassified, setShowAllMisclassified] = useState(false);
  const { evaluation } = model;
  const visibleMisclassified = showAllMisclassified
    ? evaluation.misclassified
    : evaluation.misclassified.slice(0, 6);
  const maxCell = Math.max(
    1,
    ...evaluation.confusionMatrix.flatMap((row) => row),
  );

  return (
    <div className="panel-inner">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Uzun Sınavla (60 Soru) Uyuşma Analizi</h2>
            <p className="card-subtitle">
              Model {evaluation.trainSize} öğrenci ile eğitildi ve hiç görmediği{' '}
              <strong>{evaluation.testSize} test öğrencisi</strong> üzerinde 60 soruluk uzun sınav
              seviyeleriyle karşılaştırıldı.
            </p>
          </div>
          <span className="pill pill-accent mono">
            Macro F1: %{(evaluation.macroF1 * 100).toFixed(1)}
          </span>
        </div>

        <div className="callout callout-accent" style={{ marginBlockEnd: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>
              Kısa test tahminleri, 60 soruluk sınavla{' '}
              <strong className="mono">%{(evaluation.exactAccuracy * 100).toFixed(1)}</strong>{' '}
              oranında birebir;{' '}
              <strong className="mono">%{(evaluation.withinOneAccuracy * 100).toFixed(1)}</strong>{' '}
              oranında en fazla ±1 seviye farkla uyuşuyor.
            </span>
          </div>
        </div>

        <div
          className="scroll-region"
          tabIndex={0}
          role="region"
          aria-labelledby="confusion-caption"
        >
          <table className="data-table">
            <caption id="confusion-caption">
              Karmaşıklık Matrisi (Confusion Matrix): Satırlar 60 soruluk gerçek seviye, sütunlar
              kısa test tahmini
            </caption>
            <thead>
              <tr>
                <th scope="col">Gerçek \ Tahmin</th>
                {CEFR_LEVELS.map((lvl) => (
                  <th key={lvl} scope="col" className="matrix-cell">
                    {lvl}
                  </th>
                ))}
                <th scope="col" className="matrix-cell">
                  Toplam
                </th>
              </tr>
            </thead>
            <tbody>
              {CEFR_LEVELS.map((actualLvl, rowIdx) => {
                const row = evaluation.confusionMatrix[rowIdx];
                const rowSum = row.reduce((a, b) => a + b, 0);
                return (
                  <tr key={actualLvl}>
                    <th scope="row">
                      <span className={`cefr-badge cefr-${actualLvl}`}>{actualLvl}</span>
                    </th>
                    {row.map((val, colIdx) => {
                      const isDiag = rowIdx === colIdx;
                      const alpha = val > 0 ? 0.14 + (val / maxCell) * 0.42 : 0;
                      const bg =
                        val === 0
                          ? 'transparent'
                          : isDiag
                            ? `rgba(22, 181, 150, ${alpha.toFixed(2)})`
                            : `rgba(248, 144, 53, ${Math.min(0.42, alpha).toFixed(2)})`;
                      return (
                        <td
                          key={CEFR_LEVELS[colIdx]}
                          className="matrix-cell"
                          style={{ background: bg }}
                          aria-label={`Gerçek ${actualLvl}, Tahmin ${CEFR_LEVELS[colIdx]}: ${val} öğrenci`}
                        >
                          {val}
                        </td>
                      );
                    })}
                    <td className="matrix-cell" style={{ color: 'var(--text-muted)' }}>
                      {rowSum}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Seviye Bazlı Başarım (A1–C1)</h3>
              <p className="card-subtitle">Her CEFR seviyesinde kesinlik, duyarlılık ve F1</p>
            </div>
          </div>

          <div
            className="scroll-region"
            tabIndex={0}
            role="region"
            aria-labelledby="per-level-caption"
          >
            <table className="data-table">
              <caption id="per-level-caption">
                Test setindeki her CEFR düzeyi için sınıflandırma metrikleri
              </caption>
              <thead>
                <tr>
                  <th scope="col">Seviye</th>
                  <th scope="col">Öğrenci</th>
                  <th scope="col">Kesinlik</th>
                  <th scope="col">Duyarlılık</th>
                  <th scope="col">F1</th>
                  <th scope="col">±1 Uyuşma</th>
                </tr>
              </thead>
              <tbody>
                {evaluation.perLevel.map((m) => (
                  <tr key={m.level}>
                    <th scope="row">
                      <span className={`cefr-badge cefr-${m.level}`}>{m.level}</span>
                    </th>
                    <td className="mono">{m.support}</td>
                    <td className="mono">%{(m.precision * 100).toFixed(0)}</td>
                    <td className="mono">%{(m.recall * 100).toFixed(0)}</td>
                    <td className="mono">
                      <strong>%{(m.f1 * 100).toFixed(0)}</strong>
                    </td>
                    <td className="mono">
                      {m.support > 0 ? `%${((m.withinOneLevel / m.support) * 100).toFixed(0)}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Fark Oluşan Sınır Örnekleri</h3>
              <p className="card-subtitle">
                Kısa test ile uzun sınav arasında fark çıkan test öğrencileri ({evaluation.misclassified.length} kayıt)
              </p>
            </div>
          </div>

          {evaluation.misclassified.length === 0 ? (
            <div className="callout callout-accent">
              Mevcut test ayrımında tüm öğrenciler 60 soruluk sınavla birebir eşleşti.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {visibleMisclassified.map((item, idx) => (
                <div
                  key={`${item.student.id}-${idx}`}
                  className="path-step"
                  style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)' }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.35rem', flex: '1 1 220px' }}>
                    <AlertTriangle size={15} color="var(--amber)" aria-hidden="true" />
                    <strong className="mono">#{item.student.id}</strong>
                    <span className={`cefr-badge cefr-${item.student.longExamLevel}`}>
                      Uzun: {item.student.longExamLevel}
                    </span>
                    <span className={`cefr-badge cefr-${item.predicted}`}>
                      Tahmin: {item.predicted}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      ({item.levelGap} seviye fark · %{(item.confidence * 100).toFixed(0)} güven)
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onInspectStudent(item.student)}
                  >
                    <span>İncele</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                </div>
              ))}
              {evaluation.misclassified.length > 6 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setShowAllMisclassified((prev) => !prev)}
                >
                  {showAllMisclassified
                    ? 'Daha Az Göster'
                    : `Tümünü Göster (${evaluation.misclassified.length} kayıt)`}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <ClassDistributionCard model={model} />
    </div>
  );
}
