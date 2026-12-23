import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DATASET,
  DEFAULT_TREE_CONFIG,
  INSTRUCTOR_SAMPLE_RECORDS,
} from '../data/osmangaziDataset';
import { computeGini, countDistribution, predictWithTree } from './decisionTree';
import { trainPlacementModel, walkAdaptiveTree } from './placementEngine';

describe('CART Decision Tree & Osmangazi Placement Engine', () => {
  const model = trainPlacementModel(DEFAULT_DATASET, DEFAULT_TREE_CONFIG);

  it('computes Gini impurity accurately for pure and uniform distributions', () => {
    expect(computeGini({ A1: 10, A2: 0, B1: 0, B2: 0, C1: 0 }, 10)).toBe(0);
    expect(computeGini({ A1: 5, A2: 5, B1: 0, B2: 0, C1: 0 }, 10)).toBeCloseTo(0.5, 5);
    expect(computeGini({ A1: 2, A2: 2, B1: 2, B2: 2, C1: 2 }, 10)).toBeCloseTo(0.8, 5);
  });

  it('contains exact instructor sample records 301 (A2) and 302 (B2)', () => {
    const s301 = DEFAULT_DATASET.find((r) => r.id === '301');
    const s302 = DEFAULT_DATASET.find((r) => r.id === '302');
    expect(s301).toBeDefined();
    expect(s302).toBeDefined();
    expect(s301?.longExamLevel).toBe('A2');
    expect(s302?.longExamLevel).toBe('B2');
    expect(DEFAULT_DATASET.length).toBe(260);

    const dist = countDistribution(DEFAULT_DATASET);
    expect(dist.A1).toBeGreaterThanOrEqual(45);
    expect(dist.C1).toBeGreaterThanOrEqual(45);
  });

  it('achieves strong agreement with the 60-question long exam on held-out test set', () => {
    expect(model.evaluation.testSize).toBeGreaterThanOrEqual(50);
    expect(model.evaluation.exactAccuracy).toBeGreaterThanOrEqual(0.75);
    expect(model.evaluation.withinOneAccuracy).toBeGreaterThanOrEqual(0.95);
    expect(model.evaluation.averageQuestionsAsked).toBeLessThanOrEqual(5);
  });

  it('predicts instructor samples 301 and 302 accurately', () => {
    const pred301 = predictWithTree(model.root, INSTRUCTOR_SAMPLE_RECORDS[0].answers);
    const pred302 = predictWithTree(model.root, INSTRUCTOR_SAMPLE_RECORDS[1].answers);

    expect(pred301.predictedLevel).toBe('A2');
    expect(pred302.predictedLevel).toBe('B2');
    expect(pred301.confidence).toBeGreaterThan(0.5);
    expect(pred302.confidence).toBeGreaterThan(0.5);
  });

  it('identifies high-discrimination questions above noisy items (S8 and S12)', () => {
    const s8 = model.importances.find((q) => q.questionIndex === 7);
    const s12 = model.importances.find((q) => q.questionIndex === 11);
    const topQuestion = model.importances[0];

    expect(topQuestion.giniImportance).toBeGreaterThan(10);
    expect(s8?.discriminationIndex ?? 1).toBeLessThan(0.25);
    expect(s12?.discriminationIndex ?? 1).toBeLessThan(0.25);

    const totalGiniPct = model.importances.reduce((sum, q) => sum + q.giniImportance, 0);
    expect(totalGiniPct).toBeCloseTo(100, 1);
  });

  it('walks the adaptive tree to completion in at most maxDepth questions', () => {
    const sampleAnswers = INSTRUCTOR_SAMPLE_RECORDS[1].answers;
    const answered: Partial<Record<number, 0 | 1>> = {};
    let state = walkAdaptiveTree(model.root, answered);
    let steps = 0;

    while (!state.done) {
      answered[state.nextQuestionIndex] = sampleAnswers[state.nextQuestionIndex];
      state = walkAdaptiveTree(model.root, answered);
      steps += 1;
      expect(steps).toBeLessThanOrEqual(DEFAULT_TREE_CONFIG.maxDepth);
    }

    expect(state.result.predictedLevel).toBe('B2');
    expect(state.result.questionsUsedCount).toBe(steps);
  });

  it('builds a valid question-count accuracy curve', () => {
    expect(model.questionCountCurve.length).toBeGreaterThanOrEqual(6);
    const first = model.questionCountCurve[0];
    const last = model.questionCountCurve[model.questionCountCurve.length - 1];
    expect(first.questionCount).toBe(1);
    expect(last.questionCount).toBe(15);
    expect(last.exactAccuracy).toBeGreaterThan(first.exactAccuracy);
  });

  it('handles edge-case single-class and imbalanced small datasets without crashing', () => {
    const singleClass = Array.from({ length: 15 }, (_, idx) => ({
      id: `S-${idx + 1}`,
      answers: INSTRUCTOR_SAMPLE_RECORDS[0].answers,
      longExamLevel: 'A2' as const,
    }));

    const singleModel = trainPlacementModel(singleClass, DEFAULT_TREE_CONFIG);
    expect(singleModel.root.kind).toBe('leaf');
    expect(singleModel.evaluation.exactAccuracy).toBe(1);

    const pred = predictWithTree(singleModel.root, INSTRUCTOR_SAMPLE_RECORDS[0].answers);
    expect(pred.predictedLevel).toBe('A2');
    expect(pred.path).toHaveLength(0);

    const imbalanced = [
      ...singleClass.slice(0, 14),
      {
        id: 'C1-only',
        answers: INSTRUCTOR_SAMPLE_RECORDS[1].answers,
        longExamLevel: 'C1' as const,
      },
    ];
    const imbModel = trainPlacementModel(imbalanced, DEFAULT_TREE_CONFIG);
    expect(imbModel.totalStudents).toBe(15);
    expect(imbModel.evaluation.testSize).toBeGreaterThan(0);
  });

  it('prevents lucky-guess C1/B2 predictions when overall score is only 7/15 with missed foundations', () => {
    // S1=1, S3=1, S7=1, S11=1, S13=1, S14=1, S15=1 (7 doğru, ama temel S2, S4, S5 yanlış!)
    const luckySeven: Array<0 | 1> = [1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1];
    const pred = predictWithTree(model.root, luckySeven);

    expect(pred.predictedLevel).not.toBe('C1');
    expect(pred.predictedLevel).not.toBe('B2');
    expect(['A2', 'B1']).toContain(pred.predictedLevel);
    expect(pred.guardrailNote).toBeDefined();

    // 7/15 ama temeller (S1, S2, S4, S5) sağlamsa en fazla B1 olabilir
    const solidSeven: Array<0 | 1> = [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1];
    const predSolid = predictWithTree(model.root, solidSeven);
    expect(['A2', 'B1']).toContain(predSolid.predictedLevel);
  });
});
