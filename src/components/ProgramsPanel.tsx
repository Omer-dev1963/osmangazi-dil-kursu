import { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Check,
  Copy,
  HelpCircle,
  MapPin,
  Play,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { CEFR_INFO } from '../data/osmangaziDataset';
import { CEFR_LEVELS, CEFRLevel, StudentRecord } from '../types/placement';

interface ProgramsPanelProps {
  dataset: readonly StudentRecord[];
  latestQuizLevel: CEFRLevel | null;
  onStartQuiz: () => void;
}

const SCHEDULE_PREFS = [
  'Hafta İçi Akşam (18:30 – 21:00)',
  'Hafta Sonu (Cumartesi – Pazar)',
  'Hafta İçi Gündüz (10:00 – 13:00)',
  'Karma / Çevrimiçi Canlı',
] as const;

const FAQ_ITEMS = [
  {
    q: 'Neden 60 soru yerine 15 soruluk seviye testi çözüyorum?',
    a: 'Klasik 60 soruluk sınavlar adayı yoruyor ve kayıt görüşmesini uzatıyor. Osmangazi Dil Kursu’nun 15 soruluk kısa testi, her CEFR düzeyini en net ayıran kilit dilbilgisi, kelime, okuma ve kullanım sorularından seçilerek oluşturulmuştur.',
  },
  {
    q: 'Testi çözdükten sonra kişisel bilgilerim bir sunucuya kaydediliyor mu?',
    a: 'Hayır. TC kimlik, telefon veya e-posta gibi kişisel veriler istenmez. Tüm değerlendirme doğrudan tarayıcında yapılır; sonuç karnen yalnızca kendi cihazında saklanır.',
  },
  {
    q: 'Seviyemi öğrendikten sonra sınıfa nasıl yerleşiyorum?',
    a: 'Dijital CEFR seviye belgeni ve kilitli konu eksiği karneni şubemizdeki eğitim danışmanıyla paylaşarak sana uygun gün ve saatteki en fazla 14 kişilik gruba yerleşebilirsin.',
  },
  {
    q: 'Sınır puanda çıktıysam ne olur?',
    a: 'Sınav sonucun danışman görüşmesine hızlı bir başlangıç sunar. İki seviye arasındaki sınır durumlarda eğitmenle yapılan 5 dakikalık kısa sözlü tanışma ile en verimli sınıf birlikte belirlenir.',
  },
] as const;

export function ProgramsPanel({ dataset, latestQuizLevel, onStartQuiz }: ProgramsPanelProps) {
  const [selectedSlot, setSelectedSlot] = useState<string>(SCHEDULE_PREFS[0]);
  const [copiedNote, setCopiedNote] = useState(false);

  const countsByLevel = useMemo(() => {
    const map: Record<CEFRLevel, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
    for (const rec of dataset) {
      map[rec.longExamLevel] += 1;
    }
    return map;
  }, [dataset]);

  async function copyVisitSummary() {
    const lvlText = latestQuizLevel
      ? `${latestQuizLevel} (${CEFR_INFO[latestQuizLevel].recommendedGroup})`
      : 'Henüz test çözülmedi';
    const note = [
      'Osmangazi Dil Kursu — Ön Görüşme Notu',
      `Seviye Testi Sonucu: ${lvlText}`,
      `Tercih Edilen Ders Zamanı: ${selectedSlot}`,
      'Not: Seviye belirleme ve sınıf planlaması için danışman görüşmesi talep ediyorum.',
    ].join('\n');

    let ok = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(note);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = note;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedNote(true);
      setTimeout(() => setCopiedNote(false), 2200);
    }
  }

  return (
    <div className="panel-inner">
      {/* A1-C1 Eğitim Programları */}
      <section className="card" aria-label="Osmangazi Dil Kursu eğitim programları">
        <div className="card-header">
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BookOpen size={20} color="var(--cyan)" aria-hidden="true" />
              CEFR A1–C1 İngilizce Eğitim Programlarımız
            </h2>
            <p className="card-subtitle">
              Her kur en fazla 14 kişilik modern sınıflarda, Avrupa Ortak Dil Çerçevesi (CEFR)
              hedeflerine göre yürütülür.
            </p>
          </div>
          {!latestQuizLevel && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onStartQuiz}>
              <Play size={14} aria-hidden="true" />
              <span>Önce Seviyeni Öğren</span>
            </button>
          )}
        </div>

        <div className="programs-grid">
          {CEFR_LEVELS.map((lvl) => {
            const info = CEFR_INFO[lvl];
            const isMatched = latestQuizLevel === lvl;
            return (
              <article key={lvl} className={`program-card ${isMatched ? 'is-matched' : ''}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <span className={`cefr-badge cefr-${lvl}`}>{lvl}</span>
                  {isMatched ? (
                    <span className="pill pill-mint">Sana Önerilen Kur</span>
                  ) : (
                    <span className="pill mono">{countsByLevel[lvl]} öğrenci</span>
                  )}
                </div>

                <div>
                  <h3 style={{ fontSize: '1.05rem', marginTop: '0.35rem' }}>{info.recommendedGroup}</h3>
                  <p className="program-hours">
                    <CalendarClock size={14} aria-hidden="true" />
                    <span>{info.weeklyHours}</span>
                  </p>
                </div>

                <p className="program-desc">{info.summary}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Ön Görüşme Notu + Kurum Bilgisi & SSS */}
      <div className="two-col-grid">
        <section className="card" aria-label="Danışman ön görüşme notu">
          <div className="card-header" style={{ marginBlockEnd: '0.75rem' }}>
            <div>
              <h3 className="card-title">Ön Görüşme Notu Hazırla</h3>
              <p className="card-subtitle">
                Kişisel verin sunucuya kaydedilmeden, şube danışmanına göstereceğin hazır özeti
                kopyala.
              </p>
            </div>
          </div>

          <div className="callout" style={{ marginBlockEnd: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span>
                Mevcut Seviyen:{' '}
                <strong>
                  {latestQuizLevel
                    ? `${latestQuizLevel} · ${CEFR_INFO[latestQuizLevel].recommendedGroup}`
                    : 'Henüz test çözülmedi'}
                </strong>
              </span>
              {!latestQuizLevel && (
                <button type="button" className="btn btn-sm" onClick={onStartQuiz}>
                  Testi Çöz
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBlockEnd: '1rem' }}>
            <label htmlFor="schedule-pref" style={{ fontSize: '0.84rem', fontWeight: 650 }}>
              Tercih Ettiğin Ders Zamanı
            </label>
            <select
              id="schedule-pref"
              className="text-input"
              value={selectedSlot}
              onChange={(e) => setSelectedSlot(e.target.value)}
            >
              {SCHEDULE_PREFS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div className="toolbar" style={{ justifyContent: 'space-between' }}>
            <button type="button" className="btn btn-primary btn-glow" onClick={copyVisitSummary}>
              {copiedNote ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              <span>{copiedNote ? 'Görüşme Notu Kopyalandı!' : 'Ön Görüşme Notunu Kopyala'}</span>
            </button>
          </div>

          <div className="campus-info-row">
            <span>
              <MapPin size={14} aria-hidden="true" />
              Osmangazi · Bursa (Eğitim Kampüsü)
            </span>
            <span>
              <Users size={14} aria-hidden="true" />
              Maks. 14 Kişilik Sınıflar
            </span>
            <span>
              <ShieldCheck size={14} aria-hidden="true" />
              KVKK Uyumlu · Veri Kaydedilmez
            </span>
          </div>
        </section>

        <section className="card" aria-label="Sıkça sorulan sorular">
          <div className="card-header" style={{ marginBlockEnd: '0.75rem' }}>
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <HelpCircle size={18} color="var(--cyan)" aria-hidden="true" />
                Sıkça Sorulan Sorular
              </h3>
              <p className="card-subtitle">Seviye tespit süreci hakkında merak edilenler</p>
            </div>
          </div>

          <div className="faq-list">
            {FAQ_ITEMS.map((item) => (
              <details key={item.q} className="faq-item">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
