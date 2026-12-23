import { useMemo, useState } from 'react';
import { AgreementPanel } from './components/AgreementPanel';
import { DatasetPanel } from './components/DatasetPanel';
import { DecisionTreePanel } from './components/DecisionTreePanel';
import { KpiStrip } from './components/KpiStrip';
import { PredictionPanel } from './components/PredictionPanel';
import { QuestionsPanel } from './components/QuestionsPanel';
import { StudentQuizPanel } from './components/StudentQuizPanel';
import { TabKey, TopBar } from './components/TopBar';
import {
  DEFAULT_DATASET,
  DEFAULT_TREE_CONFIG,
  INSTRUCTOR_SAMPLE_RECORDS,
} from './data/osmangaziDataset';
import { predictWithTree } from './ml/decisionTree';
import { trainPlacementModel } from './ml/placementEngine';
import { BinaryAnswer, PredictionResult, StudentRecord, TreeConfig } from './types/placement';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('quiz');
  const [dataset, setDataset] = useState<StudentRecord[]>(() => [...DEFAULT_DATASET]);
  const [isCustomDataset, setIsCustomDataset] = useState(false);
  const [config, setConfig] = useState<TreeConfig>(() => ({ ...DEFAULT_TREE_CONFIG }));

  // Varsayılan olarak müşteri dosyasındaki Örnek 302 (B2) danışman panelinde yüklü başlar
  const [answers, setAnswers] = useState<BinaryAnswer[]>(() => [
    ...INSTRUCTOR_SAMPLE_RECORDS[1].answers,
  ]);
  const [referenceStudent, setReferenceStudent] = useState<StudentRecord | null>(
    INSTRUCTOR_SAMPLE_RECORDS[1],
  );
  const [highlightedPrediction, setHighlightedPrediction] = useState<PredictionResult | null>(
    null,
  );

  const model = useMemo(() => trainPlacementModel(dataset, config), [dataset, config]);

  const currentPrediction = useMemo(
    () => predictWithTree(model.root, answers),
    [model.root, answers],
  );

  function handleInspectStudent(student: StudentRecord) {
    setAnswers([...student.answers]);
    setReferenceStudent(student);
    setHighlightedPrediction(null);
    setActiveTab('predict');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleInspectInTree(prediction: PredictionResult) {
    setHighlightedPrediction(prediction);
    setActiveTab('tree');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="app-shell">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        studentCount={model.totalStudents}
        exactAccuracyPct={model.evaluation.exactAccuracy * 100}
      />

      <main className="main-content">
        {activeTab !== 'quiz' && <KpiStrip model={model} />}

        <div
          role="tabpanel"
          id="panel-quiz"
          aria-labelledby="tab-quiz"
          hidden={activeTab !== 'quiz'}
        >
          {activeTab === 'quiz' && (
            <StudentQuizPanel
              model={model}
              onCompleteQuiz={(quizBinary, quizPred) => {
                setAnswers(quizBinary);
                setReferenceStudent(null);
                setHighlightedPrediction(quizPred);
              }}
              onOpenCounselorMode={() => {
                setActiveTab('predict');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onInspectInTree={handleInspectInTree}
            />
          )}
        </div>

        <div
          role="tabpanel"
          id="panel-predict"
          aria-labelledby="tab-predict"
          hidden={activeTab !== 'predict'}
        >
          {activeTab === 'predict' && (
            <PredictionPanel
              model={model}
              dataset={dataset}
              answers={answers}
              referenceStudent={referenceStudent}
              onChangeAnswers={(next, ref) => {
                setAnswers(next);
                setReferenceStudent(ref);
                setHighlightedPrediction(null);
              }}
              onInspectInTree={handleInspectInTree}
            />
          )}
        </div>

        <div
          role="tabpanel"
          id="panel-agreement"
          aria-labelledby="tab-agreement"
          hidden={activeTab !== 'agreement'}
        >
          {activeTab === 'agreement' && (
            <AgreementPanel model={model} onInspectStudent={handleInspectStudent} />
          )}
        </div>

        <div
          role="tabpanel"
          id="panel-questions"
          aria-labelledby="tab-questions"
          hidden={activeTab !== 'questions'}
        >
          {activeTab === 'questions' && <QuestionsPanel model={model} />}
        </div>

        <div
          role="tabpanel"
          id="panel-tree"
          aria-labelledby="tab-tree"
          hidden={activeTab !== 'tree'}
        >
          {activeTab === 'tree' && (
            <DecisionTreePanel
              model={model}
              activePrediction={highlightedPrediction ?? currentPrediction}
            />
          )}
        </div>

        <div
          role="tabpanel"
          id="panel-dataset"
          aria-labelledby="tab-dataset"
          hidden={activeTab !== 'dataset'}
        >
          {activeTab === 'dataset' && (
            <DatasetPanel
              dataset={dataset}
              isCustomDataset={isCustomDataset}
              config={config}
              onUpdateConfig={(nextConfig) => {
                setConfig(nextConfig);
                setHighlightedPrediction(null);
              }}
              onReplaceDataset={(nextRecords, custom) => {
                setDataset(nextRecords);
                setIsCustomDataset(custom);
                setHighlightedPrediction(null);
              }}
              onInspectStudent={handleInspectStudent}
            />
          )}
        </div>
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span>
            <strong>Osmangazi Dil Kursu</strong> · Ömer Karatay · Yapay Zekâya Giriş (2026–2027)
          </span>
          <span>
            Firma ve kişiler hayalidir; dersin projesi için hazırlanmıştır. Tüm hesaplama tarayıcıda
            yapılır.
          </span>
        </div>
      </footer>
    </div>
  );
}
