import {
  BinaryAnswer,
  CEFRLevel,
  CEFRLevelInfo,
  QuestionMeta,
  StudentRecord,
} from '../types/placement';

export const CEFR_INFO: Record<CEFRLevel, CEFRLevelInfo> = {
  A1: {
    code: 'A1',
    title: 'Başlangıç (Beginner)',
    trLabel: 'Temel Başlangıç',
    recommendedGroup: 'A1 Temel Grup',
    weeklyHours: '8 saat / hafta · 8 hafta',
    summary: 'Günlük temel kalıplar, kendini tanıtma ve basit cümle kurulumu ile başlanmalıdır.',
  },
  A2: {
    code: 'A2',
    title: 'Temel (Elementary)',
    trLabel: 'Temel İletişim',
    recommendedGroup: 'A2 Pratik Grup',
    weeklyHours: '8 saat / hafta · 8 hafta',
    summary: 'Günlük diyalogları anlayabilir; geçmiş/gelecek zaman ve temel kelime dağarcığı pekiştirilmelidir.',
  },
  B1: {
    code: 'B1',
    title: 'Orta (Intermediate)',
    trLabel: 'Bağımsız Kullanıcı',
    recommendedGroup: 'B1 Orta Seviye',
    weeklyHours: '10 saat / hafta · 10 hafta',
    summary: 'Tanıdık konularda akıcı iletişim kurabilir; bağlaçlar, koşul yapıları ve okuma-anlama geliştirilmelidir.',
  },
  B2: {
    code: 'B2',
    title: 'Üst Orta (Upper-Intermediate)',
    trLabel: 'Akıcı İletişim',
    recommendedGroup: 'B2 Akademik & İş',
    weeklyHours: '10 saat / hafta · 10 hafta',
    summary: 'Karmaşık metinlerin ana fikrini kavrar; soyut tartışma ve akademik ifade becerisi hedeflenmelidir.',
  },
  C1: {
    code: 'C1',
    title: 'İleri (Advanced)',
    trLabel: 'İleri Yetkinlik',
    recommendedGroup: 'C1 İleri & Sınav Hazırlık',
    weeklyHours: '8 saat / hafta · 12 hafta',
    summary: 'İnce anlam farklarını ve uzun akademik metinleri rahatça işler; IELTS/TOEFL veya ileri konuşma grubu uygundur.',
  },
};

export const QUESTIONS: readonly QuestionMeta[] = [
  {
    index: 0,
    id: 's1',
    code: 'S1',
    skill: 'Dilbilgisi',
    targetLevel: 'A1',
    topic: 'To Be & Temel Özne-Yüklem',
    sampleDescription: 'She ___ a teacher at our school.',
  },
  {
    index: 1,
    id: 's2',
    code: 'S2',
    skill: 'Dilbilgisi',
    targetLevel: 'A2',
    topic: 'Present Simple vs. Continuous',
    sampleDescription: 'Look! It ___ outside, take your umbrella.',
  },
  {
    index: 2,
    id: 's3',
    code: 'S3',
    skill: 'Dilbilgisi',
    targetLevel: 'B1',
    topic: 'Present Perfect & Zaman Zarfı',
    sampleDescription: 'I have lived in Bursa ___ 2019.',
  },
  {
    index: 3,
    id: 's4',
    code: 'S4',
    skill: 'Kelime',
    targetLevel: 'A2',
    topic: 'Günlük Rutin & Edatlar',
    sampleDescription: 'We usually meet ___ Friday mornings.',
  },
  {
    index: 4,
    id: 's5',
    code: 'S5',
    skill: 'Dilbilgisi',
    targetLevel: 'A2',
    topic: 'Simple Past Düzensiz Fiiller',
    sampleDescription: 'They ___ to the museum last weekend.',
  },
  {
    index: 5,
    id: 's6',
    code: 'S6',
    skill: 'Kelime',
    targetLevel: 'B1',
    topic: 'Bağlam İçi Kelime Seçimi',
    sampleDescription: 'The manager decided to ___ the meeting until Monday.',
  },
  {
    index: 6,
    id: 's7',
    code: 'S7',
    skill: 'Dilbilgisi',
    targetLevel: 'B2',
    topic: 'Conditionals (Type 2 & 3)',
    sampleDescription: 'If she had studied harder, she ___ the exam.',
  },
  {
    index: 7,
    id: 's8',
    code: 'S8',
    skill: 'Kullanım',
    targetLevel: 'A2',
    topic: 'Kalıplaşmış Selamlaşma (Düşük Ayırt Edicilik)',
    sampleDescription: 'Çok sık karşılaşılan günlük diyalog sorusu.',
  },
  {
    index: 8,
    id: 's9',
    code: 'S9',
    skill: 'Okuma',
    targetLevel: 'B1',
    topic: 'Kısa Paragraf Ana Fikri',
    sampleDescription: 'Bir duyuru metninden temel amacı çıkarma.',
  },
  {
    index: 9,
    id: 's10',
    code: 'S10',
    skill: 'Dilbilgisi',
    targetLevel: 'B1',
    topic: 'Passive Voice & Relative Clauses',
    sampleDescription: 'The bridge ___ in 1998 is being restored now.',
  },
  {
    index: 10,
    id: 's11',
    code: 'S11',
    skill: 'Dilbilgisi',
    targetLevel: 'B2',
    topic: 'Modals of Deduction (Past)',
    sampleDescription: 'He ___ forgotten the keys; the door is still open.',
  },
  {
    index: 11,
    id: 's12',
    code: 'S12',
    skill: 'Kelime',
    targetLevel: 'B1',
    topic: 'Yakın Anlamlı Çeldirici (Düşük Ayırt Edicilik)',
    sampleDescription: 'Seviyeler arası tutarsız yanıtlanan kelime sorusu.',
  },
  {
    index: 12,
    id: 's13',
    code: 'S13',
    skill: 'Okuma',
    targetLevel: 'B2',
    topic: 'Metin İçi Çıkarım & Zıtlık Bağlaçları',
    sampleDescription: 'Despite / Although yapısı ile yazarın tutumunu anlama.',
  },
  {
    index: 13,
    id: 's14',
    code: 'S14',
    skill: 'Dilbilgisi',
    targetLevel: 'C1',
    topic: 'Inversion & Mixed Conditionals',
    sampleDescription: 'Not only ___ the deadline, but she also improved the report.',
  },
  {
    index: 14,
    id: 's15',
    code: 'S15',
    skill: 'Kullanım',
    targetLevel: 'C1',
    topic: 'Akademik Üslup & İnce Nüanslar',
    sampleDescription: 'Resmî akademik metinde en uygun geçiş ifadesini seçme.',
  },
] as const;

/**
 * Müşteri dosyasında verilen birebir örnek öğrenci kayıtları.
 */
export const INSTRUCTOR_SAMPLE_RECORDS: readonly StudentRecord[] = [
  {
    id: '301',
    answers: [1, 1, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    longExamLevel: 'A2',
    isInstructorSample: true,
  },
  {
    id: '302',
    answers: [1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1],
    longExamLevel: 'B2',
    isInstructorSample: true,
  },
] as const;

interface ItemIRTParams {
  /** Zorluk parametresi (b): düşük değer kolay, yüksek değer zor */
  difficulty: number;
  /** Ayırt edicilik (a): yüksek değer seviye sınırını keskin ayırır */
  discrimination: number;
}

const ITEM_PARAMS: readonly ItemIRTParams[] = [
  { difficulty: -1.65, discrimination: 1.9 }, // S1 - A1 temel
  { difficulty: -1.03, discrimination: 4.8 }, // S2 - A1/A2 kritik eşik
  { difficulty: -0.14, discrimination: 5.0 }, // S3 - A2/B1 kritik eşik
  { difficulty: -1.00, discrimination: 4.2 }, // S4 - A1/A2 doğrulayıcı
  { difficulty: -0.82, discrimination: 2.6 }, // S5 - A2 pekiştirici
  { difficulty: 0.25, discrimination: 2.2 },  // S6 - B1 kelime
  { difficulty: 0.62, discrimination: 5.2 },  // S7 - B1/B2 kritik eşik
  { difficulty: 0.05, discrimination: 0.25 }, // S8 - düşük ayırt edicilik
  { difficulty: 0.02, discrimination: 2.1 },  // S9 - B1 okuma
  { difficulty: -0.10, discrimination: 4.6 }, // S10 - A2/B1 kritik eşik
  { difficulty: 0.66, discrimination: 4.2 },  // S11 - B1/B2 dilbilgisi
  { difficulty: -0.05, discrimination: 0.2 }, // S12 - düşük ayırt edicilik
  { difficulty: 0.72, discrimination: 3.8 },  // S13 - B2 okuma çıkarım
  { difficulty: 1.42, discrimination: 5.4 },  // S14 - B2/C1 kritik eşik
  { difficulty: 1.36, discrimination: 4.3 },  // S15 - B2/C1 akademik kullanım
];

const LEVEL_THETA_RANGES: Record<CEFRLevel, { min: number; max: number; count: number }> = {
  A1: { min: -1.85, max: -1.18, count: 52 },
  A2: { min: -0.88, max: -0.28, count: 53 },
  B1: { min: 0.02, max: 0.48, count: 54 },
  B2: { min: 0.78, max: 1.24, count: 51 },
  C1: { min: 1.56, max: 2.18, count: 48 },
};

/**
 * Deterministik sözde rastgele sayı üreteci (Mulberry32).
 * Aynı veri seti her açılışta tutarlı sonuçlar üretir.
 */
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateSyntheticDataset(seed = 20261223): StudentRecord[] {
  const rng = createSeededRng(seed);
  const generated: StudentRecord[] = [...INSTRUCTOR_SAMPLE_RECORDS];

  const orderedPool: Array<{ level: CEFRLevel; theta: number }> = [];
  (Object.keys(LEVEL_THETA_RANGES) as CEFRLevel[]).forEach((level) => {
    const { min, max, count } = LEVEL_THETA_RANGES[level];
    for (let i = 0; i < count; i++) {
      const ratio = (i + rng()) / count;
      const theta = min + ratio * (max - min);
      orderedPool.push({ level, theta });
    }
  });

  // Seviyeleri deterministik olarak karıştır (stratified sırayı bozmadan gerçekçi öğrenci akışı)
  for (let i = orderedPool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = orderedPool[i];
    orderedPool[i] = orderedPool[j];
    orderedPool[j] = temp;
  }

  orderedPool.forEach((entry, idx) => {
    const answers: BinaryAnswer[] = ITEM_PARAMS.map((item) => {
      const logit = item.discrimination * (entry.theta - item.difficulty);
      const prob = 1 / (1 + Math.exp(-logit));
      // Çok küçük bir tahmin/dikkatsizlik gürültüsü (%2) ekle
      const adjustedProb = 0.02 + 0.96 * prob;
      return rng() < adjustedProb ? 1 : 0;
    });

    generated.push({
      id: String(303 + idx),
      answers,
      longExamLevel: entry.level,
    });
  });

  return generated;
}

export const DEFAULT_DATASET: readonly StudentRecord[] = generateSyntheticDataset();

export const DEFAULT_TREE_CONFIG = {
  maxDepth: 5,
  minSamplesSplit: 8,
  minSamplesLeaf: 3,
  testRatio: 0.25,
} as const;
