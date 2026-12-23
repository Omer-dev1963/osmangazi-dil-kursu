import { Users } from 'lucide-react';
import { CEFR_INFO } from '../data/osmangaziDataset';
import { CEFR_LEVELS, TrainedPlacementModel } from '../types/placement';

interface ClassDistributionCardProps {
  model: TrainedPlacementModel;
}

const MAX_STUDENTS_PER_CLASS = 14;

/**
 * Kurs danışmanları için test setindeki tahmini sınıf dağılımını ve önerilen şube sayısını özetler.
 */
export function ClassDistributionCard({ model }: ClassDistributionCardProps) {
  const { confusionMatrix, testSize } = model.evaluation;

  const predictedCounts = CEFR_LEVELS.map((level, colIdx) => {
    let count = 0;
    for (let rowIdx = 0; rowIdx < confusionMatrix.length; rowIdx++) {
      count += confusionMatrix[rowIdx][colIdx];
    }
    const share = testSize > 0 ? (count / testSize) * 100 : 0;
    const projectedFor100 = Math.round(share);
    const suggestedRooms = Math.max(1, Math.ceil(projectedFor100 / MAX_STUDENTS_PER_CLASS));
    return {
      level,
      count,
      share,
      projectedFor100,
      suggestedRooms,
    };
  });

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Tahmini Sınıf &amp; Şube Planlaması (100 Kayıt Projeksiyonu)</h3>
          <p className="card-subtitle">
            Kısa test tahminlerine göre her 100 yeni kayıt için Osmangazi Dil Kursu&apos;nda
            açılması önerilen şube sayısı (maksimum {MAX_STUDENTS_PER_CLASS} kişi / sınıf).
          </p>
        </div>
        <span className="pill pill-accent mono">
          <Users size={14} aria-hidden="true" />
          Maks. {MAX_STUDENTS_PER_CLASS} kişi/şube
        </span>
      </div>

      <div className="kpi-strip">
        {predictedCounts.map((item) => (
          <article
            key={item.level}
            className="kpi-card"
            style={{
              background: 'var(--bg-canvas)',
              flexDirection: 'column',
              alignItems: 'stretch',
              gap: '0.35rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className={`cefr-badge cefr-${item.level}`}>{item.level}</span>
              <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                %{item.share.toFixed(1)}
              </span>
            </div>
            <strong className="kpi-value" style={{ fontSize: '1.2rem', marginTop: '0.2rem' }}>
              {item.suggestedRooms} şube
            </strong>
            <span className="kpi-hint">
              ~{item.projectedFor100} öğrenci · {CEFR_INFO[item.level].recommendedGroup}
            </span>
          </article>
        ))}
      </div>
    </div>
  );
}
