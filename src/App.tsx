import { useMemo, useState } from 'react';
import { AgreementPanel } from './components/AgreementPanel';
import { DatasetPanel } from './components/DatasetPanel';
import { DecisionTreePanel } from './components/DecisionTreePanel';
import { KpiStrip } from './components/KpiStrip';
import { PredictionPanel, StudentQuizSubmission } from './components/PredictionPanel';
import { ProgramsPanel } from './components/ProgramsPanel';
import { QuestionsPanel } from './components/QuestionsPanel';
import { StudentQuizPanel } from './components/StudentQuizPanel';
import { TabKey, TopBar, ViewMode } from './components/TopBar';
import {
  DEFAULT_DATASET,
  DEFAULT_TREE_CONFIG,
  INSTRUCTOR_SAMPLE_RECORDS,
} from './data/osmangaziDataset';
import { predictWithTree } from './ml/decisionTree';
import { trainPlacementModel } from './ml/placementEngine';
import { BinaryAnswer, PredictionResult, StudentRecord, TreeConfig } from './types/placement';

const SUBMISSION_STORAGE_KEY = 'osmangazi_student_submission_v1';

function loadSavedSubmissionAnswers(): BinaryAnswer[] | null {
  try {
    const raw = localStorage.getItem(SUBMISSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length !== 15) return null;
    const normalized: BinaryAnswer[] = [];
    for (const item of parsed) {
      if (item === 1) normalized.push(1);
      else if (item === 0) normalized.push(0);
      else return null;
    }
    return normalized;
  } catch {
    return null;
  }
}

function saveSubmissionAnswers(answers: BinaryAnswer[]): void {
  try {
    localStorage.setItem(SUBMISSION_STORAGE_KEY, JSON.stringify(answers));
  } catch {
    // Depolama kapalıysa sessizce yoksay
  }
}

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('student');
  const [activeTab, setActiveTab] = useState<TabKey>('quiz');
  const [dataset, setDataset] = useState<StudentRecord[]>(() => [...DEFAULT_DATASET]);
  const [isCustomDataset, setIsCustomDataset] = useState(false);
  const [config, setConfig] = useState<TreeConfig>(() => ({ ...DEFAULT_TREE_CONFIG }));

  // Öğrencinin 15 soruluk sınavdan gelen kilitli yanıtları (sayfa yenilenince korunur)
  const [savedStudentAnswers, setSavedStudentAnswers] = useState<BinaryAnswer[] | null>(() =>
    loadSavedSubmissionAnswers(),
  );

  // Danışman simülasyonunda varsayılan olarak müşteri dosyasındaki Örnek 302 (B2) yüklü başlar
  const [simAnswers, setSimAnswers] = useState<BinaryAnswer[]>(() => [
    ...INSTRUCTOR_SAMPLE_RECORDS[1].answers,
  ]);
  const [referenceStudent, setReferenceStudent] = useState<StudentRecord | null>(
    INSTRUCTOR_SAMPLE_RECORDS[1],
  );
  const [highlightedPrediction, setHighlightedPrediction] = useState<PredictionResult | null>(
    null,
  );

  const model = useMemo(() => trainPlacementModel(dataset, config), [dataset, config]);

  const liveStudentSubmission = useMemo<StudentQuizSubmission | null>(() => {
    if (!savedStudentAnswers) return null;
    return {
      answers: savedStudentAnswers,
      prediction: predictWithTree(model.root, savedStudentAnswers),
    };
  }, [savedStudentAnswers, model.root]);

  const simPrediction = useMemo(
    () => predictWithTree(model.root, simAnswers),
    [model.root, simAnswers],
  );

  function handleSwitchViewMode(next: ViewMode) {
    setViewMode(next);
    setActiveTab(next === 'student' ? 'quiz' : 'simulator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleInspectStudent(student: StudentRecord) {
    setSimAnswers([...student.answers]);
    setReferenceStudent(student);
    setHighlightedPrediction(null);
    setViewMode('advisor');
    setActiveTab('simulator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleInspectInTree(prediction: PredictionResult) {
    setHighlightedPrediction(prediction);
    setViewMode('advisor');
    setActiveTab('tree');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleStartQuiz() {
    setViewMode('student');
    setActiveTab('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="app-shell">
      <TopBar
        viewMode={viewMode}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onSwitchViewMode={handleSwitchViewMode}
        latestQuizLevel={liveStudentSubmission?.prediction.predictedLevel ?? null}
      />

      <main className="main-content">
        {viewMode === 'advisor' && <KpiStrip model={model} />}

        {/* ÖĞRENCİ VİTRİNİ SEKMELERİ */}
        <div
          role="tabpanel"
          id="panel-quiz"
          aria-labelledby="tab-quiz"
          hidden={!(viewMode === 'student' && activeTab === 'quiz')}
        >
          <StudentQuizPanel
            model={model}
            dataset={dataset}
            onCompleteQuiz={(quizBinary, quizPred) => {
              setSavedStudentAnswers(quizBinary);
              saveSubmissionAnswers(quizBinary);
              setSimAnswers(quizBinary);
              setReferenceStudent(null);
              setHighlightedPrediction(quizPred);
            }}
            onOpenStudentReport={() => {
              setViewMode('student');
              setActiveTab('report');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPrograms={() => {
              setViewMode('student');
              setActiveTab('programs');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onInspectInTree={handleInspectInTree}
          />
        </div>

        <div
          role="tabpanel"
          id="panel-report"
          aria-labelledby="tab-report"
          hidden={!(viewMode === 'student' && activeTab === 'report')}
        >
          {viewMode === 'student' && activeTab === 'report' && (
            <PredictionPanel
              scope="student"
              model={model}
              dataset={dataset}
              studentSubmission={liveStudentSubmission}
              answers={simAnswers}
              referenceStudent={referenceStudent}
              onChangeAnswers={(next, ref) => {
                setSimAnswers(next);
                setReferenceStudent(ref);
                setHighlightedPrediction(null);
              }}
              onInspectInTree={handleInspectInTree}
              onStartQuiz={handleStartQuiz}
            />
          )}
        </div>

        <div
          role="tabpanel"
          id="panel-programs"
          aria-labelledby="tab-programs"
          hidden={!(viewMode === 'student' && activeTab === 'programs')}
        >
          {viewMode === 'student' && activeTab === 'programs' && (
            <ProgramsPanel
              dataset={dataset}
              latestQuizLevel={liveStudentSubmission?.prediction.predictedLevel ?? null}
              onStartQuiz={handleStartQuiz}
            />
          )}
        </div>

        {/* DANIŞMAN & YAPAY ZEKÂ PANELİ SEKMELERİ */}
        <div
          role="tabpanel"
          id="panel-simulator"
          aria-labelledby="tab-simulator"
          hidden={!(viewMode === 'advisor' && activeTab === 'simulator')}
        >
          {viewMode === 'advisor' && activeTab === 'simulator' && (
            <PredictionPanel
              scope="advisor"
              model={model}
              dataset={dataset}
              studentSubmission={liveStudentSubmission}
              answers={simAnswers}
              referenceStudent={referenceStudent}
              onChangeAnswers={(next, ref) => {
                setSimAnswers(next);
                setReferenceStudent(ref);
                setHighlightedPrediction(null);
              }}
              onInspectInTree={handleInspectInTree}
              onStartQuiz={handleStartQuiz}
            />
          )}
        </div>

        <div
          role="tabpanel"
          id="panel-agreement"
          aria-labelledby="tab-agreement"
          hidden={!(viewMode === 'advisor' && activeTab === 'agreement')}
        >
          {viewMode === 'advisor' && activeTab === 'agreement' && (
            <AgreementPanel model={model} onInspectStudent={handleInspectStudent} />
          )}
        </div>

        <div
          role="tabpanel"
          id="panel-questions"
          aria-labelledby="tab-questions"
          hidden={!(viewMode === 'advisor' && activeTab === 'questions')}
        >
          {viewMode === 'advisor' && activeTab === 'questions' && <QuestionsPanel model={model} />}
        </div>

        <div
          role="tabpanel"
          id="panel-tree"
          aria-labelledby="tab-tree"
          hidden={!(viewMode === 'advisor' && activeTab === 'tree')}
        >
          {viewMode === 'advisor' && activeTab === 'tree' && (
            <DecisionTreePanel
              model={model}
              activePrediction={
                highlightedPrediction ?? liveStudentSubmission?.prediction ?? simPrediction
              }
            />
          )}
        </div>

        <div
          role="tabpanel"
          id="panel-dataset"
          aria-labelledby="tab-dataset"
          hidden={!(viewMode === 'advisor' && activeTab === 'dataset')}
        >
          {viewMode === 'advisor' && activeTab === 'dataset' && (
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
