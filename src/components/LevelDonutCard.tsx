import { CEFR_LEVELS, CEFRLevel, StudentRecord } from '../types/placement';

interface LevelDonutCardProps {
  dataset: readonly StudentRecord[];
  title?: string;
  subtitle?: string;
}

const DONUT_COLORS: Record<CEFRLevel, string> = {
  A1: '#2dd4bf',
  A2: '#38bdf8',
  B1: '#8b5cf6',
  B2: '#fbbf24',
  C1: '#f472b6',
};

const LEVEL_NAMES: Record<CEFRLevel, string> = {
  A1: 'Başlangıç',
  A2: 'Temel',
  B1: 'Orta',
  B2: 'Orta Üstü',
  C1: 'İleri',
};

/**
 * Osmangazi Dil Kursu öğrenci veri setindeki tüm kayıtların (eğitim + test)
 * A1-C1 seviye dağılımını tam oranlı halka grafik (donut chart) olarak gösterir.
 */
export function LevelDonutCard({
  dataset,
  title = 'Seviye Dağılımı',
  subtitle,
}: LevelDonutCardProps) {
  const counts: Record<CEFRLevel, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
  for (const student of dataset) {
    counts[student.longExamLevel] += 1;
  }

  const total = dataset.length;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  let accumulated = 0;
  const segments = CEFR_LEVELS.map((level) => {
    const count = counts[level];
    const ratio = total > 0 ? count / total : 0;
    const dash = ratio * circumference;
    const offset = -accumulated;
    accumulated += dash;
    return {
      level,
      count,
      pct: total > 0 ? Math.round(ratio * 100) : 0,
      dash,
      offset,
      color: DONUT_COLORS[level],
    };
  });

  return (
    <section className="card donut-card" aria-label="Öğrenci seviye dağılımı">
      <div className="card-header" style={{ marginBlockEnd: '0.75rem' }}>
        <div>
          <h3 className="card-title">{title}</h3>
          {subtitle && <p className="card-subtitle">{subtitle}</p>}
        </div>
      </div>

      <div className="donut-body">
        <div className="donut-ring">
          <svg viewBox="0 0 160 160" role="img" aria-label={`Toplam ${total} öğrencinin A1-C1 dağılımı`}>
            <circle cx="80" cy="80" r={radius} fill="none" stroke="rgba(148, 163, 184, 0.16)" strokeWidth="18" />
            {segments.map((seg) =>
              seg.count > 0 ? (
                <circle
                  key={seg.level}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={`${Math.max(0, seg.dash - 2.5)} ${circumference}`}
                  strokeDashoffset={seg.offset}
                  strokeLinecap="butt"
                />
              ) : null,
            )}
          </svg>
          <div className="donut-center">
            <strong className="mono">{total}</strong>
            <span>öğrenci</span>
          </div>
        </div>

        <ul className="donut-legend">
          {segments.map((seg) => (
            <li key={seg.level} className="donut-legend-row">
              <span className="donut-swatch" style={{ backgroundColor: seg.color }} aria-hidden="true" />
              <span className="donut-lvl">{seg.level}</span>
              <span className="donut-desc">{LEVEL_NAMES[seg.level]}</span>
              <strong className="mono donut-val">
                {seg.count} <small>(%{seg.pct})</small>
              </strong>
            </li>
          ))}
        </ul>
      </div>

      <p className="donut-foot">
        Osmangazi Dil Kursu&apos;nda A1&apos;den C1&apos;e kadar her seviyede en fazla 14 kişilik
        düzenli sınıflar açılır.
      </p>
    </section>
  );
}
