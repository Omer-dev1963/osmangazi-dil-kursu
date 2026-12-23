import { CheckCircle2, Compass, Layers, Sparkles } from 'lucide-react';
import { QUESTIONS } from '../data/osmangaziDataset';
import { TrainedPlacementModel } from '../types/placement';

interface KpiStripProps {
  model: TrainedPlacementModel;
}

export function KpiStrip({ model }: KpiStripProps) {
  const { evaluation, importances } = model;
  const topQ = importances[0];
  const topMeta = topQ && topQ.giniImportance > 0 ? QUESTIONS[topQ.questionIndex] : null;
  const savedPct = Math.round((1 - evaluation.averageQuestionsAsked / 60) * 100);

  return (
    <section className="kpi-strip" aria-label="Model özet göstergeleri">
      <article className="kpi-card kpi-purple">
        <span className="kpi-tile" aria-hidden="true">
          <CheckCircle2 size={21} />
        </span>
        <div className="kpi-body">
          <span className="kpi-label">Tam Seviye Uyuşması</span>
          <strong className="kpi-value">%{(evaluation.exactAccuracy * 100).toFixed(1)}</strong>
          <span className="kpi-hint">{evaluation.testSize} test öğrencisi (60 soru)</span>
        </div>
      </article>

      <article className="kpi-card kpi-mint">
        <span className="kpi-tile" aria-hidden="true">
          <Compass size={21} />
        </span>
        <div className="kpi-body">
          <span className="kpi-label">±1 Seviye Uyuşması</span>
          <strong className="kpi-value">%{(evaluation.withinOneAccuracy * 100).toFixed(1)}</strong>
          <span className="kpi-hint">En fazla komşu seviye farkı</span>
        </div>
      </article>

      <article className="kpi-card kpi-purple">
        <span className="kpi-tile" aria-hidden="true">
          <Sparkles size={21} />
        </span>
        <div className="kpi-body">
          <span className="kpi-label">En Ayırt Edici Soru</span>
          <strong className="kpi-value">{topMeta ? topMeta.code : '—'}</strong>
          <span className="kpi-hint">
            {topMeta && topQ
              ? `%${topQ.giniImportance.toFixed(1)} Gini · ${topMeta.targetLevel} eşiği`
              : 'Bölünme yok'}
          </span>
        </div>
      </article>

      <article className="kpi-card kpi-peach">
        <span className="kpi-tile" aria-hidden="true">
          <Layers size={21} />
        </span>
        <div className="kpi-body">
          <span className="kpi-label">Ortalama Soru Sayısı</span>
          <strong className="kpi-value">
            {evaluation.averageQuestionsAsked.toFixed(1)}
            <small> / 60</small>
          </strong>
          <span className="kpi-hint">%{savedPct} daha hızlı yerleştirme</span>
        </div>
      </article>
    </section>
  );
}
