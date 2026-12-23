export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export const CEFR_LEVELS: readonly CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;

export interface CEFRLevelInfo {
  code: CEFRLevel;
  title: string;
  trLabel: string;
  recommendedGroup: string;
  weeklyHours: string;
  summary: string;
}

export type QuestionSkill = 'Dilbilgisi' | 'Kelime' | 'Okuma' | 'Kullanım';

export interface QuestionMeta {
  index: number;
  id: string;
  code: string;
  skill: QuestionSkill;
  targetLevel: CEFRLevel;
  topic: string;
  sampleDescription: string;
}

export type BinaryAnswer = 0 | 1;

export interface StudentRecord {
  id: string;
  answers: BinaryAnswer[];
  longExamLevel: CEFRLevel;
  isInstructorSample?: boolean;
}

export type LevelDistribution = Record<CEFRLevel, number>;

export interface DecisionSplitNode {
  kind: 'split';
  id: string;
  depth: number;
  questionIndex: number;
  sampleCount: number;
  gini: number;
  gain: number;
  distribution: LevelDistribution;
  majorityLevel: CEFRLevel;
  wrongBranch: TreeNode;
  correctBranch: TreeNode;
}

export interface DecisionLeafNode {
  kind: 'leaf';
  id: string;
  depth: number;
  predictedLevel: CEFRLevel;
  confidence: number;
  sampleCount: number;
  gini: number;
  distribution: LevelDistribution;
}

export type TreeNode = DecisionSplitNode | DecisionLeafNode;

export interface TreeConfig {
  maxDepth: number;
  minSamplesSplit: number;
  minSamplesLeaf: number;
  testRatio: number;
}

export interface DecisionStep {
  nodeId: string;
  questionIndex: number;
  answer: BinaryAnswer;
  sampleCountBefore: number;
  majorityAfter: CEFRLevel;
}

export interface PredictionResult {
  predictedLevel: CEFRLevel;
  rawTreeLevel?: CEFRLevel;
  guardrailNote?: string;
  confidence: number;
  distribution: LevelDistribution;
  leafSampleCount: number;
  path: DecisionStep[];
  leafNodeId: string;
  questionsUsedCount: number;
}

export interface QuestionImportance {
  questionIndex: number;
  giniImportance: number;
  rawGain: number;
  splitCount: number;
  minDepth: number | null;
  discriminationIndex: number;
  levelCorrectRates: Record<CEFRLevel, number>;
}

export interface LevelMetrics {
  level: CEFRLevel;
  support: number;
  precision: number;
  recall: number;
  f1: number;
  exactCorrect: number;
  withinOneLevel: number;
}

export interface MisclassifiedCase {
  student: StudentRecord;
  predicted: CEFRLevel;
  confidence: number;
  levelGap: number;
}

export interface EvaluationSummary {
  trainSize: number;
  testSize: number;
  exactAccuracy: number;
  withinOneAccuracy: number;
  macroF1: number;
  averageQuestionsAsked: number;
  confusionMatrix: number[][];
  perLevel: LevelMetrics[];
  misclassified: MisclassifiedCase[];
}

export interface QuestionCountCurvePoint {
  questionCount: number;
  exactAccuracy: number;
  withinOneAccuracy: number;
  selectedQuestionIndices: number[];
}

export interface TrainedPlacementModel {
  root: TreeNode;
  config: TreeConfig;
  evaluation: EvaluationSummary;
  importances: QuestionImportance[];
  questionCountCurve: QuestionCountCurvePoint[];
  treeDepth: number;
  leafCount: number;
  nodeCount: number;
  totalStudents: number;
}
