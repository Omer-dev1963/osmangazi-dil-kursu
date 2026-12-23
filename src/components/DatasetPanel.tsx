import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Download,
  RotateCcw,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import {
  MAX_CSV_BYTES,
  MIN_RETRAIN_RECORDS,
  parseStudentCsv,
  serializeDatasetToCsv,
} from '../data/csvParser';
import { DEFAULT_DATASET, DEFAULT_TREE_CONFIG } from '../data/osmangaziDataset';
import {
  CEFR_LEVELS,
  CEFRLevel,
  StudentRecord,
  TreeConfig,
} from '../types/placement';

interface DatasetPanelProps {
  dataset: readonly StudentRecord[];
  isCustomDataset: boolean;
  config: TreeConfig;
  onUpdateConfig: (next: TreeConfig) => void;
  onReplaceDataset: (records: StudentRecord[], isCustom: boolean) => void;
  onInspectStudent: (student: StudentRecord) => void;
}

export function DatasetPanel({
  dataset,
  isCustomDataset,
  config,
  onUpdateConfig,
  onReplaceDataset,
  onInspectStudent,
}: DatasetPanelProps) {
  const [csvText, setCsvText] = useState('');
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [parseNotice, setParseNotice] = useState<string | null>(null);
  const [filterLevel, setFilterLevel] = useState<CEFRLevel | 'ALL'>('ALL');
  const [searchId, setSearchId] = useState('');

  const filteredRecords = useMemo(() => {
    const query = searchId.trim().toLowerCase();
    return dataset.filter((rec) => {
      if (filterLevel !== 'ALL' && rec.longExamLevel !== filterLevel) return false;
      if (query && !rec.id.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [dataset, filterLevel, searchId]);

  function applyCsvContent(raw: string) {
    const result = parseStudentCsv(raw);
    setParseErrors(result.errors);

    if (result.records.length < MIN_RETRAIN_RECORDS) {
      setParseNotice(
        `Modeli güvenilir biçimde yeniden eğitmek için en az ${MIN_RETRAIN_RECORDS} geçerli kayıt gerekiyor (bulunan: ${result.records.length}).`,
      );
      return;
    }

    onReplaceDataset(result.records, true);
    setParseNotice(
      `${result.records.length} öğrenci kaydı başarıyla yüklendi ve karar ağacı yeniden eğitildi.`,
    );
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_CSV_BYTES) {
      setParseErrors(['Seçilen dosya güvenlik sınırı olan 1 MB değerini aşıyor.']);
      setParseNotice('Dosya boyutu çok büyük olduğu için okunmadan reddedildi.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setCsvText(content);
      applyCsvContent(content);
    };
    reader.onerror = () => {
      setParseErrors(['Dosya okunurken tarayıcı hatası oluştu.']);
      setParseNotice(null);
    };
    reader.readAsText(file, 'utf-8');
    event.target.value = '';
  }

  function downloadCsv(format: 'standard' | 'compact') {
    const content = serializeDatasetToCsv(dataset, format);
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      format === 'compact'
        ? 'osmangazi-seviye-kompakt.csv'
        : 'osmangazi-seviye-standart.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="panel-inner">
      <div className="two-col-grid">
        {/* Model Hiperparametreleri */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Karar Ağacı Parametreleri</h2>
              <p className="card-subtitle">
                Ağaç derinliğini veya eğitim/test ayrımını değiştirerek aşırı öğrenmeyi (overfitting)
                canlı gözlemleyin.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onUpdateConfig({ ...DEFAULT_TREE_CONFIG })}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Varsayılan Ayar</span>
            </button>
          </div>

          <div className="control-grid">
            <div className="control-field">
              <label htmlFor="slider-depth">
                <span>Maksimum Ağaç Derinliği</span>
                <span className="mono">{config.maxDepth}</span>
              </label>
              <input
                id="slider-depth"
                type="range"
                min={2}
                max={7}
                step={1}
                value={config.maxDepth}
                onChange={(e) =>
                  onUpdateConfig({ ...config, maxDepth: Number(e.target.value) })
                }
              />
            </div>

            <div className="control-field">
              <label htmlFor="slider-split">
                <span>Min. Bölünme Öğrencisi</span>
                <span className="mono">{config.minSamplesSplit}</span>
              </label>
              <input
                id="slider-split"
                type="range"
                min={4}
                max={24}
                step={2}
                value={config.minSamplesSplit}
                onChange={(e) =>
                  onUpdateConfig({ ...config, minSamplesSplit: Number(e.target.value) })
                }
              />
            </div>

            <div className="control-field">
              <label htmlFor="slider-leaf">
                <span>Min. Yaprak Öğrencisi</span>
                <span className="mono">{config.minSamplesLeaf}</span>
              </label>
              <input
                id="slider-leaf"
                type="range"
                min={1}
                max={10}
                step={1}
                value={config.minSamplesLeaf}
                onChange={(e) =>
                  onUpdateConfig({ ...config, minSamplesLeaf: Number(e.target.value) })
                }
              />
            </div>

            <div className="control-field">
              <label htmlFor="slider-test">
                <span>Test Seti Oranı</span>
                <span className="mono">%{Math.round(config.testRatio * 100)}</span>
              </label>
              <input
                id="slider-test"
                type="range"
                min={15}
                max={40}
                step={5}
                value={Math.round(config.testRatio * 100)}
                onChange={(e) =>
                  onUpdateConfig({ ...config, testRatio: Number(e.target.value) / 100 })
                }
              />
            </div>
          </div>

          <div className="callout" style={{ marginBlockStart: '0.9rem' }}>
            <SlidersHorizontal size={15} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginInlineEnd: '0.35rem' }} />
            Tüm eğitim tarayıcı içinde anlık gerçekleşir; hiçbir öğrenci verisi dış sunucuya veya
            üçüncü parti API&apos;ye gönderilmez (KVKK dostu).
          </div>
        </div>

        {/* CSV İçe / Dışa Aktarma */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Kendi CSV Verinizle Yeniden Eğitin</h2>
              <p className="card-subtitle">
                Müşteri dosyası kompakt formatını (<code>301, 1 1 0 ... 0, A2</code>) veya 17
                sütunlu Excel CSV dosyasını doğrudan yükleyebilirsiniz.
              </p>
            </div>
          </div>

          <div className="toolbar" style={{ marginBlockEnd: '0.75rem' }}>
            <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={15} aria-hidden="true" />
              <span>CSV Dosyası Seç</span>
              <input
                type="file"
                accept=".csv,.txt,text/csv"
                className="sr-only"
                onChange={handleFileChange}
              />
            </label>

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => downloadCsv('compact')}
            >
              <Download size={14} aria-hidden="true" />
              <span>Kompakt CSV İndir</span>
            </button>

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => downloadCsv('standard')}
            >
              <Download size={14} aria-hidden="true" />
              <span>Standart CSV İndir</span>
            </button>

            {isCustomDataset && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  onReplaceDataset([...DEFAULT_DATASET], false);
                  setParseErrors([]);
                  setParseNotice('Varsayılan 260 öğrencilik Osmangazi veri setine dönüldü.');
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Varsayılan 260 Kayda Dön</span>
              </button>
            )}
          </div>

          <label htmlFor="csv-paste-area" className="sr-only">
            CSV verisini yapıştırın
          </label>
          <textarea
            id="csv-paste-area"
            className="csv-textarea"
            placeholder={'ogrenci, s1..s15 (dogru=1), uzun_sinav_seviye\n301, 1 1 0 1 1 0 0 1 0 0 0 1 0 0 0, A2\n302, 1 1 1 1 1 1 1 0 1 1 1 0 1 0 1, B2'}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
          />

          <div className="toolbar" style={{ marginBlockStart: '0.65rem' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={csvText.trim().length === 0}
              onClick={() => applyCsvContent(csvText)}
            >
              Yapıştırılan Veriyle Eğit
            </button>
          </div>

          {parseNotice && (
            <div
              className={`callout ${parseErrors.length > 0 ? '' : 'callout-accent'}`}
              style={{ marginBlockStart: '0.75rem' }}
            >
              {parseNotice}
            </div>
          )}

          {parseErrors.length > 0 && (
            <div className="callout callout-danger" style={{ marginBlockStart: '0.6rem' }}>
              <strong>Doğrulama uyarıları ({parseErrors.length}):</strong>
              <ul style={{ margin: '0.35rem 0 0', paddingInlineStart: '1.2rem' }}>
                {parseErrors.slice(0, 5).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Öğrenci Veri Tablosu */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              Kayıtlı Öğrenci Veri Seti ({filteredRecords.length} / {dataset.length})
            </h3>
            <p className="card-subtitle">
              Müşteri dosyasındaki 301 ve 302 numaralı örnek kayıtlar doğrudan veri setine dâhildir.
            </p>
          </div>

          <div className="toolbar">
            <label htmlFor="student-search" className="sr-only">
              Öğrenci numarası ara
            </label>
            <input
              id="student-search"
              type="search"
              className="text-input"
              style={{ inlineSize: '155px' }}
              placeholder="Öğrenci no ara..."
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
            />

            <label htmlFor="level-filter" className="sr-only">
              Seviyeye göre filtrele
            </label>
            <select
              id="level-filter"
              className="text-input"
              style={{ inlineSize: '155px' }}
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value as CEFRLevel | 'ALL')}
            >
              <option value="ALL">Tüm Seviyeler</option>
              {CEFR_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  Seviye {lvl}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          className="scroll-region"
          tabIndex={0}
          role="region"
          aria-labelledby="dataset-table-caption"
          style={{ maxBlockSize: '420px' }}
        >
          <table className="data-table">
            <caption id="dataset-table-caption">
              Öğrenci numarası, 15 soru yanıt vektörü ve 60 soruluk uzun sınav seviyesi
            </caption>
            <thead>
              <tr>
                <th scope="col">Öğrenci</th>
                <th scope="col">s1..s15 (Doğru=1)</th>
                <th scope="col">Doğru</th>
                <th scope="col">Uzun Sınav</th>
                <th scope="col">İşlem</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.slice(0, 60).map((rec, idx) => {
                const totalRight = rec.answers.reduce<number>((s, v) => s + v, 0);
                return (
                  <tr key={`${rec.id}-${idx}`}>
                    <th scope="row" className="mono">
                      #{rec.id}{' '}
                      {rec.isInstructorSample && (
                        <span className="pill pill-amber" style={{ marginInlineStart: '0.35rem', padding: '0.08rem 0.45rem', fontSize: '0.7rem' }}>
                          Örnek
                        </span>
                      )}
                    </th>
                    <td className="mono" style={{ letterSpacing: '0.06em' }}>
                      {rec.answers.join(' ')}
                    </td>
                    <td className="mono">{totalRight} / 15</td>
                    <td>
                      <span className={`cefr-badge cefr-${rec.longExamLevel}`}>
                        {rec.longExamLevel}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onInspectStudent(rec)}
                      >
                        <span>Test Et</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredRecords.length > 60 && (
          <p className="card-subtitle" style={{ marginBlockStart: '0.6rem' }}>
            Performans için ilk 60 kayıt gösteriliyor. Arama veya seviye filtresiyle tüm{' '}
            {dataset.length} öğrenciye ulaşabilirsiniz.
          </p>
        )}
      </div>
    </div>
  );
}
