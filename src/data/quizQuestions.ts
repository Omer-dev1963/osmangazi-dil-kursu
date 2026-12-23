import { CEFRLevel, QuestionSkill } from '../types/placement';

export interface QuizQuestion {
  index: number;
  code: string;
  targetLevel: CEFRLevel;
  skill: QuestionSkill;
  shortTopic: string;
  prompt: string;
  options: readonly [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationTr: string;
  gapAdviceTr: string;
}

/**
 * S1..S15 karar ağacı özellikleriyle birebir eşleşen 15 gerçek çoktan seçmeli İngilizce soru.
 */
export const QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    index: 0,
    code: 'S1',
    targetLevel: 'A1',
    skill: 'Dilbilgisi',
    shortTopic: 'temel "to be" yapısı',
    prompt: 'She ___ a very kind English teacher at our school.',
    options: ['am', 'is', 'are', 'be'],
    correctIndex: 1,
    explanationTr: '"She" tekil üçüncü şahıs olduğu için "is" kullanılır.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Özne–fiil uyumunda "am / is / are" kullanımını temel cümle kurulumlarıyla hızlıca oturtmalısın.',
  },
  {
    index: 1,
    code: 'S2',
    targetLevel: 'A2',
    skill: 'Dilbilgisi',
    shortTopic: 'şimdiki zaman (Present Continuous)',
    prompt: 'Look outside! It ___ heavily right now, so take your umbrella.',
    options: ['rains', 'rained', 'is raining', 'rain'],
    correctIndex: 2,
    explanationTr: '"Look!" ve "right now" şu an olan eylemi gösterdiği için "is raining" doğrudur.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Şu an gerçekleşen olayları anlatan şimdiki zaman (Present Continuous) ve geniş zaman farkını tekrar etmelisin.',
  },
  {
    index: 2,
    code: 'S3',
    targetLevel: 'B1',
    skill: 'Dilbilgisi',
    shortTopic: 'Present Perfect ve since/for ayrımı',
    prompt: 'I have lived in Bursa ___ 2019 and I really love this city.',
    options: ['for', 'since', 'from', 'during'],
    correctIndex: 1,
    explanationTr: 'Belirli bir başlangıç yılı (2019) ile "since" kullanılır.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Geçmişte başlayıp süren eylemlerde "since" (başlangıç noktası) ve "for" (süre) ayrımını çalışmalısın.',
  },
  {
    index: 3,
    code: 'S4',
    targetLevel: 'A2',
    skill: 'Kelime',
    shortTopic: 'zaman edatları (in / on / at)',
    prompt: 'Our speaking club usually meets ___ Friday mornings.',
    options: ['in', 'at', 'on', 'to'],
    correctIndex: 2,
    explanationTr: 'Gün isimleri ve günün bölümleri (Friday mornings) ile "on" edatı kullanılır.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Saat, gün ve ay ifadelerinde "in / on / at" zaman edatlarını pratik örneklerle pekiştirmelisin.',
  },
  {
    index: 4,
    code: 'S5',
    targetLevel: 'A2',
    skill: 'Dilbilgisi',
    shortTopic: 'geçmiş zaman (Simple Past)',
    prompt: 'They ___ to the archaeology museum together last weekend.',
    options: ['go', 'went', 'gone', 'going'],
    correctIndex: 1,
    explanationTr: '"Last weekend" geçmiş zaman gerektirir; "go" fiilinin 2. hâli "went" olur.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Geçmiş zaman (Simple Past) ve sık kullanılan düzensiz fiillerin ikinci hâllerine odaklanmalısın.',
  },
  {
    index: 5,
    code: 'S6',
    targetLevel: 'B1',
    skill: 'Kelime',
    shortTopic: 'bağlam içi kelime seçimi',
    prompt: 'Because of the storm, the manager decided to ___ the meeting until Monday.',
    options: ['postpone', 'borrow', 'repair', 'insist'],
    correctIndex: 0,
    explanationTr: '"Postpone" ertelemek anlamındadır ve bağlama tam uyar.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Günlük iş ve okul bağlamında sık geçen fiilleri cümle içindeki ipuçlarıyla eşleştirme pratiği yapmalısın.',
  },
  {
    index: 6,
    code: 'S7',
    targetLevel: 'B2',
    skill: 'Dilbilgisi',
    shortTopic: 'koşul cümleleri (Type 3 Conditional)',
    prompt: 'If she had practiced speaking every day, she ___ the interview easily.',
    options: ['will pass', 'passed', 'would have passed', 'passes'],
    correctIndex: 2,
    explanationTr: 'Geçmişteki gerçekleşmemiş koşul (Type 3) için "would have + V3" kullanılır.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Geçmişe dönük varsayım kuran Type 3 koşul cümlelerinde ("had + V3 → would have + V3") kalıbını pekiştirmelisin.',
  },
  {
    index: 7,
    code: 'S8',
    targetLevel: 'A2',
    skill: 'Kullanım',
    shortTopic: 'günlük iletişim kalıpları',
    prompt: '"Would you like a cup of Turkish coffee?" — "___"',
    options: [
      'Yes, please. That sounds lovely!',
      'I am twenty years old.',
      'It is on the second floor.',
      'Yesterday morning.',
    ],
    correctIndex: 0,
    explanationTr: 'Nazik ikrama en doğal kabul yanıtı "Yes, please. That sounds lovely!" olur.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Günlük konuşma ve nazik ikram/teşekkür diyaloglarında doğal kalıp yanıtları çalışmalısın.',
  },
  {
    index: 8,
    code: 'S9',
    targetLevel: 'B1',
    skill: 'Okuma',
    shortTopic: 'kısa paragraf ana fikri',
    prompt:
      'Notice: "Library study rooms remain open until 10 p.m. during exam week, but group discussions are only allowed on the third floor." What does this notice say?',
    options: [
      'The library closes earlier during exam week.',
      'Students can talk in groups only on the third floor.',
      'No one may enter the third floor after 10 p.m.',
      'Study rooms are closed to exam students.',
    ],
    correctIndex: 1,
    explanationTr: 'Metin grup tartışmalarının yalnızca üçüncü katta serbest olduğunu belirtir.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Kısa duyuru ve paragraflarda "but / only" gibi sınırlandıran ipuçlarını yakalayarak ana fikir çıkarma pratiği yapmalısın.',
  },
  {
    index: 9,
    code: 'S10',
    targetLevel: 'B1',
    skill: 'Dilbilgisi',
    shortTopic: 'edilgen yapı ve kısaltılmış sıfat cümlesi',
    prompt: 'The historic stone bridge ___ in 1442 is still visited by thousands today.',
    options: ['building', 'built', 'was built', 'to build'],
    correctIndex: 1,
    explanationTr: 'Edilgen kısaltma (which was built -> built) doğru yapıdır.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Edilgen çatı (Passive Voice) ve kısaltılmış sıfat cümleciklerinde (V3 vs V-ing) kullanımını tekrar etmelisin.',
  },
  {
    index: 10,
    code: 'S11',
    targetLevel: 'B2',
    skill: 'Dilbilgisi',
    shortTopic: 'geçmişe dönük çıkarım (Modals of Deduction)',
    prompt: 'The lights are off and nobody answered the bell; they ___ left early.',
    options: ['must have', 'should', 'can', 'had to'],
    correctIndex: 0,
    explanationTr: 'Güçlü kanıta dayalı geçmiş çıkarımda "must have + V3" kullanılır.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Kanıta dayalı tahmin yapan "must have / might have / can\'t have + V3" çıkarım kiplerine çalışmalısın.',
  },
  {
    index: 11,
    code: 'S12',
    targetLevel: 'B1',
    skill: 'Kelime',
    shortTopic: 'yakın anlamlı kelimeler',
    prompt: 'Could you give me a brief ___ of the article before the presentation?',
    options: ['summary', 'recipe', 'salary', 'luggage'],
    correctIndex: 0,
    explanationTr: 'Bir makalenin kısa özeti için "summary" kelimesi kullanılır.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Okuma ve sunum bağlamında sık geçen temel isim gruplarını (kelime dağarcığı) genişletmelisin.',
  },
  {
    index: 12,
    code: 'S13',
    targetLevel: 'B2',
    skill: 'Okuma',
    shortTopic: 'zıtlık bağlaçları ve çıkarım',
    prompt: '___ the tight deadline, the design team delivered an impressively polished prototype.',
    options: ['Although', 'Despite', 'However', 'Because'],
    correctIndex: 1,
    explanationTr: '"Despite" ardından tam cümle değil isim öbeği (the tight deadline) alır.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Zıtlık bağlaçlarında "Although + cümle" ile "Despite + isim öbeği" yapısal farkını pekiştirmelisin.',
  },
  {
    index: 13,
    code: 'S14',
    targetLevel: 'C1',
    skill: 'Dilbilgisi',
    shortTopic: 'devrik cümle (Inversion)',
    prompt: 'Not only ___ the project ahead of schedule, but she also mentored two new colleagues.',
    options: [
      'she finished',
      'did she finish',
      'finished she',
      'she had finished',
    ],
    correctIndex: 1,
    explanationTr: '"Not only" cümle başında olduğunda yardımcı fiil öznenin önüne geçer ("did she finish").',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: C1 düzeyindeki "Not only / Never / Seldom" başlangıçlı devrik cümle (Inversion) yapılarını pratik yapmalısın.',
  },
  {
    index: 14,
    code: 'S15',
    targetLevel: 'C1',
    skill: 'Kullanım',
    shortTopic: 'akademik üslup ve ince nüanslar',
    prompt:
      'The new findings appear promising; ___, further longitudinal studies are required to confirm long-term efficacy.',
    options: ['nevertheless', 'besides', 'for instance', 'in addition'],
    correctIndex: 0,
    explanationTr: 'Akademik metinde olumlu bulguya karşı temkinli zıtlık kurmak için "nevertheless" en doğru bağlaçtır.',
    gapAdviceTr:
      'Bu konudan eksiğiniz var: Akademik metinlerde karşıtlık ve geçiş sağlayan üst düzey bağlaçları ("nevertheless / albeit / consequently") incelemelisin.',
  },
] as const;
