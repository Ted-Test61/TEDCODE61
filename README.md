# TEDKOD 8.2.1 — TED Trabzon Kod Takımı

7 Aralık 2026 tarihinde hazırlanan öğrenci sitesi. Yayın adresi: [konferanstakip.com](https://konferanstakip.com/).

Bu paket `Ted-Test61/TEDCODE61` deposundaki siteyi yeniler. HTML, CSS ve JavaScript doğrudan GitHub Pages ile yayımlanır; derleme, npm kurulumu veya yeni bir sunucu gerektirmez. Klasör yapısı korunarak deponun mevcut yayın köküne yüklenmelidir.

## Mevcut Supabase ile uyum

- `config.js` canlı depodan alınan dosyayla bayt düzeyinde aynıdır. Mevcut Supabase projesi ve yayımlanabilir bağlantı anahtarı kullanılır.
- `assets/shared.js`, `assets/admin.js` ve `assets/admin-games.js` oturum ve çıkış güvenliği için güncellenmiştir. Tablolar, mevcut öğretmen hesapları, soru/yanıt alanları ve RPC sözleşmeleri korunur. Güncellemeden sonra öğretmenler bir kez yeniden giriş yapar.
- Başvuru ve oyun kayıtlarında sınıf seçenekleri **5, 6, 7, 8, 9 ve 10** olarak genişletilmiştir. **7 Aralık 2026'da canlı Supabase projesine 5–10 sınıf geçişi uygulanmıştır.** `applications` ve `arena_winners` tablolarının sınıf kuralları ile `submit_application` ve `submit_arena_win` RPC doğrulamaları, geçiş sonrasında ayrı ayrı kontrol edilmiştir; dört kontrol de 5–10 desteğini doğrulamıştır. SQL bu web deposuna/yayın çıktısına eklenmez.
- TEDKOD öğrenci seçmelerinin son başvuru değeri **11 Aralık 2026 Cuma, Türkiye saatiyle 23.59.59** olarak korunmuştur. Ekran `config.js` değerini okur; mevcut sunucu fonksiyonu ayrıca tarih denetimi yapar.
- Öğretmen sayfalarının eski ortak görünüm bağımlılığı `assets/admin-base.css` adıyla korunur.

Canlı geçiş yalnızca tanınan sınıf kurallarını genişletti. Her iki tabloda RLS, her iki kayıt işlevinde `SECURITY DEFINER` açık kaldı. İşlev metadata özetleri ve sınıf kontrolü dışındaki kaynak özetleri geçiş öncesiyle aynıydı. [Kaydedilmiş salt okunur doğrulama sorgusu](https://supabase.com/dashboard/project/psyafsknplxfeeedwmqp/sql/9bf14361-d57e-4322-a373-e657cc6af718), ilgili Supabase projesine erişimi olan hesapla açılabilir; ayrıntılar `TEST_SONUCLARI.md` içindedir.

Bu canlı kontrol sistem katalogları üzerinden yapıldı. Öğrenci satırları okunmadı, gerçek veya sentetik öğrenci kaydı gönderilmedi. Canlı veritabanının sınıf kuralları doğrulandı; 9/10. sınıf için gerçek kayıt oluşturup başarı yanıtı alma akışı canlı sistemde uçtan uca denenmedi.

## 8.2.1 bakım güncellemesi

Kod güncellemesi PR #2 ile `c38ce8679340d923ed62341a00c7e0e7e4865048` commit'inde birleştirildi ve [GitHub Actions yayını](https://github.com/Ted-Test61/TEDCODE61/actions/runs/47776771660) başarıyla tamamlandı. Canlı ana sayfada 8.2.1 kaynak sürümü, `/basvuru/` sayfasında 5–10. sınıf seçenekleri görüldü. Yukarıdaki veritabanı geçişi, bu ön yüz yayınından sonra ayrıca tamamlandı.

Ana sayfa kaydırma döngüsü artık her karede öğe konumu okumaz; ölçümler boyut veya yerleşim değiştiğinde yenilenir. Hero ve anlatım bölümü ekran dışındayken kaydırma animasyonu durur. Büyük görsel filtresi ve sabit menünün arka plan bulanıklığı kaldırılarak çizim yükü azaltılmıştır. Tasarım, üç anlatım sahnesi ve hareketi azalt seçeneği korunur.

Başvuru isteği 25 saniye, oyun kaydı ve pano isteği 15 saniye içinde yanıt vermezse arayüz yeniden kullanılabilir hâle gelir. Yanıtlar/çözüm korunur; otomatik tekrar gönderim yapılmaz. Süre aşımı sunucuda tamamlanmış bir kaydı geri almaz; bu nedenle ekran kayıt durumunun doğrulanamadığını açıklar ve yeniden göndermeden önce öğretmene kontrol ettirmeyi önerir. Sayfadan ayrılıp dönme ve gizli sekmede robot çalışması için takılı kalan durumlar da düzeltilmiştir.

## Arayüz

Ana sayfada üç boyutlu robot görseli, kaydırmayla değişen anlatım sahneleri, öğrenciye yönelik kısa yönlendirmeler, proje rehberi ve fikir örnekleri bulunur. Robot görseli `assets/tedkod-robot-3d.png` dosyasıdır; sayfa WebGL veya haricî bir 3B motor gerektirmez.

`assets/cinematic.css` ve `assets/cinematic.js` geniş ekranlardaki sahne geçişlerini yönetir. Cihazın hareketi azalt tercihi dikkate alınır. Sayfadaki **Hareketi azalt** kontrolü de kullanılabilir; tercih `tedkod_reduce_motion` anahtarıyla bu tarayıcıda saklanır. Mobil görünüm içerikleri okunabilir sırayla gösterir. Başvuru formundaki odak ve kaydırma işlemleri anındadır.

### Zekâ oyunları

| Oyun | Özellikler |
| --- | --- |
| Örüntü Avcısı | Keşif ve Meydan okuma seviyeleri; iki ayrı dört soruluk banka; sembol, sayı ve dönüş örüntüleri. |
| Robot Rotası | Yön komutları ve tekrar sayısı, komut silme, program çalıştırma, adım adım yürütme, duraklatma ve başa sarma. Keşif seviyesinde doğrudan yön kontrolü de bulunur. |
| Mantık Matrisi | Keşif seviyesinde beş, Meydan okuma seviyesinde üç sabit ipucu; sembol paleti, silgi, aday semboller için not modu ve satır/sütun geri bildirimi. |

Oynamadan önce ad istenir. Çözülen oyun ad-soyad, sınıf, şube ve bilgilendirme onayıyla kaydedilebilir. Açık başarı panosu yalnızca öğretmen onaylı kaşif kodunu, oyunu ve tarihi gösterir.

İki seviye de mevcut sunucu doğrulamasının kabul ettiği kanıtları kullanır. Seviyeler, deneme süresi ve komut arayüzü için yeni Supabase alanı açılmaz. Mevcut sunucu kuralı aynı öğrenci/sınıf/şube/oyun için tek başarı kaydını korur; seviyeler ayrı birer sunucu oyunu değildir.

### Başvuru

Üç adımlı formda mevcut altı çoktan seçmeli sorunun sırası ve seçenek değerleriyle iki açık uçlu yanıt korunur. Gönderim tüm adımları yeniden doğrular. Başarı ekranı ancak sunucudan boş olmayan başvuru kodu gelirse açılır. Ağ hatasında yanıtlar sayfada kalır; başvuru ve oyun formu verileri kalıcı tarayıcı depolamasına yazılmaz. Öğretmen oturumları sekmenin `sessionStorage` alanında saklanır; öğrenci sayfaları kalıcı veya öğretmen oturumunu kullanmaz. Çıkışta öğrenci listesi, ayrıntılar ve bekleyen isteklerin ekran güncelleme yetkisi temizlenir. Aynı alan adındaki sayfalar için bu ayrım bağımsız bir tarayıcı güvenlik sınırı değildir; XSS korumaları yine gereklidir.

## Sayfalar ve adresler

| Bölüm | Adres |
| --- | --- |
| Ana sayfa | `/` |
| Hakkımızda | `/hakkimizda/` |
| Yarışma rehberi | `/yarismalar/` |
| Öğrenci başvurusu | `/basvuru/` |
| Gizlilik ve veri bilgilendirmesi | `/gizlilik/` |
| Zekâ oyunları | `/#zeka-arenasi` |
| Anonim başarı panosu | `/#basari-panosu` |
| Proje rehberi | `/#proje-yolu` |
| Öğretmen başvuruları | `/admin/` |
| Öğretmen oyun kazananları | `/admin/oyunlar.html` |

Öğretmen bağlantıları öğrenci menüsünde yer almaz. Yetkilendirme mevcut Supabase sisteminde devam eder; bağlantının menüden kaldırılması tek başına erişim kontrolü değildir.

Eski `.html` adresleri tarayıcı yönlendirmesiyle yeni adresleri açar. Bunlar HTTP 301 sunucu kuralları değildir. Menü bağlantıları, canonical adresler ve site haritası temiz URL'leri kullanır.

## Yarışma rehberi

`/yarismalar/` sayfasındaki ilk veri seti **7 Aralık 2026** tarihinde resmî kaynaklardan kontrol edilen beş programı içerir: TÜBİTAK 2204-B, FIRST LEGO League Future Edition, TEKNOFEST, Uluslararası MEB Robot Yarışması ve WRO Türkiye.

Arama, alan/durum filtreleri ve **Takip ettiklerim** sekmesi vardır. Takip tercihi yalnızca yarışma ID'lerini `tedkod:followed-competitions:v1` anahtarında saklar; öğrenci adı veya sınıfı içermez. Bu tercih aynı tarayıcıya aittir, cihazlar arasında eşitlenmez ve yarışmaya başvuru oluşturmaz. Depolama engellenirse liste açık sayfanın belleğinde çalışmaya devam eder.

Kesin son başvuru tarihi ile etkinlik tarihi ayrı alanlardır. Geçmiş son başvurular otomatik olarak kapalı gösterilir. **Takvime ekle** yalnızca doğrulanmış, saat ve zaman dilimi bulunan gelecek son başvurular için `.ics` dosyası indirir. FLL'nin turnuva tarihleri başvuru son tarihi olarak kullanılmaz; bilinmeyen tarihler için takvim dosyası üretilmez. `.ics` dosyasını indirmek resmî başvuru yapmaz.

### Yarışma bilgilerini güncelleme

Bu bölüm **otomatik tarama veya canlı veri akışı değildir**. Yeni duyuruları kontrol ederek veriyi elle güncelleyin:

1. `assets/data/competitions.json` dosyasında ilgili kaydı düzenleyin. `id` değerini aynı program için sabit tutun; takip listesi bu değeri kullanır.
2. Başlık, açıklama, katılım/yaş koşulları ve HTTPS resmî kaynak adresini birlikte kontrol edin.
3. Doğrulanmış son başvuruyu saat dilimiyle yazın: `2027-02-10T17:30:00+03:00`. Kesin saat veya tarih bilinmiyorsa `deadline: null` bırakın; varsayılan bir kapanış saati uydurmayın.
4. Etkinlik dönemini `eventStart` / `eventEnd` alanlarında tutun. `applicationOpen`, `status`, `dateLabel` ve `verificationNote` bilgilerini aynı duyuruya göre düzenleyin.
5. Kayıttaki ve dosya kökündeki `verifiedAt` alanını gerçekten kontrol ettiğiniz günle güncelleyin. Sayfa bu kontrol tarihini gösterir.
6. **`yarismalar/index.html` içindeki `<noscript>` listesi ve `CollectionPage` / `ItemList` JSON-LD verisini de aynı bilgilerle güncelleyin.** Başlık, kaynak URL'si, sıra ve tarih özetleri JSON dosyasıyla tutarlı olmalıdır. Şablonlar üzerinde çalışıyorsanız `fragments/competitions.html` içindeki statik listeyi de eşitleyin.
7. JSON ve HTML'yi birlikte yükleyip arama, filtre, takip ve takvim indirme işlevlerini kontrol edin. Sadece yeni bir yarışma kaydı eklemek mevcut `/yarismalar/` adresi değişmediği sürece site haritasına yeni bir sayfa eklemeyi gerektirmez.

Yarışma JSON'u `fetch` ile okunur. Geliştirme sırasında sayfayı bir HTTP sunucusundan açın; yerel dosyaya çift tıklanan `file://` görünümü veri yüklemesini engelleyebilir.

## Düzenleme noktaları

| Alan | Dosyalar |
| --- | --- |
| Genel görünüm ve gezinme | `assets/site.css`, `assets/site.js` |
| Robotlu giriş ve kaydırma sahneleri | `index.html`, `assets/cinematic.css`, `assets/cinematic.js`, `assets/tedkod-robot-3d.png` |
| Oyunlar | `index.html`, `assets/games.css`, `assets/games.js` |
| Başvuru | `basvuru/index.html`, `assets/application.css`, `assets/application.js` |
| Yarışmalar | `yarismalar/index.html`, `assets/competitions.css`, `assets/competitions.js`, `assets/data/competitions.json` |
| Bilgilendirme | `hakkimizda/index.html`, `gizlilik/index.html` |
| SEO | Sayfaların `<head>` bölümleri, JSON-LD, `robots.txt`, `sitemap.xml` |

Yayın paketi derleme gerektirmeyen hazır HTML dosyalarını içerir. Metinleri düzenlerken ilgili sayfanın `index.html` dosyasını güncellemek gerekir. Sunucuya gönderilen alan adları, soru/cevap sıraları veya oyun kanıtları değiştirilirse mevcut Supabase doğrulamasıyla uyum yeniden değerlendirilmelidir.

## Arama motorları

**TEDKOD**, **TED Trabzon Kod** ve **TED Trabzon Kod Takımı** adları başlıklarda ve ilgili içerikte doğal biçimde kullanılır. Sayfa başlığı, açıklaması, canonical adresi, paylaşım etiketleri ve yapılandırılmış veriler birlikte hazırlanmıştır. Site haritası beş genel sayfayı içerir; öğretmen sayfaları site haritasına alınmaz ve `noindex` taşır.

Mevcut Google Search Console doğrulaması ve alan adının DNS doğrulama kaydı korunmalıdır. Aynı [sitemap.xml](https://konferanstakip.com/sitemap.xml) adresi kullanılır. Yayın sonrası yeni `/yarismalar/` adresi URL Denetimi ile kontrol edilebilir. Bu düzenlemeler dizine eklenme veya belirli bir arama sırası garantisi vermez.

## Bağımlılıklar ve doğrulama

Supabase JavaScript SDK 2.120.0, kaynağı ve SHA-384 özeti kaydedilmiş yerel dosyadan yüklenir; CDN’den değişken bir sürüm çalıştırılmaz. SDK lisansı ve sürüm bilgisi `assets/vendor/` klasöründedir. Başvuru, oyun kaydı ve ortak başarı panosu internet bağlantısı gerektirir. Supabase erişilemezse oyunlar oynanabilir; kayıt başarısızlığı açıkça bildirilir.

Manrope yazı tipi yerel dosyadan sunulur; lisansı `assets/fonts/OFL.txt` içindedir. [Yazı tipi kaynağı](https://github.com/google/fonts/tree/main/ofl/manrope), [Supabase istemci belgeleri](https://supabase.com/docs/reference/javascript/initializing), [GitHub Pages belgeleri](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site).

Doğrulamanın kapsamı ve sınırları `TEST_SONUCLARI.md` içindedir. Kullanıcı için kısa yayın adımları `YAYINA_ALMA_REHBERI.md` dosyasındadır.

## 8.2 güvenlik ve yayın kontrolleri

- Bütün bağımsız HTML sayfalarında kısıtlayıcı CSP ve `no-referrer` vardır. JavaScript yalnızca kendi alan adından ve izin verilen tam eşleşmeli inline hashlerden çalışır. SDK ayrıca SRI ile doğrulanır. Mevcut animasyonlar için inline CSS izni korunur. Meta CSP, `frame-ancestors` veya HttpOnly çerez sağlayamaz.
- Her push'ta `scripts/prepare_pages.py` yerel bağlantıları, zorunlu kaynakları ve bilinen gizli anahtar kalıplarını denetler. Eksik robot/CSS/sayfa klasörü varsa yeni yayın durur. Bu denetim tüm olası sırları veya güvenlik açıklarını bulma garantisi değildir.
- Pages'e yalnızca açıkça listelenmiş site dosyaları `_site/` üzerinden gönderilir. Arşiv, SQL, rapor ve geliştirme dosyaları web çıktısına alınmaz. Depo public olduğu için depoya konan dosyalar GitHub üzerinden yine görülebilir. Öğrenci verisi veya özel anahtarı hiçbir zaman commit etmeyin.
- Workflow eylemleri tam commit SHA'sına sabitlenmiştir. Derleme işi depo içeriğini okur; Pages yazma ve OIDC yetkileri yalnızca yayın işine aittir.
- `config.js` içindeki mevcut `sb_publishable_` anahtarı tarayıcıda kullanılmak içindir. Gizli sunucu anahtarı burada kullanılmaz; güvenlik Supabase izinleri ve RLS ile sağlanır.
- HTML'de inline script/JSON-LD düzenlerseniz kökte `python3 scripts/update_security_headers.py` çalıştırıp değişen HTML dosyalarını birlikte commit edin. Doğrulama/staging: `python3 scripts/prepare_pages.py`.

Sunucu ayarları ayrıca incelenmelidir: öğretmen hesabını yalnızca yönetici oluşturuyorsa yeni kullanıcı kaydını kapatın; otomatik başvuru/oyun göndermeye karşı sunucuda CAPTCHA/hız sınırı uygulayın; öğretmen olmayan girişli kullanıcı için RLS'yi test edin. Bu ön yüz sürümü bu sunucu işlemlerini yapmaz. Ayrıntılar `SECURITY.md` içindedir.
