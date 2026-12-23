import { QUIZ_QUESTIONS } from '../data/quizQuestions';
import { BinaryAnswer, CEFRLevel, QuestionSkill } from '../types/placement';

export interface SkillBreakdown {
  skill: QuestionSkill;
  correct: number;
  total: number;
  pct: number;
}

export interface RewardOption {
  id: string;
  title: string;
  badge: string;
  description: string;
  bonusXp: number;
  promoCode: string;
}

export interface PersonalReport {
  headline: string;
  badgeTitle: string;
  message: string;
  sentences: string[];
  correctCount: number;
  totalCount: number;
  earnedXp: number;
  strengths: string[];
  gaps: string[];
  skillBreakdown: SkillBreakdown[];
}

export const CHEST_REWARDS: readonly RewardOption[] = [
  {
    id: 'speaking-pass',
    title: '1 Ücretsiz Speaking Club Dersi',
    badge: 'Popüler Ödül',
    description: 'Osmangazi Dil Kursu hafta sonu İngilizce konuşma kulübüne ücretsiz misafir katılım hakkı.',
    bonusXp: 75,
    promoCode: 'OSMAN-SPEAK1',
  },
  {
    id: 'early-discount',
    title: 'İlk Kurda %15 Seviye Testi İndirimi',
    badge: 'Sürpriz Fırsat',
    description: 'Bu sonucu kurs danışmanına gösterdiğinde ilk dönem kaydında %15 indirim uygulanır.',
    bonusXp: 100,
    promoCode: 'OSMAN-TEST15',
  },
  {
    id: 'coach-session',
    title: '20 Dk Birebir Eğitmen Koçluğu',
    badge: 'Özel Destek',
    description: 'Zayıf çıktığın konulara göre eğitmenle ücretsiz 20 dakikalık kişisel çalışma planı seansı.',
    bonusXp: 90,
    promoCode: 'OSMAN-KOC20',
  },
] as const;

function joinTurkishList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  const hasInternalVe = items[0].includes(' ve ') || items[1].includes(' ve ');
  return hasInternalVe ? `${items[0]} ile ${items[1]}` : `${items[0]} ve ${items[1]}`;
}

function capitalizeTr(text: string): string {
  if (!text) return '';
  return text.charAt(0).toLocaleUpperCase('tr-TR') + text.slice(1);
}

/**
 * Öğrencinin 15 soruluk gerçek doğru/yanlış dağılımına göre EN FAZLA 3 CÜMLELİK
 * kişiselleştirilmiş, motive edici ve samimi sonuç raporu üretir.
 */
export function generatePersonalReport(
  answers: readonly BinaryAnswer[],
  predictedLevel: CEFRLevel,
): PersonalReport {
  const correctTopics: string[] = [];
  const wrongTopics: string[] = [];

  const skills: QuestionSkill[] = ['Dilbilgisi', 'Kelime', 'Okuma', 'Kullanım'];
  const skillMap: Record<QuestionSkill, { correct: number; total: number }> = {
    Dilbilgisi: { correct: 0, total: 0 },
    Kelime: { correct: 0, total: 0 },
    Okuma: { correct: 0, total: 0 },
    Kullanım: { correct: 0, total: 0 },
  };

  let correctCount = 0;

  QUIZ_QUESTIONS.forEach((q, idx) => {
    const isRight = answers[idx] === 1;
    skillMap[q.skill].total += 1;
    if (isRight) {
      correctCount += 1;
      skillMap[q.skill].correct += 1;
      correctTopics.push(q.shortTopic);
    } else {
      wrongTopics.push(q.shortTopic);
    }
  });

  const skillBreakdown: SkillBreakdown[] = skills.map((skill) => {
    const { correct, total } = skillMap[skill];
    return {
      skill,
      correct,
      total,
      pct: total > 0 ? Math.round((correct / total) * 100) : 0,
    };
  });

  // Doğru yapılan en zor (en üst seviye) 2 konuyu öne çıkar
  const strengths = correctTopics.slice(-2);
  const gaps = wrongTopics.slice(0, 2);
  const strengthText = joinTurkishList(strengths);
  const gapText = joinTurkishList(gaps);

  const baseXpByLevel: Record<CEFRLevel, number> = {
    A1: 60,
    A2: 95,
    B1: 135,
    B2: 180,
    C1: 240,
  };
  const earnedXp = baseXpByLevel[predictedLevel] + correctCount * 10;

  let headline = '';
  let badgeTitle = '';
  let sentences: string[] = [];

  if (predictedLevel === 'A1' || correctCount <= 4) {
    headline = 'İlk Kıvılcım Çaktı — Yolun Başındayız!';
    badgeTitle = 'Cesur Başlangıç';
    if (strengths.length > 0) {
      sentences = [
        `${capitalizeTr(strengthText)} tarafında güzel bir kıvılcım yakalamışsın ama dürüst olalım, önümüzde hâlâ oldukça uzun ve terleten bir yol var.`,
        `İlk adımı atmak da o yolda tek başına yürümek de zordur, biliyoruz.`,
        `Ama koluna girip seni sıfırdan hedefine taşıyacak bir dost olarak Osmangazi'de her zaman buradayız.`,
      ];
    } else {
      sentences = [
        `Açık konuşalım, şu an tam sıfır noktasındayız ve önümüzde bayağı uzun bir yol var.`,
        `İlk adımı atmak da o yolda yürümek de göz korkutucu gelebilir.`,
        `Hiç dert etme; koluna girip seni ilk cümlenden akıcı İngilizceye taşıyacak bir dost olarak her zaman buradayız.`,
      ];
    }
  } else if (predictedLevel === 'A2') {
    headline = 'Temel Atıldı, Şimdi Hızlanma Zamanı!';
    badgeTitle = 'Yükselen Kaşif';
    sentences = [
      gaps.length > 0
        ? `${capitalizeTr(strengthText || 'temel günlük kalıplar')} konusunda fena değilsin ama ${gapText} seni hâlâ zorluyor, açık söyleyelim yolun yarısına gelmedik.`
        : `${capitalizeTr(strengthText || 'temel günlük kalıplar')} tarafında tüm soruları temiz geçtin, sağlam bir başlangıç yaptın.`,
      `Tek başına gramer boğuşmasında takılıp kalmak çok kolaydır.`,
      `Temelini sağlamlaştırıp seni akıcı konuşmaya geçirecek bir yol arkadaşı olarak Osmangazi'de yanındayız.`,
    ];
  } else if (predictedLevel === 'B1') {
    headline = 'Orta Seviye Eşiğini Aştın!';
    badgeTitle = 'Bağımsız Yolcu';
    sentences = [
      `${capitalizeTr(strengthText || 'günlük ve orta seviye yapılar')} tarafında sağlam bir refleksin var, artık İngilizceyi gerçekten kullanmaya başlamışsın.`,
      gaps.length > 0
        ? `Ancak ${gapText} hâlâ seni üst lige çıkmaktan alıkoyan ince pürüzler olarak duruyor.`
        : `Tüm sorularda yüksek tutarlılık gösterdin, şimdi hız ve konuşma akıcılığına odaklanma zamanı.`,
      `Bu seviyeyi pratik odaklı derslerle pekiştirip seni B2 akıcılığına çıkarmak için buradayız.`,
    ];
  } else if (predictedLevel === 'B2') {
    headline = 'Üst Orta Seviyedesin — Zirve Çok Yakın!';
    badgeTitle = 'Akıcı Stratejist';
    sentences = [
      `Gerçekten güçlü bir sonuç: ${strengthText || 'karmaşık dilbilgisi ve okuma'} gibi zorlu alanlarda rahatça ilerlemişsin.`,
      gaps.length > 0
        ? `Yalnızca ${gapText} gibi ince C1 nüanslarında küçük dokunuşlara ihtiyacın var.`
        : `Neredeyse kusursuz bir refleksle tüm ana eşikleri aşmayı başardın.`,
      `Son dokunuşla seni C1 yetkinliğine ve IELTS/TOEFL özgüvenine taşıyacak ekibimizle hazırız.`,
    ];
  } else {
    headline = 'İleri Düzey Hakimiyet — Şampiyon Ligi!';
    badgeTitle = 'C1 Ustası';
    sentences = [
      `Tebrikler, ${strengthText || 'ileri dilbilgisi ve akademik üslup'} dâhil en zorlu eşikleri ustalıkla geçtin.`,
      gaps.length > 0
        ? `Küçük bir detay olarak ${gapText} konusuna kısa bir göz atmak seni kusursuzluğa taşıyacaktır.`
        : `15 soruda üst düzey tutarlılıkla dil hâkimiyetini kanıtladın.`,
      `Bu seviyeyi canlı tutmak ve uluslararası sınav hedeflerini perçinlemek için C1 kulübümüzde seni bekliyoruz.`,
    ];
  }

  return {
    headline,
    badgeTitle,
    message: sentences.join(' '),
    sentences,
    correctCount,
    totalCount: QUIZ_QUESTIONS.length,
    earnedXp,
    strengths,
    gaps,
    skillBreakdown,
  };
}
