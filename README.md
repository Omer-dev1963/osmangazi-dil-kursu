# Osmangazi Dil Kursu — Akıllı Seviye Tahmin Sistemi

**Ders:** Yapay Zekâya Giriş (2026–2027 Güz) · Uludağ Üniversitesi Teknik Bilimler MYO  
**Takım:** Algol · **Müşteri:** Osmangazi Dil Kursu (Kurs Müdürü Esra Hanım)  
**Geliştirici:** Ömer Karatay (`222503025`)  
**Canlı Uygulama (Vercel):** https://osmangazi-dil-kursu.vercel.app  
**11. Hafta Ücretsiz API Mini Uygulaması:** https://bursa-hava-doviz.vercel.app ([GitHub](https://github.com/Omer-dev1963/bursa-hava-doviz))

> *Not: Firma ve kişiler hayalidir; dersin projesi için hazırlanmıştır.*

---

## 1. Proje Önerisi ve İki Modlu Mimari

- **Kim için?** İki farklı kullanıcı grubu net biçimde ayrılmıştır:
  1. **Öğrenci / Aday Vitrini (Varsayılan Açılış):** Kayıt olmadan 15 soruluk İngilizce seviye testini çözen, canlı `A1–C1` İngilizce telaffuz önizlemesini dinleyen, yazdırılabilir dijital CEFR seviye belgesini, en fazla 3 cümlelik kişisel koç değerlendirmesini, kilitli (yeşil/kırmızı) konu eksiği karnesini ve kurs programlarını inceleyen adaylar.
  2. **Danışman & YZ Paneli (Sağ Üst Tek Tık Geçiş):** Kurs danışmanları ve yönetim için 15 soruluk hızlı tahmin (`Örnek 301 / 302`), 3–5 soruluk uyarlanabilir kısa görüşme, 60 soruluk uzun sınavla uyuşma (5×5 Karmaşıklık Matrisi), soru ayırt edicilik analizi (`Gini` & `D`), etkileşimli SVG Karar Ağacı ve CSV ile canlı yeniden eğitim kokpiti.
- **Problem:** Yeni kayıt olacak öğrencilerin girdiği **60 soruluk seviye sınavı** çok uzun sürüyor; hem adaylar yorulmadan hızlıca seviyelerini öğrenmek hem de danışmanlar öğrencileri doğru sınıfa (`A1`–`C1`) güvenle yerleştirmek istiyor.
- **Ne yapmayacak?**
  - Gerçek kişisel kimlik bilgisi (TC kimlik, ad-soyad, telefon, e-posta) toplamaz veya dış sunucuya kaydetmez.
  - Kurs yönetiminin onaylamadığı ticari indirim/kampanya vaadi vermez; sınav sonu motivasyon sandıkları yalnızca eğitsel çalışma rehberleri ve XP rozeti sunar.
  - Konuşma (speaking) veya yazma (writing) değerlendirmesi yerine çoktan seçmeli test çıktıları üzerinden karar desteği sağlar.
- **Hangi veri?**
  - Müşteri dosyasında verilen birebir örnek kayıtlar (`301 -> A2`, `302 -> B2`) veri setine doğrudan dâhil edilmiştir.
  - Bu format (`ogrenci, s1..s15 (dogru=1), uzun_sinav_seviye`) Madde Tepki Kuramı (2PL IRT) ile deterministik olarak **260 öğrenciye** çoğaltılmıştır.

---

## 2. Teknik Mimari

- **Önyüz:** Vite 6 + React 19 + TypeScript (`strict: true`)
- **Makine Öğrenmesi Motoru (`src/ml/`):** Harici sunucu veya ücretli API gerektirmeden tarayıcı içinde çalışan **CART Sınıflandırma Ağacı (Decision Tree)**:
  - Ağırlıklı **Gini safsızlık azalması** (`computeGini`, `buildDecisionTree`)
  - **Puan Tutarlılık Koruması (`applyScoreConsistencyGuard`):** Şans eseri zor bir soruyu doğru yapan düşük puanlı yanıtların üst seviyelere (ör. `7/15 → C1`) sıçramasını engelleyen kalibrasyon katmanı
  - Seviye dengeli (stratified) eğitim/test ayrımı (`stratifiedTrainTestSplit`)
  - 5×5 Karmaşıklık Matrisi, Kesinlik, Duyarlılık, Macro F1 ve ±1 seviye uyuşması (`evaluateTree`)
  - Özellik önemi (`computeQuestionImportances`) ve ilk `N` soruyla doğruluk eğrisi (`buildQuestionCountCurve`)
  - 3–5 soruluk **Uyarlanabilir Kısa Test** yürütücüsü (`walkAdaptiveTree`)
  - En fazla 3 cümlelik kişiselleştirilmiş koç raporu ve 15 soruluk konu eksiği analizi (`personalReport.ts`, `quizQuestions.ts`)
- **Kullanılabilirlik ve Mobil Uyumluluk:**
  - Sunumda telefonda açılmak üzere mobil-öncelikli (`viewport-fit=cover`, `44×44px` dokunma hedefleri, tek satır kaydırılabilir `tablist`, klavye kısayolları `A–D` / `Enter`, kalıcı sınav karnesi, yarım kalan sınav kurtarma ve `@media print` PDF/yazdırma desteği).
- **Testler:** `Vitest` ile karar ağacı, tutarlılık koruması, kişisel koç raporu ve CSV güvenlik testleri (**`17/17` başarılı**).

---

## 3. Kurulum ve Çalıştırma

```bash
npm install
npm run dev      # Yerel geliştirme sunucusu
npm test         # Vitest birim testleri (17/17)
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
   **Sonuç:** İlk test koşusunda ayrım parametreleri `%74.2` tam doğruluk verdi (`%75` eşiğinin hemen altında kalarak testi düşürdü). CEFR sınır sorularının ayırt edicilik parametreleri kalibre edildi (`fix(data)`) ve doğruluk `%80+` seviyesine taşındı.
3. **Düşün:** Öğrenci gözüyle 15 soruluk gerçek sınavı uçtan uca test et ve uç durumları yakala.  
   **Araç:** Canlı tarayıcı testi + `src/ml/decisionTree.ts` + `src/ml/placement.test.ts`.  
   **Sonuç:** `7/15` doğru yapıp `S14` (C1) sorusunu rastgele bilen bir adayın karar ağacı tarafından `C1` tahmin edildiği yakalandı. `applyScoreConsistencyGuard` kalibrasyonu eklenerek tüm `17/17` testin geçmesi sağlandı (`%80.3` birebir, `%100` ±1 uyuşma).

### Ajanın yaptığı ve benim reddettiğim / düzelttiğim adımlar

- **Harici LLM API ile seviye tahmini (Reddedildi):** Her tahmin için ücretli API anahtarı gerektirmesi, gecikme oluşturması ve güvenlik riski doğurması nedeniyle reddedildi. Bunun yerine açıklanabilir ve deterministik **yerel CART Karar Ağacı** tercih edildi.
- **Sadece ham ağaç çıktısına güvenmek — `7/15 → C1` hatası (Reddedildi & Kalibre Edildi):** Karar ağacının tek bir zor sorudaki şans isabetiyle düşük puanlı adayı `C1` çıkarması gerçek sınav mantığına aykırı bulundu; puan ve temel soru tutarlılık koruması eklendi.
- **Onaysız ticari indirim/kupon ödülleri (Reddedildi):** Kurs yönetiminin taahhüt etmediği `%15 indirim` gibi ticari kampanya vaatleri kaldırıldı; yerine tamamen eğitsel çalışma rehberleri ve XP rozetleri yerleştirildi.
- **Teknik YZ sekmelerinin öğrenci vitrinine karışması (Yeniden Mimarilendirildi):** `Confusion Matrix`, `Gini` ve `CSV yükleme` araçları öğrencinin gözünden ayrılıp sağ üstteki tek tık **`Danışman & YZ Paneli`** altında toplandı.
- **Ağır grafik kütüphanesi ekleme (Reddedildi):** Bundle boyutunu küçük tutmak ve mobil ekranda tam kontrol sağlamak için üçüncü parti grafik paketleri yerine hafif, erişilebilir özel **SVG** grafik ve karar ağacı bileşenleri yazıldı.

---

## 5. Etik ve Güvenlik

### Güvenlik Kontrol Listesi

- [x] **Gizli anahtar yok:** Projede hiçbir API anahtarı, token veya `.env` sırrı kullanılmaz ve depoda yer almaz.
- [x] **KVKK ve veri gizliliği:** Öğrenci test yanıtları ve yüklenen CSV dosyaları yalnızca kullanıcının tarayıcı belleğinde işlenir; hiçbir dış sunucuya aktarılmaz. Veri setinde gerçek ad-soyad yerine anonim öğrenci numaraları (`301`–`560`) kullanılır.
- [x] **Girdi doğrulama ve DoS koruması (`src/data/csvParser.ts`, `DatasetPanel.tsx`):** CSV yüklemelerinde dosya henüz belleğe okunmadan `1 MB` boyut kontrolü uygulanır; en fazla `5.000` satır işlenir, RFC-4180 tırnaklı ve sekme ayraçlı CSV'ler güvenle ayrıştırılır; yanıtlar yalnızca `0`/`1`, seviyeler yalnızca `A1`–`C1` olarak doğrulanır.
- [x] **CSV formül enjeksiyonu koruması:** Dışa aktarılan CSV dosyalarında `=`, `+`, `-`, `@` ile başlayan hücreler kaçış karakteriyle ve virgül/tırnak içeren değerler RFC-4180 alıntılamasıyla güvenli hâle getirilir.
- [x] **HTTP güvenlik başlıkları (`vercel.json`):** Sıkı `Content-Security-Policy` (CSP), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` ve `Permissions-Policy` başlıkları tanımlıdır.
- [x] **XSS ve bozuk depolama koruması:** `dangerouslySetInnerHTML` kullanılmaz; `localStorage` / `sessionStorage` okumaları sıkı tip ve aralık denetiminden geçer.

### Yapay Zekâ Kullanımı ve Etik Bildirimi

- Bu uygulamanın mimari planlamasında, TypeScript/React kodlarının yazımında, birim testlerinin hazırlanmasında ve dokümantasyonunda yapay zekâ kodlama asistanından yararlanılmıştır.
- Üretilen tüm kodlar, karar ağacı hesaplamaları, görsel tasarım kararları ve test sonuçları öğrenci (Ömer Karatay) tarafından incelenmiş, canlı ortamda test edilmiş ve doğrulanmıştır.
- **Etik sınır:** Otomatik seviye tahmini kurs danışmanına **karar desteği** sağlar; özellikle sınır puandaki öğrencilerde son sınıf kararının eğitmen/danışman görüşmesiyle verilmesi önerilir.

---

## 6. 5 Dakikalık Sunum Akışı (Telefon Demosu)

1. **Problem & Öğrenci Vitrini (1 dk):** Telefondan canlı Vercel adresini aç; Osmangazi Dil Kursu'nun 60 soruluk uzun sınav sorununu anlat, canlı `A1–C1` İngilizce telaffuz önizlemesini dinlet ve **15 Soruluk Seviye Testi** akışını göster.
2. **Sonuç Belgesi & Kilitli Konu Karnesi (1 dk):** Sonuç ekranındaki dijital CEFR belgesini, en fazla 3 cümlelik koç yorumunu, eğitsel sürpriz çalışma sandığını ve **Sınav Karnem** sekmesindeki kilitli yeşil/kırmızı konu eksiği açıklamalarını göster.
3. **Danışman & YZ Paneli (1.5 dk):** Sağ üstten **`Danışman & YZ Paneli`** görünümüne geç; müşteri dosyasındaki **Örnek 301 (A2)** ve **Örnek 302 (B2)** kayıtlarını tek tıkla test et, ardından **Uyarlanabilir Mod (3–5 Soru)** ile yalnızca 4 soruda seviye tahmini yap.
4. **Uyuşma, Ayırt Edicilik & Karar Ağacı (1 dk):** **Uyuşma** sekmesinde 5×5 Karmaşıklık Matrisini (`%80.3` birebir / `%100` ±1), **Ayırt Edicilik** sekmesinde `S8`/`S12` gibi elenebilir zayıf soruları ve **Karar Ağacı** sekmesinde aktif yolu göster.
5. **Yakalanan Hatalar & Güvenlik (30 sn):** `7/15 → C1` kalibrasyon düzeltmesini, `17/17` Vitest testini, CSV güvenliğini ve 10. hafta `git revert` pratiğini özetle.

---

## 7. Dal (Branch) ve Geri Alma (Revert) Pratiği (10. Hafta)

- **Özellik Dalı:** `feature/sinif-dagilim-ozeti` (commit `d35c844`) — kurs danışmanları için 100 kayıtlık tahmini sınıf ve şube planlama kartı (`ClassDistributionCard.tsx`) eklendi.
- **Vercel Önizleme (Preview) Adresi:** https://osmangazi-dil-kursu-git-feature-sinif-dagil-914d41-omer-dev1963.vercel.app
- **Main'e Birleştirme (Merge):** `c894d0a` (`git merge --no-ff feature/sinif-dagilim-ozeti`)
- **Bilerek Bozuk Commit ve `git revert`:**
  - Bozuk commit: `15f379a` (`computeGini` formülü bilerek `1 + sumSquares` yapılarak `Vitest`'te 6 testin başarısız olduğu doğrulandı).
  - Geri alma commit'i: `6600bca` (`git revert --no-edit` ile temizce geri alındı ve tüm testler yeniden geçti).

![Git Dal ve Geri Alma Geçmişi](./docs/git-revert-history.png)
