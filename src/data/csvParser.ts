import { BinaryAnswer, CEFR_LEVELS, CEFRLevel, StudentRecord } from '../types/placement';

export const MAX_CSV_BYTES = 1_048_576; // 1 MB
export const MAX_CSV_ROWS = 5_000;
export const MIN_RETRAIN_RECORDS = 15;

export interface CsvParseResult {
  records: StudentRecord[];
  errors: string[];
  skippedHeader: boolean;
}

const VALID_LEVELS = new Set<string>(CEFR_LEVELS);

function sanitizeId(raw: string): string {
  return raw
    .trim()
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .slice(0, 40);
}

function escapeCsvCell(value: string): string {
  const cleaned = value.replace(/[\r\n]+/g, ' ').trim();
  const formulaSafe = /^[=+\-@\t]/.test(cleaned) ? `'${cleaned}` : cleaned;
  if (/[",;]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

function parseAnswerToken(token: string): BinaryAnswer | null {
  const cleaned = token.trim();
  if (cleaned === '1') return 1;
  if (cleaned === '0') return 0;
  return null;
}

function isHeaderLine(line: string): boolean {
  const lower = line.toLowerCase();
  return (
    lower.includes('ogrenci') ||
    lower.includes('öğrenci') ||
    lower.includes('uzun_sinav') ||
    lower.includes('s1..s15') ||
    lower.includes('student')
  );
}

/**
 * RFC-4180 uyumlu tek satır CSV/TSV ayrıştırıcı (çift tırnak içi virgül/kaçış destekli).
 */
function splitDelimitedLine(line: string, delimiter: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function detectDelimiter(line: string): string {
  if (line.includes('\t')) return '\t';
  if (line.includes(';') && !line.includes(',')) return ';';
  return ',';
}

function getUtf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/**
 * Hem standart 17 sütunlu CSV/TSV'yi (`ogrenci,s1,...,s15,seviye`, `;` veya `\t` ayraçlı Excel/Sheets)
 * hem de müşteri dosyasındaki kompakt formatı (`301, 1 1 0 ... 0, A2`) güvenli biçimde ayrıştırır.
 */
export function parseStudentCsv(rawText: string): CsvParseResult {
  const errors: string[] = [];
  const records: StudentRecord[] = [];

  if (getUtf8ByteLength(rawText) > MAX_CSV_BYTES) {
    return {
      records: [],
      errors: ['Dosya boyutu güvenlik sınırı olan 1 MB değerini aşıyor.'],
      skippedHeader: false,
    };
  }

  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return {
      records: [],
      errors: ['CSV içeriği boş. En az 15 öğrenci satırı gereklidir.'],
      skippedHeader: false,
    };
  }

  let startIndex = 0;
  let skippedHeader = false;
  if (isHeaderLine(lines[0])) {
    startIndex = 1;
    skippedHeader = true;
  }

  const limit = Math.min(lines.length, startIndex + MAX_CSV_ROWS);
  if (lines.length - startIndex > MAX_CSV_ROWS) {
    errors.push(`En fazla ${MAX_CSV_ROWS} satır işlenebilir; fazlalık satırlar yok sayıldı.`);
  }

  for (let i = startIndex; i < limit; i++) {
    const lineNum = i + 1;
    const line = lines[i];
    const delimiter = detectDelimiter(line);
    const parts = splitDelimitedLine(line, delimiter);

    let id = '';
    let levelRaw = '';
    let answerTokens: string[] = [];

    if (parts.length === 3) {
      // Müşteri dosyası kompakt formatı: 301, 1 1 0 ... 0, A2
      id = sanitizeId(parts[0]);
      answerTokens = parts[1].split(/\s+/).filter(Boolean);
      levelRaw = parts[2].toUpperCase();
    } else if (parts.length === 17) {
      // Standart 17 sütunlu CSV/TSV: 301,1,1,0,...,0,A2
      id = sanitizeId(parts[0]);
      answerTokens = parts.slice(1, 16);
      levelRaw = parts[16].toUpperCase();
    } else {
      errors.push(
        `Satır ${lineNum}: Beklenen 3 (kompakt) veya 17 (standart) sütun yerine ${parts.length} sütun bulundu.`,
      );
      continue;
    }

    if (!id) {
      errors.push(`Satır ${lineNum}: Öğrenci numarası boş olamaz.`);
      continue;
    }

    if (answerTokens.length !== 15) {
      errors.push(
        `Satır ${lineNum}: Tam olarak 15 soru yanıtı (0/1) bekleniyor, ${answerTokens.length} bulundu.`,
      );
      continue;
    }

    const answers: BinaryAnswer[] = [];
    let hasInvalidAnswer = false;
    for (const token of answerTokens) {
      const parsed = parseAnswerToken(token);
      if (parsed === null) {
        hasInvalidAnswer = true;
        break;
      }
      answers.push(parsed);
    }

    if (hasInvalidAnswer) {
      errors.push(`Satır ${lineNum}: Soru yanıtları yalnızca 0 (yanlış) veya 1 (doğru) olabilir.`);
      continue;
    }

    if (!VALID_LEVELS.has(levelRaw)) {
      errors.push(
        `Satır ${lineNum}: Geçersiz seviye "${levelRaw}" (yalnızca A1, A2, B1, B2, C1).`,
      );
      continue;
    }

    records.push({
      id,
      answers,
      longExamLevel: levelRaw as CEFRLevel,
    });
  }

  return { records, errors, skippedHeader };
}

export function serializeDatasetToCsv(
  records: readonly StudentRecord[],
  format: 'standard' | 'compact' = 'standard',
): string {
  if (format === 'compact') {
    const header = 'ogrenci, s1..s15 (dogru=1), uzun_sinav_seviye';
    const rows = records.map(
      (rec) => `${escapeCsvCell(rec.id)}, ${rec.answers.join(' ')}, ${rec.longExamLevel}`,
    );
    return [header, ...rows].join('\n');
  }

  const qHeaders = Array.from({ length: 15 }, (_, idx) => `s${idx + 1}`).join(',');
  const header = `ogrenci,${qHeaders},uzun_sinav_seviye`;
  const rows = records.map(
    (rec) => `${escapeCsvCell(rec.id)},${rec.answers.join(',')},${rec.longExamLevel}`,
  );
  return [header, ...rows].join('\n');
}
