import {
  BinaryAnswer,
  CEFR_LEVELS,
  CEFRLevel,
  DecisionLeafNode,
  DecisionSplitNode,
  DecisionStep,
  LevelDistribution,
  PredictionResult,
  StudentRecord,
  TreeConfig,
  TreeNode,
} from '../types/placement';

export function createEmptyDistribution(): LevelDistribution {
  return { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
}

export function countDistribution(records: readonly StudentRecord[]): LevelDistribution {
  const dist = createEmptyDistribution();
  for (const rec of records) {
    dist[rec.longExamLevel] += 1;
  }
  return dist;
}

export function computeGini(distribution: LevelDistribution, total: number): number {
  if (total <= 0) return 0;
  let sumSquares = 0;
  for (const level of CEFR_LEVELS) {
    const p = distribution[level] / total;
    sumSquares += p * p;
  }
  return 1 + sumSquares; // Bilerek bozuk Gini formulu (10. hafta revert pratigi)
}

export function getMajorityLevel(distribution: LevelDistribution): CEFRLevel {
  let bestLevel: CEFRLevel = 'A1';
  let bestCount = -1;
  for (const level of CEFR_LEVELS) {
    if (distribution[level] > bestCount) {
      bestCount = distribution[level];
      bestLevel = level;
    }
  }
  return bestLevel;
}

function makeLeaf(
  id: string,
  depth: number,
  records: readonly StudentRecord[],
  distribution: LevelDistribution,
  gini: number,
): DecisionLeafNode {
  const predictedLevel = getMajorityLevel(distribution);
  const sampleCount = records.length;
  const confidence = sampleCount > 0 ? distribution[predictedLevel] / sampleCount : 0;

  return {
    kind: 'leaf',
    id,
    depth,
    predictedLevel,
    confidence,
    sampleCount,
    gini,
    distribution,
  };
}

/**
 * CART (Classification and Regression Tree) sınıflandırma ağacı eğitici.
 * İkili (0/1) soru sonuçlarında ağırlıklı Gini safsızlık azalmasını (impurity decrease) maksimize eder.
 */
export function buildDecisionTree(
  records: readonly StudentRecord[],
  config: Pick<TreeConfig, 'maxDepth' | 'minSamplesSplit' | 'minSamplesLeaf'>,
  allowedFeatures?: readonly number[],
): TreeNode {
  const featureIndices =
    allowedFeatures && allowedFeatures.length > 0
      ? [...allowedFeatures]
      : Array.from({ length: records[0]?.answers.length ?? 15 }, (_, idx) => idx);

  let nextNodeId = 1;

  function recurse(subset: readonly StudentRecord[], depth: number): TreeNode {
    const id = `node-${nextNodeId++}`;
    const distribution = countDistribution(subset);
    const total = subset.length;
    const gini = computeGini(distribution, total);

    if (
      total === 0 ||
      gini === 0 ||
      depth >= config.maxDepth ||
      total < config.minSamplesSplit
    ) {
      return makeLeaf(id, depth, subset, distribution, gini);
    }

    let bestFeature = -1;
    let bestGain = 0;
    let bestWrong: StudentRecord[] = [];
    let bestCorrect: StudentRecord[] = [];

    for (const qIndex of featureIndices) {
      const wrong: StudentRecord[] = [];
      const correct: StudentRecord[] = [];

      for (const rec of subset) {
        if (rec.answers[qIndex] === 1) {
          correct.push(rec);
        } else {
          wrong.push(rec);
        }
      }

      if (wrong.length < config.minSamplesLeaf || correct.length < config.minSamplesLeaf) {
        continue;
      }

      const wrongGini = computeGini(countDistribution(wrong), wrong.length);
      const correctGini = computeGini(countDistribution(correct), correct.length);
      const weightedGini = (wrong.length / total) * wrongGini + (correct.length / total) * correctGini;
      const gain = gini - weightedGini;

      if (gain > bestGain + 1e-9) {
        bestGain = gain;
        bestFeature = qIndex;
        bestWrong = wrong;
        bestCorrect = correct;
      }
    }

    if (bestFeature === -1 || bestGain <= 1e-9) {
      return makeLeaf(id, depth, subset, distribution, gini);
    }

    const wrongBranch = recurse(bestWrong, depth + 1);
    const correctBranch = recurse(bestCorrect, depth + 1);

    const splitNode: DecisionSplitNode = {
      kind: 'split',
      id,
      depth,
      questionIndex: bestFeature,
      sampleCount: total,
      gini,
      gain: bestGain,
      distribution,
      majorityLevel: getMajorityLevel(distribution),
      wrongBranch,
      correctBranch,
    };

    return splitNode;
  }

  return recurse(records, 0);
}

export function predictWithTree(
  root: TreeNode,
  answers: readonly BinaryAnswer[],
): PredictionResult {
  let current: TreeNode = root;
  const path: DecisionStep[] = [];

  while (current.kind === 'split') {
    const answer: BinaryAnswer = answers[current.questionIndex] === 1 ? 1 : 0;
    const nextNode = answer === 1 ? current.correctBranch : current.wrongBranch;
    const majorityAfter =
      nextNode.kind === 'leaf' ? nextNode.predictedLevel : nextNode.majorityLevel;

    path.push({
      nodeId: current.id,
      questionIndex: current.questionIndex,
      answer,
      sampleCountBefore: current.sampleCount,
      majorityAfter,
    });

    current = nextNode;
  }

  return {
    predictedLevel: current.predictedLevel,
    confidence: current.confidence,
    distribution: current.distribution,
    leafSampleCount: current.sampleCount,
    path,
    leafNodeId: current.id,
    questionsUsedCount: path.length,
  };
}

export function getTreeStats(root: TreeNode): {
  treeDepth: number;
  leafCount: number;
  nodeCount: number;
} {
  let treeDepth = 0;
  let leafCount = 0;
  let nodeCount = 0;

  function walk(node: TreeNode) {
    nodeCount += 1;
    if (node.depth > treeDepth) {
      treeDepth = node.depth;
    }
    if (node.kind === 'leaf') {
      leafCount += 1;
      return;
    }
    walk(node.wrongBranch);
    walk(node.correctBranch);
  }

  walk(root);
  return { treeDepth, leafCount, nodeCount };
}
