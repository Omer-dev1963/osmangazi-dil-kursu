import { describe, expect, it } from 'vitest';
import { MAX_CSV_BYTES, parseStudentCsv, serializeDatasetToCsv } from './csvParser';
import { INSTRUCTOR_SAMPLE_RECORDS } from './osmangaziDataset';

describe('CSV Parser & Serializer', () => {
  it('parses the instructor brief compact format accurately', () => {
    const compact = [
      'ogrenci, s1..s15 (doğru=1), uzun_sinav_seviye',
      '301, 1 1 0 1 1 0 0 1 0 0 0 1 0 0 0, A2',
      '302, 1 1 1 1 1 1 1 0 1 1 1 0 1 0 1, B2',
    ].join('\n');

    const result = parseStudentCsv(compact);
    expect(result.errors).toHaveLength(0);
    expect(result.skippedHeader).toBe(true);
    expect(result.records).toHaveLength(2);
    expect(result.records[0].id).toBe('301');
    expect(result.records[0].longExamLevel).toBe('A2');
    expect(result.records[1].answers).toEqual([1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1]);
  });

  it('parses standard 17-column semicolon CSV (Turkish Excel format)', () => {
    const excelCsv = [
      'ogrenci;s1;s2;s3;s4;s5;s6;s7;s8;s9;s10;s11;s12;s13;s14;s15;uzun_sinav_seviye',
      '405;1;1;1;1;1;0;0;0;1;1;0;0;0;0;0;B1',
    ].join('\n');

    const result = parseStudentCsv(excelCsv);
    expect(result.errors).toHaveLength(0);
    expect(result.records).toHaveLength(1);
    expect(result.records[0].longExamLevel).toBe('B1');
  });

  it('reports invalid levels, wrong question counts, and oversized input safely', () => {
    const bad = [
      'ogrenci, s1..s15, uzun_sinav_seviye',
      '501, 1 0 1, A2',
      '502, 1 1 1 1 1 1 1 1 1 1 1 1 1 1 2, B1',
      '503, 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1, C2',
    ].join('\n');

    const result = parseStudentCsv(bad);
    expect(result.records).toHaveLength(0);
    expect(result.errors).toHaveLength(3);

    const oversized = 'a'.repeat(MAX_CSV_BYTES + 10);
    const oversizedResult = parseStudentCsv(oversized);
    expect(oversizedResult.records).toHaveLength(0);
    expect(oversizedResult.errors[0]).toContain('1 MB');
  });

  it('round-trips serialization and protects against CSV formula injection', () => {
    const csv = serializeDatasetToCsv(INSTRUCTOR_SAMPLE_RECORDS, 'compact');
    const parsed = parseStudentCsv(csv);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.records).toHaveLength(2);

    const malicious = serializeDatasetToCsv(
      [{ id: '=CMD()', answers: INSTRUCTOR_SAMPLE_RECORDS[0].answers, longExamLevel: 'A1' }],
      'standard',
    );
    expect(malicious).toContain("'=CMD()");
  });

  it('supports RFC-4180 quoted fields, TSV paste from Excel/Sheets, and comma escaping on export', () => {
    const quoted = [
      '"ogrenci","s1..s15","uzun_sinav_seviye"',
      '"301, A","1 1 0 1 1 0 0 1 0 0 0 1 0 0 0","A2"',
    ].join('\n');

    const parsedQuoted = parseStudentCsv(quoted);
    expect(parsedQuoted.errors).toHaveLength(0);
    expect(parsedQuoted.records).toHaveLength(1);
    expect(parsedQuoted.records[0].id).toBe('301, A');
    expect(parsedQuoted.records[0].longExamLevel).toBe('A2');

    const exported = serializeDatasetToCsv(parsedQuoted.records, 'compact');
    expect(exported).toContain('"301, A"');
    const reParsed = parseStudentCsv(exported);
    expect(reParsed.errors).toHaveLength(0);
    expect(reParsed.records[0].id).toBe('301, A');

    const tsv = [
      'ogrenci\ts1\ts2\ts3\ts4\ts5\ts6\ts7\ts8\ts9\ts10\ts11\ts12\ts13\ts14\ts15\tuzun_sinav_seviye',
      '610\t1\t1\t1\t1\t1\t1\t1\t1\t1\t1\t1\t1\t1\t1\t1\tC1',
    ].join('\n');
    const parsedTsv = parseStudentCsv(tsv);
    expect(parsedTsv.errors).toHaveLength(0);
    expect(parsedTsv.records).toHaveLength(1);
    expect(parsedTsv.records[0].longExamLevel).toBe('C1');
  });
});
