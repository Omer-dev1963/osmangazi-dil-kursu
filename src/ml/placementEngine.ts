import {
  BinaryAnswer,
  CEFRLevel,
  DecisionStep,
  PredictionResult,
  QuestionCountCurvePoint,
  StudentRecord,
  TrainedPlacementModel,
  TreeConfig,
  TreeNode,
} from '../types/placement';
import { buildDecisionTree, getTreeStats } from './decisionTree';
import {
  computeQuestionImportances,
  evaluateTree,
  stratifiedTrainTestSplit,
} from './evaluation';

const CURVE_BUCKETS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15] as const;

/**
 * En ayırt edici ilk N soru kullanıldığında uzun sınavla uyuşmanın nasıl değiştiğini ölçer.
 */
export function buildQuestionCountCurve(
  train: readonly StudentRecord[],
  test: readonly StudentRecord[],
  rankedQuestionIndices: readonly number[],
  config: Pick<TreeConfig, 'maxDepth' | 'minSamplesSplit' | 'minSamplesLeaf'>,
): QuestionCountCurvePoint[] {
  const maxQ = rankedQuestionIndices.length;
  const buckets = CURVE_BUCKETS.filter((k) => k <= maxQ);

  return buckets.map((count) => {
    const selected = rankedQuestionIndices.slice(0, count);
    const subTree = buildDecisionTree(train, config, selected);
    const subEval = evaluateTree(subTree, train, test);
    return {
      questionCount: count,
      exactAccuracy: subEval.exactAccuracy,
      withinOneAccuracy: subEval.withinOneAccuracy,
      selectedQuestionIndices: selected,
    };
  });
}

export function trainPlacementModel(
  records: readonly StudentRecord[],
  config: TreeConfig,
): TrainedPlacementModel {
  const { train, test } = stratifiedTrainTestSplit(records, config.testRatio);
  const root = buildDecisionTree(train, config);
  const evaluation = evaluateTree(root, train, test);
  const questionCount = records[0]?.answers.length ?? 15;
  const importances = computeQuestionImportances(root, records, questionCount);
  const rankedIndices = importances.map((item) => item.questionIndex);
  const questionCountCurve = buildQuestionCountCurve(train, test, rankedIndices, config);
  const stats = getTreeStats(root);

  return {
    root,
    config,
    evaluation,
    importances,
    questionCountCurve,
    ...stats,
    totalStudents: records.length,
  };
}

export type AdaptiveWalkState =
  | {
      done: false;
      nextQuestionIndex: number;
      currentNodeId: string;
      currentMajority: CEFRLevel;
      sampleCount: number;
      path: DecisionStep[];
      estimatedRemainingMax: number;
    }
  | {
      done: true;
      result: PredictionResult;
    };

function getSubtreeMaxDepth(node: TreeNode): number {
  if (node.kind === 'leaf') return 0;
  return 1 + Math.max(getSubtreeMaxDepth(node.wrongBranch), getSubtreeMaxDepth(node.correctBranch));
}

/**
 * Danışmanın sadece karar ağacının gerektirdiği 3-5 kritik soruyu sorarak seviye belirlemesini sağlar.
 */
export function walkAdaptiveTree(
  root: TreeNode,
  answered: Partial<Record<number, BinaryAnswer>>,
): AdaptiveWalkState {
  let current: TreeNode = root;
  const path: DecisionStep[] = [];

  while (current.kind === 'split') {
    const response = answered[current.questionIndex];
    if (response === undefined) {
      return {
        done: false,
        nextQuestionIndex: current.questionIndex,
        currentNodeId: current.id,
        currentMajority: current.majorityLevel,
        sampleCount: current.sampleCount,
        path,
        estimatedRemainingMax: getSubtreeMaxDepth(current),
      };
    }

    const nextNode = response === 1 ? current.correctBranch : current.wrongBranch;
    const majorityAfter =
      nextNode.kind === 'leaf' ? nextNode.predictedLevel : nextNode.majorityLevel;

    path.push({
      nodeId: current.id,
      questionIndex: current.questionIndex,
      answer: response,
      sampleCountBefore: current.sampleCount,
      majorityAfter,
    });

    current = nextNode;
  }

  return {
    done: true,
    result: {
      predictedLevel: current.predictedLevel,
      confidence: current.confidence,
      distribution: current.distribution,
      leafSampleCount: current.sampleCount,
      path,
      leafNodeId: current.id,
      questionsUsedCount: path.length,
    },
  };
}
