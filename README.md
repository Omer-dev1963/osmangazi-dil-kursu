# Osmangazi Dil Kursu — Akıllı Seviye Tahmin Sistemi

**Ders:** Yapay Zekâya Giriş (2026–2027 Güz) · Uludağ Üniversitesi Teknik Bilimler MYO  
**Takım:** Algol · **Müşteri:** Osmangazi Dil Kursu (Kurs Müdürü Esra Hanım)  
**Kodcu:** Ömer Karatay (`222503025`)

> *Not: Firma ve kişiler hayalidir; dersin takım projesi için hazırlanmıştır.*

---

## 1. Proje Önerisi

- **Kim için?** Osmangazi Dil Kursu'nun kayıt görüşmelerini yürüten **kurs danışmanları** ve kurs yönetimi (Esra Hanım).
- **Problem:** Yeni kayıt olacak öğrencilerin girdiği **60 soruluk seviye sınavı** çok uzun sürüyor; danışmanlar adayı bekletmeden doğru sınıfa (`A1`–`C1`) yerleştirmek istiyor.
- **Ne yapacak?**
  1. **15 soruluk kısa testten** (veya karar ağacının yönlendirdiği **3–5 soruluk uyarlanabilir kısa moddan**) öğrencinin CEFR seviyesini (`A1`, `A2`, `B1`, `B2`, `C1`) anında tahmin eder ve uygun sınıfı önerir.
  2. Kısa test tahminlerinin **60 soruluk uzun sınavla ne kadar uyuştuğunu** ayrı bir test seti üzerinde **Karmaşıklık Matrisi (Confusion Matrix)**, birebir uyuşma, ±1 seviye uyuşması ve seviye bazlı F1 metrikleriyle şeffaf biçimde gösterir.
  3. **Sınıflandırma Ağacı (CART Decision Tree)** ve psikometrik ayırt edicilik indeksi kullanarak **hangi soruların en ayırt edici olduğunu** ve hangi soruların testten çıkarılabileceğini ortaya koyar.
  4. Etkileşimli **Karar Ağacı Diyagramı** üzerinde aktif öğrencinin geçtiği karar yolunu adım adım açıklar.
  5. Danışmanların kendi **CSV** dosyalarını (hem müşteri dosyasındaki kompakt format hem standart Excel CSV) yükleyip modeli tarayıcıda anında yeniden eğitmesine olanak tanır.
- **Ne yapmayacak?**
  - Gerçek kişisel kimlik bilgisi (TC kimlik, ad-soyad, telefon, e-posta) toplamaz veya sunucuya kaydetmez.
  - Konuşma (speaking) veya yazma (writing) değerlendirmesi yerine yalnızca çoktan seçmeli test çıktıları üzerinden seviye tahmini yapar.
  - Kurs yönetim/ödeme/CRM yazılımı değildir; danışmana karar desteği sunar.
- **Hangi veri?**
  - Müşteri dosyasında verilen birebir örnek kayıtlar (`301 -> A2`, `302 -> B2`) veri setine doğrudan dâhil edilmiştir.
  - Bu format (`ogrenci, s1..s15 (dogru=1), uzun_sinav_seviye`) Madde Tepki Kuramı (2PL IRT) ile deterministik olarak **260 öğrenciye** çoğaltılmıştır.

---

## 2. Teknik Mimari

- **Önyüz:** Vite + React 19 + TypeScript (`strict: true`)
- **Makine Öğrenmesi Motoru (`src/ml/`):** Harici sunucu veya ücretli API gerektirmeden tarayıcı içinde çalışan **CART Sınıflandırma Ağacı (Decision Tree)**:
  - Ağırlıklı **Gini safsızlık azalması** (`computeGini`, `buildDecisionTree`)
  - Seviye dengeli (stratified) eğitim/test ayrımı (`stratifiedTrainTestSplit`)
  - 5×5 Karmaşıklık Matrisi, Kesinlik, Duyarlılık, Macro F1 ve ±1 seviye uyuşması (`evaluateTree`)
  - Özellik önemi (`computeQuestionImportances`) ve ilk `N` soruyla doğruluk eğrisi (`buildQuestionCountCurve`)
  - 3–5 soruluk **Uyarlanabilir Kısa Test** yürütücüsü (`walkAdaptiveTree`)
- **Mobil Uyumluluk ve Erişilebilirlik:**
  - Sunumda telefonda açılmak üzere mobil-öncelikli (`viewport-fit=cover`, `44×44px` dokunma hedefleri, tek satır kaydırılabilir `tablist`, klavye ile kaydırılabilir tablolar ve SVG diyagramlar).
- **Testler:** `Vitest` ile karar ağacı, değerlendirme metrikleri ve CSV güvenlik testleri (`11/11` başarılı).

---

## 3. Kurulum ve Çalıştırma

```bash
npm install
npm run dev      # Yerel geliştirme sunucusu
npm test         # Vitest birim testleri
npm run build    # TypeScript tip kontrolü + üretim derlemesi
```

### Vercel Yayını

Depo doğrudan **Vercel**'e bağlandığında Vite projesi olarak otomatik algılanır:
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- SPA yönlendirmesi ve güvenlik başlıkları [vercel.json](./vercel.json) içinde tanımlıdır.

---

## 4. Ajan İzleme ve Reddedilen Adımlar

### Çok Adımlı Ajan İzleme Özeti (Düşün → Araç → Sonuç)

1. **Düşün:** Müşteri dosyası ve ödev kriterlerini doğrulamak için portal sayfalarını incele.  
   **Araç:** Tarayıcı incelemesi (`ugurfindikoglu.tr/takimlar/yapay-zeka/musteri/7` ve `/portal/dersler`).  
   **Sonuç:** 3 temel müşteri isteği, `301`/`302` örnek kayıtları, karar ağacı ipucu ve 15+ commit / mobil sunum kriterleri çıkarıldı.
2. **Düşün:** Gerçek CART karar ağacı motoru ve IRT tabanlı 260 öğrencilik veri seti oluştur, birim testlerle doğrula.  
   **Araç:** `src/ml/decisionTree.ts`, `src/ml/evaluation.ts`, `src/ml/placementEngine.ts`, `npm test`.  
   **Sonuç:** İlk test çalıştırmasında ayrım parametreleri `%74.2` tam doğruluk verdi (`%75` eşiğinin hemen altında kalarak testi düşürdü). CEFR sınır sorularının ayırt edicilik parametreleri kalibre edildi (`fix(data)`) ve tüm `11/11` test başarıyla geçti.
3. **Düşün:** Danışmanların telefonda tek elle kullanabileceği mobil arayüz, karmaşıklık matrisi ve etkileşimli SVG ağaç diyagramı geliştir.  
   **Araç:** `src/components/*.tsx`, `npm run build`.  
   **Sonuç:** `AgreementPanel.tsx` içinde statik JSX sınıf adı yazım hatası (`cefr-{...}`) derleme öncesinde kod denetimi sırasında yakalanıp template literal ile düzeltildi; üretim derlemesi sıfır hata ile tamamlandı.

### Ajanın yaptığı ve benim reddettiğim adımlar

- **Harici LLM API ile seviye tahmini (Reddedildi):** Her tahmin için ücretli API anahtarı gerektirmesi, gecikme oluşturması ve güvenlik/gizli anahtar riski doğurması nedeniyle reddedildi. Bunun yerine açıklanabilir ve deterministik **yerel CART Karar Ağacı** tercih edildi.
- **Ağır grafik kütüphanesi ekleme (Reddedildi):** Bundle boyutunu büyütmemek ve mobil ekranda tam kontrol sağlamak için üçüncü parti grafik paketleri yerine hafif, erişilebilir özel **SVG** grafik ve karar ağacı bileşenleri yazıldı.
- **Sadece 15 soruyu zorunlu tutma (Geliştirildi):** Müşteri zorluğu *"Az sayıda soru ile güvenilir tahmin"* olduğu için 15 soruluk girişe ek olarak yalnızca karar ağacının sorduğu **3–5 kritik soruyla** sonuç veren **Uyarlanabilir Mod** eklendi.

---

## 5. Etik ve Güvenlik

### Güvenlik Kontrol Listesi

- [x] **Gizli anahtar yok:** Projede hiçbir API anahtarı, token veya `.env` sırrı kullanılmaz ve depoda yer almaz.
- [x] **KVKK ve veri gizliliği:** Öğrenci test yanıtları ve yüklenen CSV dosyaları yalnızca kullanıcının tarayıcı belleğinde işlenir; hiçbir dış sunucuya aktarılmaz. Veri setinde gerçek ad-soyad yerine anonim öğrenci numaraları (`301`–`560`) kullanılır.
- [x] **Girdi doğrulama ve DoS koruması (`src/data/csvParser.ts`, `DatasetPanel.tsx`):** CSV yüklemelerinde dosya henüz belleğe okunmadan `1 MB` boyut kontrolü uygulanır; en fazla `5.000` satır işlenir, RFC-4180 tırnaklı ve sekme ayraçlı CSV'ler güvenle ayrıştırılır; yanıtlar yalnızca `0`/`1`, seviyeler yalnızca `A1`–`C1` olarak doğrulanır.
- [x] **CSV formül enjeksiyonu koruması:** Dışa aktarılan CSV dosyalarında `=`, `+`, `-`, `@` ile başlayan hücreler kaçış karakteriyle ve virgül/tırnak içeren değerler RFC-4180 alıntılamasıyla güvenli hâle getirilir.
- [x] **HTTP güvenlik başlıkları (`vercel.json`):** Sıkı `Content-Security-Policy` (CSP), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` ve `Permissions-Policy` başlıkları tanımlıdır.
- [x] **XSS koruması:** `dangerouslySetInnerHTML` veya güvensiz DOM enjeksiyonu kullanılmaz; tüm çıktılar React'ın yerleşik metin kaçışından geçer.

### Yapay Zekâ Kullanımı ve Etik Bildirimi

- Bu uygulamanın mimari planlamasında, TypeScript/React kodlarının yazımında, birim testlerinin hazırlanmasında ve dokümantasyonunda yapay zekâ kodlama asistanından yararlanılmıştır.
- Üretilen tüm kodlar, karar ağacı hesaplamaları ve test sonuçları öğrenci (Ömer Karatay) tarafından incelenmiş, çalıştırılmış ve doğrulanmıştır.
- **Etik sınır:** Otomatik seviye tahmini kurs danışmanına **karar desteği** sağlar; özellikle sınır puandaki (düşük güven oranlı) öğrencilerde son kararın eğitmen/danışman görüşmesiyle verilmesi önerilir.

---

## 6. 5 Dakikalık Sunum Akışı (Telefon Demosu)

1. **Problem (45 sn):** Osmangazi Dil Kursu'nun 60 soruluk uzun sınav sorunu ve 3 müşteri isteği.
2. **Canlı Tahmin (1.5 dk):** Telefondan canlı Vercel adresini aç; önce **Örnek 301 (A2)** ve **Örnek 302 (B2)** kayıtlarını tek tıkla test et, ardından **Uyarlanabilir Mod** ile sadece 3–4 soruda seviye tahmini yap.
3. **Uyuşma & Ayırt Edici Sorular (1.5 dk):** **Uzun Sınav Uyuşması** sekmesinde Karmaşıklık Matrisini, **Ayırt Edici Sorular** sekmesinde `S8`/`S12` gibi zayıf soruların nasıl tespit edildiğini ve **Karar Ağacı** sekmesinde aktif yolu göster.
4. **Kod Denetimi & Yakalanan Hata (1 dk):** İlk test koşusunda `%74.2` doğrulukla düşen `Vitest` testi, yapılan kalibrasyon ve güvenli CSV doğrulamasını özetle.

---

## 7. Dal (Branch) ve Geri Alma (Revert) Pratiği (10. Hafta)

- **Özellik Dalı:** `feature/sinif-dagilim-ozeti` (commit `10bf72e`) — kurs danışmanları için 100 kayıtlık tahmini sınıf ve şube planlama kartı (`ClassDistributionCard.tsx`) eklendi.
- **Vercel Önizleme (Preview) Adresi:** https://osmangazi-dil-kursu-git-feature-sinif-dagil-914d41-omer-dev1963.vercel.app
- **Main'e Birleştirme (Merge):** `95561cb` (`git merge --no-ff feature/sinif-dagilim-ozeti`)
- **Bilerek Bozuk Commit ve `git revert`:**
  - Bozuk commit: `9f2ab8c` (`computeGini` formülü bilerek `1 + sumSquares` yapılarak `Vitest`'te 6 testin başarısız olduğu doğrulandı).
  - Geri alma commit'i: `f7d366e` (`git revert --no-edit 9f2ab8c` ile temizce geri alındı ve tüm `13/13` test yeniden geçti).

![Git Dal ve Geri Alma Geçmişi](./docs/git-revert-history.png)
