# TEDKOD 8.2 — Yayına alma rehberi

Yeni paket; robotlu giriş, kaydırma sahneleri, gelişmiş zekâ oyunları ve **Yarışmalar** sayfasını içerir. Mevcut Supabase bağlantısı korunmuştur. **Ön yüz güncellemesi için SQL çalıştırman gerekmiyor.** Güvenlik incelemesindeki Supabase ayarları ayrıca tamamlanmalıdır; `SECURITY.md` açıklamalarına bak.

## 1. Mevcut siteyi yedekle

[GitHub deposunu aç](https://github.com/Ted-Test61/TEDCODE61). **Code → Download ZIP** ile mevcut dosyaları indir. Bu, site dosyalarının yedeğidir; Supabase kayıtlarını değiştirmez veya yedeklemez.

## 2. Yeni ZIP'i bilgisayarında aç

Mac'te yeni ZIP'e çift tıkla. İçinde `index.html`, `config.js`, `assets`, `admin`, `basvuru`, `hakkimizda`, `gizlilik` ve **`yarismalar`** gibi dosya ve klasörleri görmelisin.

**GitHub'a ZIP'in kendisini yükleme. İçinden çıkan dosya ve klasörleri yükle.** ZIP'i depoya eklemek içeriğini açıp siteyi yayımlamaz.

## 3. Dosyaları birlikte yükle

1. GitHub'da `Ted-Test61/TEDCODE61` deposunun **main** dalını aç.
2. Mevcut `index.html` dosyasının bulunduğu ana dizinde **Add file → Upload files** seç.
3. Açtığın paketin **içindeki dosya ve klasörleri**, klasör yapısını koruyarak sürükle. Paketi çevreleyen üst klasörü sürükleme.
4. Yükleme listesinde özellikle şu dosyaların bulunduğunu kontrol et:

   - `yarismalar/index.html`
   - `assets/data/competitions.json`
   - `assets/tedkod-robot-3d.png`
   - `assets/competitions.js` ve `assets/competitions.css`
   - `assets/cinematic.js` ve `assets/cinematic.css`
   - `hakkimizda/index.html`, `basvuru/index.html`, `gizlilik/index.html`

5. Açıklamaya **TEDKOD 8.2 site güncellemesi** yazıp **Commit changes** seç.

Aynı isimli dosyalar güncellenir. `CNAME` ve alan adı ayarları korunur. **Bu pakette `.github/workflows/static.yml` güvenlik kontrolüyle güncellendiği için `scripts/` klasörüyle birlikte yüklenmelidir.** Mac'te gizli dosyaları göstermek için Finder'da Command + Shift + nokta kullanabilirsin. Yeni workflow başarısızsa Actions hata mesajını düzeltmeden yayınlamaz; özellikle eksik klasörleri kontrol et.

## 4. Yayını kontrol et

Depoda **Actions** sekmesini aç. Son Pages iş akışı başarılı olduğunda [ana sayfayı aç](https://konferanstakip.com/). Eski görünüm kalırsa özel tarayıcı penceresinden yeniden kontrol et.

| Kontrol | Adres |
| --- | --- |
| Robotlu ana sayfa ve kaydırma sahneleri | [konferanstakip.com](https://konferanstakip.com/) |
| Yarışma rehberi | [/yarismalar/](https://konferanstakip.com/yarismalar/) |
| Hakkımızda | [/hakkimizda/](https://konferanstakip.com/hakkimizda/) |
| Öğrenci başvurusu | [/basvuru/](https://konferanstakip.com/basvuru/) |
| Zekâ oyunları | [Zekâ arenası](https://konferanstakip.com/#zeka-arenasi) |
| Öğretmen başvuruları | [/admin/](https://konferanstakip.com/admin/) |
| Öğretmen oyun kazananları | [/admin/oyunlar.html](https://konferanstakip.com/admin/oyunlar.html) |

Oyunlarda Keşif/Meydan okuma seçimini, robot komutlarını ve matriste not modunu kontrol et. İstersen ana sayfadaki **Hareketi azalt** düğmesini kullan. Öğretmen girişi öğrenci menüsünde yer almaz; yukarıdaki doğrudan adresle açılır.

## 5. Yarışmalar bölümünü dene

İlk listede beş program bulunur. Arama yap, filtre seç ve bir yarışmada **Takip et** düğmesine bas. **Takip ettiklerim** sekmesinde görünmelidir. Takip listesi yalnızca aynı tarayıcıda saklanır; yarışmaya resmî başvuru yapmaz.

**Takvime ekle**, kesin başvuru tarihi olan kartlarda takvim dosyası indirir. Turnuva günü ile son başvuru tarihi ayrı gösterilir. Takvim bilgileri **7 Aralık 2026** tarihinde kontrol edilmiştir; bu liste kendiliğinden yeni duyuruları çekmez.

Yeni bir duyuru geldiğinde `assets/data/competitions.json` dosyasını ve `yarismalar/index.html` içindeki statik liste/yapılandırılmış verileri birlikte güncelle. Ayrıntılı düzenleme adımları `README.md` dosyasındadır.

## 6. Google tarafını kontrol et

Mevcut Search Console doğrulamanı ve Google TXT kaydını koru. Site haritası aynı adrestedir: [sitemap.xml](https://konferanstakip.com/sitemap.xml).

Harita artık ana sayfa, hakkımızda, yarışmalar, başvuru ve gizlilik olmak üzere beş temiz adresi içerir. Search Console'da mevcut site haritasının durumunu kontrol et; yeni [yarışmalar adresini](https://konferanstakip.com/yarismalar/) URL Denetimi'nden inceleyebilirsin. Sayfa başlıklarında ve içerikte **TED Trabzon Kod** doğal biçimde kullanılır. Google sonuçlarının güncellenmesi zaman alabilir; belirli bir sıralama garanti edilmez.

## Kısa sorun giderme

- **Bir sayfa 404 veriyor:** İlgili klasörün içinde gerçekten `index.html` olduğuna bak. Özellikle `yarismalar/index.html` dosyasını kontrol et. Yalnızca ZIP yüklemek yeterli değildir.
- **Yarışma listesi yüklenmiyor:** `assets/data/competitions.json` dosyasının da yüklendiğini kontrol et.
- **Robot veya görünüm eksik:** `assets` klasörünü tüm alt klasörleriyle yükle; özellikle `tedkod-robot-3d.png` dosyasını kontrol et.
- **Oyun oynanıyor ama kayıt alınamıyor:** Ekrandaki hata mesajını ve internet bağlantısını kontrol et. Kayıt için aynı Supabase projesindeki mevcut fonksiyonlar kullanılır.
- **Başvuru kapalı görünüyor:** Seçme tarihi **11 Aralık 2026 Cuma, Türkiye saatiyle 23.59.59** olarak korunmuştur. Tarih ve sunucu yanıtı birlikte değerlendirilir; yalnızca ekrandaki tarihi değiştirmek sunucu sınırını değiştirmez.

Mevcut Supabase projesini veya tablolarını yeniden kurma. Yeni dosyalar GitHub'a yüklenip Pages yayını tamamlandığında canlı site yeni sürüme geçer. Testlerin kapsamını `TEST_SONUCLARI.md` dosyasında görebilirsin.

## Güvenlik sürümünün farkı

Öğretmenler ilk açılışta yeniden giriş yapar. Güncel SDK `assets/vendor/` altında olmalıdır. Giriş/çıkış ekranları, oturum kaybında öğrenci bilgilerini temizler. Bu sürüm yalnızca tarayıcıdaki bilgileri ve site yayınını güçlendirir; Supabase'de mevcut öğretmen hesaplarını, tabloları veya kayıtları değiştirmez. Yeni kullanıcı kaydı, sunucu hız sınırı ve öğretmen olmayan kullanıcı izinleri ayrı yönetim kontrolleridir.

Yayın iş akışı yalnızca izin verilen sayfa ve kaynakları yükler; ZIP, SQL ve raporlar Pages çıktısına girmez. Bunları public GitHub deposuna eklemek yine görünür yapacağından öğrenci kayıtları ve özel bilgiler depoya konmamalıdır.
