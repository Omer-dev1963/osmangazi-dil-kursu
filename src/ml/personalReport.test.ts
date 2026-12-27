import { describe, expect, it } from 'vitest';
import { QUIZ_QUESTIONS } from '../data/quizQuestions';
import { CHEST_REWARDS, generatePersonalReport } from './personalReport';
import { BinaryAnswer, CEFR_LEVELS } from '../types/placement';

describe('Student Quiz Bank & 3-Sentence Personalized Report', () => {
  it('provides 15 valid multiple-choice questions matching S1..S15', () => {
    expect(QUIZ_QUESTIONS).toHaveLength(15);
    QUIZ_QUESTIONS.forEach((q, idx) => {
      expect(q.index).toBe(idx);
      expect(q.code).toBe(`S${idx + 1}`);
      expect(q.options).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThanOrEqual(3);
      expect(q.gapAdviceTr.length).toBeGreaterThan(20);
    });
    expect(CHEST_REWARDS).toHaveLength(3);
    // Kurs sahibinin onaylamadığı ticari indirim/kupon ifadeleri olmamalı
    for (const reward of CHEST_REWARDS) {
      expect(reward.title.toLowerCase()).not.toContain('indirim');
      expect(reward.description.toLowerCase()).not.toContain('indirim');
      expect(reward.studyTip.length).toBeGreaterThan(20);
    }
  });

  it('always keeps the personalized report strictly at most 3 sentences across all levels', () => {
    const samples: Record<string, BinaryAnswer[]> = {
      A1: [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // Sadece To Be ve Geçmiş Zaman doğru
      A2: [1, 1, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      B1: [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0],
      B2: [1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1],
      C1: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    };

    for (const lvl of CEFR_LEVELS) {
      const report = generatePersonalReport(samples[lvl], lvl);
      expect(report.sentences.length).toBeGreaterThanOrEqual(2);
      expect(report.sentences.length).toBeLessThanOrEqual(3);
      expect(report.earnedXp).toBeGreaterThan(0);
    }
  });

  it('produces an encouraging friend-like 3-sentence report referencing actual right topics when score is low', () => {
    const onlyBasicAndPast: BinaryAnswer[] = [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const report = generatePersonalReport(onlyBasicAndPast, 'A1');

    expect(report.correctCount).toBe(2);
    expect(report.sentences).toHaveLength(3);
    expect(report.message).toContain('geçmiş zaman');
    expect(report.message).toContain('koluna girip');
    expect(report.message).toContain('buradayız');

    const zeroScore: BinaryAnswer[] = Array.from({ length: 15 }, () => 0);
    const zeroReport = generatePersonalReport(zeroScore, 'A1');
    expect(zeroReport.sentences).toHaveLength(3);
    expect(zeroReport.message).toContain('koluna girip');

    // 15/15 tam puan her seviyede çelişkili "seni zorluyor" cümlesi üretmemeli
    const perfect: BinaryAnswer[] = Array.from({ length: 15 }, () => 1);
    for (const lvl of CEFR_LEVELS) {
      const r = generatePersonalReport(perfect, lvl);
      expect(r.sentences.length).toBeLessThanOrEqual(3);
      expect(r.message).not.toContain('zorluyor');
      expect(r.message).not.toContain('undefined');
    }
  });
});
