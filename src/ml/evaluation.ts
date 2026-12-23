import {
  CEFR_LEVELS,
  CEFRLevel,
  EvaluationSummary,
  LevelMetrics,
  MisclassifiedCase,
  QuestionImportance,
  StudentRecord,
  TreeNode,
} from '../types/placement';
import { predictWithTree } from './decisionTree';

export function levelToIndex(level: CEFRLevel): number {
  return CEFR_LEVELS.indexOf(level);
}

/**
 * Her CEFR seviyesini dengeli koruyarak deterministik eğitim/test ayrımı yapar.
 */
export function stratifiedTrainTestSplit(
  records: readonly StudentRecord[],
  testRatio: number,
): { train: StudentRecord[]; test: StudentRecord[] } {
  const clampedRatio = Math.min(0.45, Math.max(0.1, testRatio));
  const buckets: Record<CEFRLevel, StudentRecord[]> = {
    A1: [],
    A2: [],
    B1: [],
    B2: [],
    C1: [],
  };

  for (const record of records) {
    buckets[record.longExamLevel].push(record);
  }

  const train: StudentRecord[] = [];
  const test: StudentRecord[] = [];

  for (const level of CEFR_LEVELS) {
    const group = buckets[level];
    if (group.length === 0) continue;

    const testCount = Math.max(1, Math.round(group.length * clampedRatio));
    const step = group.length / testCount;
    const testIndices = new Set<number>();

    for (let i = 0; i < testCount && testIndices.size < group.length - 1; i++) {
      const idx = Math.min(group.length - 1, Math.floor((i + 0.5) * step));
      testIndices.add(idx);
    }

    group.forEach((rec, idx) => {
      if (testIndices.has(idx)) {
        test.push(rec);
      } else {
        train.push(rec);
      }
    });
  }

  return { train, test };
}

/**
 * Eğitilmiş karar ağacını uzun sınav (60 soruluk gerçek seviye) sonuçlarıyla test seti üzerinde karşılaştırır.
 */
export function evaluateTree(
  root: TreeNode,
  trainRecords: readonly StudentRecord[],
  testRecords: readonly StudentRecord[],
): EvaluationSummary {
  const size = CEFR_LEVELS.length;
  const confusionMatrix: number[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 0),
  );

  let exactMatches = 0;
  let withinOneMatches = 0;
  let totalQuestionsAsked = 0;
  const misclassified: MisclassifiedCase[] = [];

  for (const student of testRecords) {
    const prediction = predictWithTree(root, student.answers);
    const actualIdx = levelToIndex(student.longExamLevel);
    const predIdx = levelToIndex(prediction.predictedLevel);

    confusionMatrix[actualIdx][predIdx] += 1;
    totalQuestionsAsked += prediction.questionsUsedCount;

    const gap = Math.abs(actualIdx - predIdx);
    if (gap === 0) {
      exactMatches += 1;
    } else {
      misclassified.push({
        student,
        predicted: prediction.predictedLevel,
        confidence: prediction.confidence,
        levelGap: gap,
      });
    }
    if (gap <= 1) {
      withinOneMatches += 1;
    }
  }

  const perLevel: LevelMetrics[] = CEFR_LEVELS.map((level, idx) => {
    const row = confusionMatrix[idx];
    const support = row.reduce((acc, v) => acc + v, 0);
    const exactCorrect = row[idx];
    let predictedTotal = 0;
    for (let r = 0; r < size; r++) {
      predictedTotal += confusionMatrix[r][idx];
    }

    let withinOneLevel = exactCorrect;
    if (idx > 0) withinOneLevel += row[idx - 1];
    if (idx < size - 1) withinOneLevel += row[idx + 1];

    const precision = predictedTotal > 0 ? exactCorrect / predictedTotal : 0;
    const recall = support > 0 ? exactCorrect / support : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    return {
      level,
      support,
      precision,
      recall,
      f1,
      exactCorrect,
      withinOneLevel,
    };
  });

  const activeLevels = perLevel.filter((m) => m.support > 0);
  const macroF1 =
    activeLevels.length > 0
      ? activeLevels.reduce((acc, m) => acc + m.f1, 0) / activeLevels.length
      : 0;

  const testSize = testRecords.length;
  return {
    trainSize: trainRecords.length,
    testSize,
    exactAccuracy: testSize > 0 ? exactMatches / testSize : 0,
    withinOneAccuracy: testSize > 0 ? withinOneMatches / testSize : 0,
    macroF1,
    averageQuestionsAsked: testSize > 0 ? totalQuestionsAsked / testSize : 0,
    confusionMatrix,
    perLevel,
    misclassified: misclassified.sort((a, b) => b.levelGap - a.levelGap),
  };
}

/**
 * Karar ağacındaki ağırlıklı Gini kazancını ve psikometrik ayırt edicilik indeksini hesaplar.
 */
export function computeQuestionImportances(
  root: TreeNode,
  records: readonly StudentRecord[],
  questionCount = 15,
): QuestionImportance[] {
  const rawGains = Array.from({ length: questionCount }, () => 0);
  const splitCounts = Array.from({ length: questionCount }, () => 0);
  const minDepths: Array<number | null> = Array.from({ length: questionCount }, () => null);

  function walk(node: TreeNode) {
    if (node.kind === 'leaf') return;
    const qIdx = node.questionIndex;
    if (qIdx >= 0 && qIdx < questionCount) {
      rawGains[qIdx] += node.sampleCount * node.gain;
      splitCounts[qIdx] += 1;
      if (minDepths[qIdx] === null || node.depth < minDepths[qIdx]) {
        minDepths[qIdx] = node.depth;
      }
    }
    walk(node.wrongBranch);
    walk(node.correctBranch);
  }

  walk(root);

  const totalRawGain = rawGains.reduce((acc, v) => acc + v, 0);

  const levelTotals: Record<CEFRLevel, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
  const levelCorrects: Array<Record<CEFRLevel, number>> = Array.from(
    { length: questionCount },
    () => ({ A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 }),
  );

  for (const rec of records) {
    levelTotals[rec.longExamLevel] += 1;
    for (let q = 0; q < questionCount; q++) {
      if (rec.answers[q] === 1) {
        levelCorrects[q][rec.longExamLevel] += 1;
      }
    }
  }

  const importances: QuestionImportance[] = Array.from({ length: questionCount }, (_, qIdx) => {
    const rates: Record<CEFRLevel, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
    for (const level of CEFR_LEVELS) {
      rates[level] = levelTotals[level] > 0 ? levelCorrects[qIdx][level] / levelTotals[level] : 0;
    }

    const upperMean = (rates.B2 + rates.C1) / 2;
    const lowerMean = (rates.A1 + rates.A2) / 2;
    const discriminationIndex = upperMean - lowerMean;

    return {
      questionIndex: qIdx,
      giniImportance: totalRawGain > 0 ? (rawGains[qIdx] / totalRawGain) * 100 : 0,
      rawGain: rawGains[qIdx],
      splitCount: splitCounts[qIdx],
      minDepth: minDepths[qIdx],
      discriminationIndex,
      levelCorrectRates: rates,
    };
  });

  return importances.sort((a, b) => {
    if (Math.abs(b.giniImportance - a.giniImportance) > 1e-6) {
      return b.giniImportance - a.giniImportance;
    }
    return b.discriminationIndex - a.discriminationIndex;
  });
}
