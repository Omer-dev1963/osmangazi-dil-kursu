import { useRef } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  ClipboardCheck,
  Database,
  GitBranch,
  GraduationCap,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { CEFRLevel } from '../types/placement';

export type ViewMode = 'student' | 'advisor';

export type StudentTabKey = 'quiz' | 'report' | 'programs';
export type AdvisorTabKey = 'simulator' | 'agreement' | 'questions' | 'tree' | 'dataset';
export type TabKey = StudentTabKey | AdvisorTabKey;

interface TabDef {
  key: TabKey;
  label: string;
  icon: typeof Sparkles;
}

export const STUDENT_TABS: readonly TabDef[] = [
  { key: 'quiz', label: 'Seviye Testi', icon: Sparkles },
  { key: 'report', label: 'Sınav Karnem', icon: ClipboardCheck },
  { key: 'programs', label: 'Programlar & SSS', icon: BookOpen },
] as const;

export const ADVISOR_TABS: readonly TabDef[] = [
  { key: 'simulator', label: 'Hızlı Tahmin', icon: Sliders },
  { key: 'agreement', label: 'Uyuşma', icon: BookOpenCheck },
  { key: 'questions', label: 'Ayırt Edicilik', icon: BarChart3 },
  { key: 'tree', label: 'Karar Ağacı', icon: GitBranch },
  { key: 'dataset', label: 'Veri & CSV', icon: Database },
] as const;

interface TopBarProps {
  viewMode: ViewMode;
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onSwitchViewMode: (next: ViewMode) => void;
  latestQuizLevel: CEFRLevel | null;
}

export function TopBar({
  viewMode,
  activeTab,
  onSelectTab,
  onSwitchViewMode,
  latestQuizLevel,
}: TopBarProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabs = viewMode === 'student' ? STUDENT_TABS : ADVISOR_TABS;

  function selectAndFocus(index: number) {
    const nextTab = tabs[index];
    onSelectTab(nextTab.key);
    const el = buttonRefs.current[index];
    if (el) {
      el.focus();
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  function handleKeyDown(event: React.KeyboardEvent, currentIndex: number) {
    const count = tabs.length;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectAndFocus((currentIndex + 1) % count);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectAndFocus((currentIndex - 1 + count) % count);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectAndFocus(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectAndFocus(count - 1);
    }
  }

  return (
    <header className="topbar">
      <div className="topbar-shell">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <GraduationCap size={22} />
          </div>
          <div className="brand-text">
            <h1 className="brand-title">Osmangazi</h1>
            <p className="brand-subtitle">
              {viewMode === 'student' ? 'Dil Kursu · Bursa' : 'Danışman & YZ Paneli'}
            </p>
          </div>
        </div>

        <nav className="nav-wrap" aria-label="Ana sekmeler">
          <div
            role="tablist"
            aria-label={
              viewMode === 'student'
                ? 'Öğrenci seviye testi ve program sekmeleri'
                : 'Danışman ve yapay zekâ analiz sekmeleri'
            }
            className="tablist"
          >
            {tabs.map((tab, index) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  ref={(el) => {
                    buttonRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${tab.key}`}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  className="tab-btn"
                  onClick={() => {
                    onSelectTab(tab.key);
                    buttonRefs.current[index]?.scrollIntoView({
                      block: 'nearest',
                      inline: 'nearest',
                    });
                  }}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.key === 'report' && latestQuizLevel && (
                    <span className={`cefr-badge cefr-${latestQuizLevel} tab-level-dot`}>
                      {latestQuizLevel}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="topbar-actions">
          {viewMode === 'student' ? (
            <button
              type="button"
              className="btn btn-sm mode-switch-btn"
              onClick={() => onSwitchViewMode('advisor')}
              title="Kurs danışmanı ve yapay zekâ karar ağacı analiz panelini aç"
            >
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Danışman &amp; YZ Paneli</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-sm mode-switch-btn is-advisor"
              onClick={() => onSwitchViewMode('student')}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Öğrenci Ekranı</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
