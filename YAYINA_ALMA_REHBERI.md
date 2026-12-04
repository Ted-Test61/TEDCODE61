# TEDKOD | konferanstakip.com | 11 Aralık 2026

Bu paket mevcut TEDCODE61 projesinin **tam web yayın dosyalarıdır**. Supabase veritabanındaki öğrenci kayıtlarını taşımaz, silmez veya değiştirmez.

## Son başvuru

- 11 Aralık 2026 **Cuma**, saat **23.59.59**, Türkiye saati (`+03:00`).
- Web: `config.js` + `index.html` + `basvuru.html` güncel.
- **GEREKLİ:** Veritabanında `submit_application(jsonb)` fonksiyonunun tarihini de aynı güne taşı: ayrı verilen `TEDKOD_11_Aralik_Supabase_Tarih_Guncellemesi.sql` dosyasını Supabase SQL Editor'de çalıştır. `tarih_uygun = true` olmalı.
- Zekâ oyunlarının kapanış tarihi bu değişiklikten etkilenmez.

## Mevcut GitHub sayfasında anında tarih güncellemesi

Yalnızca üç dosya gerekir: `index.html`, `basvuru.html`, `config.js`.
Üçü de GitHub deposunun KÖK dizinindedir. Supabase SQL kodu ayrıca çalıştırılmalıdır.

## konferanstakip.com üzerinde yayına alma (GitHub Pages)

**Ön koşul:** Alan adının DNS ayarlarına erişebiliyor olmalısın. Bu paket bir alan adını satın almaz veya DNS'i kendiliğinden değiştirmez. `konferanstakip.com` üzerinde mevcut web sitesi varsa aşağıdaki `@` A kayıtları onu TEDKOD'a yönlendirir; önce yedek al. E-posta MX/TXT kayıtlarını değiştirme.

1. [GitHub deposu](https://github.com/Ted-Test61/TEDCODE61) -> Settings -> Pages.
2. **Custom domain** alanına `konferanstakip.com` gir ve Save. Alan adı doğrulaması (verify) önerilir. Projede GitHub Actions ile yayın yapılıyor: GitHub rehberine göre CNAME dosyası tek başına yeterli değildir; Pages ayarını da kaydetmelisin.
3. Alan adını satın aldığın kuruluşun **DNS yönetiminde** kök alan (`@`) için şu dört A kaydını ayarla:
   - `185.199.108.153`
   - `185.199.109.153`
   - `185.199.110.153`
   - `185.199.111.153`
4. İsteğe bağlı `www` için CNAME: `www` -> `ted-test61.github.io` (sonuna `/TEDCODE61` ekleme).
5. DNS kayıtlarında kök alan için eski, çelişen A/AAAA/ALIAS/ANAME kayıtları varsa sağlayıcıyla kontrol ederek düzelt. **MX ve TXT e-posta kayıtlarını silme.** DNS yayılımı biraz sürebilir.
6. GitHub Actions -> Deploy static content to Pages yeşil başarı olmalı. Settings -> Pages'te **Enforce HTTPS** etkinleştirilebilir duruma geldiğinde aç.
7. Tarayıcıda `https://konferanstakip.com/` ve `https://konferanstakip.com/basvuru.html` adreslerini doğrula.
8. Supabase Authentication -> URL Configuration: E-posta bağlantıları/şifre sıfırlama veya OAuth kullanıyorsan Site URL ve gerekli Redirect URLs'i `https://konferanstakip.com` alan adına göre düzenle. Parola ile oturum açmada çalışır durumdaki mevcut Supabase Auth/RLS'yi değiştirme.

## Yayınlanan sayfalar

- Ana sayfa: https://konferanstakip.com/
- Hakkımızda: https://konferanstakip.com/hakkimizda.html
- Proje Rehberi: https://konferanstakip.com/#proje-yolu
- Zekâ Oyunları: https://konferanstakip.com/#zeka-arenasi
- Başvuru: https://konferanstakip.com/basvuru.html
- Gizlilik: https://konferanstakip.com/gizlilik.html
- Öğretmen başvuru yönetimi: https://konferanstakip.com/admin/
- Oyun yönetimi: https://konferanstakip.com/admin/oyunlar.html

Öğretmen bağlantısı site menüsünde görünmez; asıl koruma Supabase Auth + RLS kurallarıdır. Öğrencilerin tam adları anonim başarı panosunda görünmemelidir.

## Canlı kontrol

- Ana sayfa yeni tarih: **11 Aralık 2026 Cuma 23.59**.
- Başvuru sayfasındaki sayaç ve tarih aynı günü göstermeli.
- SQL `tarih_uygun=true` sonucunu vermeli. Bu doğrulama olmadan başvuru kabulünün çalıştığı varsayılmamalı.
- 3 oyun, kazanan kaydı, anonim liste ve öğretmen paneli mevcut Supabase fonksiyonlarıyla çalışmalı.
- Sitenin alan adı sahipliği ve DNS/SSL erişimi bu pakette doğrulanmadı.

Referans: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site
