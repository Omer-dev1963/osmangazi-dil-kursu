import { useEffect, useState } from 'react';
import { Globe2, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { CEFR_LEVELS, CEFRLevel } from '../types/placement';

interface LevelSample {
  level: CEFRLevel;
  cefrName: string;
  tag: string;
  sentence: string;
  highlight: string;
  turkish: string;
  grammarNote: string;
}

const LEVEL_SAMPLES: Record<CEFRLevel, LevelSample> = {
  A1: {
    level: 'A1',
    cefrName: 'Beginner · Başlangıç',
    tag: 'Günlük Tanışma',
    sentence: 'I live in Bursa and I want to learn English for my future.',
    highlight: 'Simple Present ("live / want")',
    turkish: "Bursa'da yaşıyorum ve geleceğim için İngilizce öğrenmek istiyorum.",
    grammarNote: 'Temel özne-fiil dizilimi ve günlük rutin ifadeleri.',
  },
  A2: {
    level: 'A2',
    cefrName: 'Elementary · Temel',
    tag: 'Geçmiş Deneyim',
    sentence: 'Last summer I travelled to London and practised speaking with local students.',
    highlight: 'Past Simple ("travelled / practised")',
    turkish: 'Geçen yaz Londra’ya seyahat ettim ve yerel öğrencilerle konuşma pratiği yaptım.',
    grammarNote: 'Düzenli geçmiş zaman kullanımı ve kısa seyahat/deneyim anlatımı.',
  },
  B1: {
    level: 'B1',
    cefrName: 'Intermediate · Orta',
    tag: 'Süreç & Bağlantı',
    sentence: "I've been preparing for my university presentation since October.",
    highlight: 'Present Perfect Continuous ("have been preparing")',
    turkish: "Ekim ayından beri üniversite sunumuma hazırlanıyorum.",
    grammarNote: 'Geçmişte başlayıp hâlâ süren eylemleri "since / for" ile aktarma.',
  },
  B2: {
    level: 'B2',
    cefrName: 'Upper-Intermediate · Orta Üstü',
    tag: 'Akıcı Varsayım',
    sentence: 'Had I known about the exchange programme earlier, I would have applied immediately.',
    highlight: 'Type 3 Conditional ("Had I known ... would have")',
    turkish: 'Değişim programından daha erken haberim olsaydı hemen başvururdum.',
    grammarNote: 'Geçmişe dönük varsayımlar, koşul yapıları ve bağlamsal akıcılık.',
  },
  C1: {
    level: 'C1',
    cefrName: 'Advanced · İleri Akademik',
    tag: 'Akademik Üslup',
    sentence: 'Not only did the research challenge prevailing assumptions, but it also reshaped our curriculum.',
    highlight: 'Negative Inversion ("Not only did ... but also")',
    turkish: 'Araştırma yalnızca yaygın varsayımlara meydan okumakla kalmadı, müfredatımızı da yeniden şekillendirdi.',
    grammarNote: 'Devrik vurgu (Inversion), akademik üslup ve yüksek nüans hakimiyeti.',
  },
};

/**
 * Ziyaretçinin siteye girer girmez gerçek İngilizce / CEFR atmosferini deneyimlemesini
 * sağlayan etkileşimli seviye önizleme ve canlı sesli telaffuz (Web Speech API) kartı.
 */
export function EnglishPreviewCard() {
  const [selected, setSelected] = useState<CEFRLevel>('B1');
  const [speaking, setSpeaking] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);

  useEffect(() => {
    setSpeechSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const current = LEVEL_SAMPLES[selected];

  function handleSelectLevel(lvl: CEFRLevel) {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
    setSelected(lvl);
  }

  function handleSpeak() {
    if (!speechSupported) return;
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(current.sentence);
    utter.lang = 'en-GB';
    utter.rate = selected === 'A1' || selected === 'A2' ? 0.88 : 0.96;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utter);
  }

  return (
    <section className="card english-preview-card" aria-label="Canlı CEFR İngilizce seviye önizlemesi">
      <div className="english-preview-head">
        <div>
          <span className="preview-eyebrow">
            <Globe2 size={14} aria-hidden="true" />
            CEFR A1–C1 CANLI İNGİLİZCE ÖNİZLEME
          </span>
          <h3 className="card-title" style={{ marginTop: '0.28rem' }}>
            Seviyeler Arasında İngilizce Nasıl Değişir?
          </h3>
        </div>

        <div className="cefr-switch" role="group" aria-label="Örnek İngilizce seviyesi seç">
          {CEFR_LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              className={`cefr-switch-btn cefr-switch-${lvl}`}
              aria-pressed={selected === lvl}
              onClick={() => handleSelectLevel(lvl)}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      <div key={current.level} className="english-stage-box anim-fade-slide">
        <div className="english-stage-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <span className={`cefr-badge cefr-${current.level}`}>{current.level}</span>
            <strong style={{ fontSize: '0.94rem', color: 'var(--text-primary)' }}>
              {current.cefrName}
            </strong>
            <span className="pill">{current.tag}</span>
          </div>

          {speechSupported && (
            <button
              type="button"
              className={`btn btn-sm voice-btn ${speaking ? 'is-speaking' : ''}`}
              onClick={handleSpeak}
              aria-label={speaking ? 'Telaffuzu durdur' : `${current.level} örnek cümlesini İngilizce dinle`}
            >
              {speaking ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
              <span>{speaking ? 'Durdur' : 'Telaffuzu Dinle (UK)'}</span>
              <span className={`eq-bars ${speaking ? 'is-active' : ''}`} aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
            </button>
          )}
        </div>

        <blockquote className="english-quote" lang="en">
          “{current.sentence}”
        </blockquote>

        <p className="english-tr">{current.turkish}</p>

        <div className="english-grammar-bar">
          <Sparkles size={15} aria-hidden="true" />
          <span>
            <strong className="mono">{current.highlight}</strong> — {current.grammarNote}
          </span>
        </div>
      </div>
    </section>
  );
}
