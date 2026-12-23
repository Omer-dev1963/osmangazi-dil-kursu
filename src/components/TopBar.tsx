import { useRef } from 'react';
import {
  BarChart3,
  BookOpenCheck,
  ClipboardCheck,
  Database,
  GitBranch,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CEFRLevel } from '../types/placement';

export type TabKey = 'quiz' | 'predict' | 'agreement' | 'questions' | 'tree' | 'dataset';

interface TabDef {
  key: TabKey;
  label: string;
  icon: typeof Sparkles;
}

export const APP_TABS: readonly TabDef[] = [
  { key: 'quiz', label: 'Seviye Testi', icon: Sparkles },
  { key: 'predict', label: 'Danışmanlık', icon: ClipboardCheck },
  { key: 'agreement', label: 'Uyuşma', icon: BookOpenCheck },
  { key: 'questions', label: 'Sorular', icon: BarChart3 },
  { key: 'tree', label: 'Karar Ağacı', icon: GitBranch },
  { key: 'dataset', label: 'Veri & Ayar', icon: Database },
] as const;

interface TopBarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  studentCount: number;
  exactAccuracyPct: number;
  latestQuizLevel: CEFRLevel | null;
}

export function TopBar({
  activeTab,
  onSelectTab,
  studentCount,
  exactAccuracyPct,
  latestQuizLevel,
}: TopBarProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function selectAndFocus(index: number) {
    const nextTab = APP_TABS[index];
    onSelectTab(nextTab.key);
    const el = buttonRefs.current[index];
    if (el) {
      el.focus();
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  function handleKeyDown(event: React.KeyboardEvent, currentIndex: number) {
    const count = APP_TABS.length;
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
            <p className="brand-subtitle">Dil Kursu</p>
          </div>
        </div>

        <nav className="nav-wrap" aria-label="Ana sekmeler">
          <div
            role="tablist"
            aria-label="Osmangazi seviye testi ve analiz görünümleri"
            className="tablist"
          >
            {APP_TABS.map((tab, index) => {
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
                </button>
              );
            })}
          </div>
        </nav>

        <div className="topbar-profile" aria-label="Akademi ve seviye durumu">
          <span className="topbar-divider" aria-hidden="true" />
          {latestQuizLevel ? (
            <button
              type="button"
              className="status-chip status-chip-btn"
              onClick={() => onSelectTab('predict')}
              title="Sınav karneni ve konu eksiklerini gör"
            >
              <span className={`cefr-badge cefr-${latestQuizLevel}`}>{latestQuizLevel}</span>
              <span className="profile-meta">
                <strong>Seviyen Hazır</strong>
                <small>Danışmanlık karnesi →</small>
              </span>
            </button>
          ) : (
            <div className="status-chip">
              <span className="status-icon" aria-hidden="true">
                <ShieldCheck size={17} />
              </span>
              <div className="profile-meta">
                <strong>CEFR A1–C1</strong>
                <small>
                  {studentCount} kayıt · %{exactAccuracyPct.toFixed(0)} uyuşma
                </small>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
