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

  return (
    <section className="kpi-strip" aria-label="Model özet göstergeleri">
      <article className="kpi-card">
        <span className="kpi-label">
          <CheckCircle2 size={14} aria-hidden="true" />
          Tam Seviye Uyuşması
        </span>
        <strong className="kpi-value">
          %{(evaluation.exactAccuracy * 100).toFixed(1)}
        </strong>
        <span className="kpi-hint">
          60 soruluk uzun sınavla birebir ({evaluation.testSize} test öğrencisi)
        </span>
      </article>

      <article className="kpi-card">
        <span className="kpi-label">
          <Compass size={14} aria-hidden="true" />
          ±1 Seviye Uyuşması
        </span>
        <strong className="kpi-value">
          %{(evaluation.withinOneAccuracy * 100).toFixed(1)}
        </strong>
        <span className="kpi-hint">En fazla komşu seviye sapması</span>
      </article>

      <article className="kpi-card">
        <span className="kpi-label">
          <Sparkles size={14} aria-hidden="true" />
          En Ayırt Edici Soru
        </span>
        <strong className="kpi-value">
          {topMeta ? topMeta.code : '—'}
        </strong>
        <span className="kpi-hint">
          {topMeta && topQ
            ? `%${topQ.giniImportance.toFixed(1)} Gini önemi · ${topMeta.targetLevel} eşiği`
            : 'Bölünme yok (tek sınıf)'}
        </span>
      </article>

      <article className="kpi-card">
        <span className="kpi-label">
          <Layers size={14} aria-hidden="true" />
          Ortalama Soru Tasarrufu
        </span>
        <strong className="kpi-value">
          {evaluation.averageQuestionsAsked.toFixed(1)} / 60
        </strong>
        <span className="kpi-hint">
          Uyarlanabilir modda %{((1 - evaluation.averageQuestionsAsked / 60) * 100).toFixed(0)} daha kısa
        </span>
      </article>
    </section>
  );
}
