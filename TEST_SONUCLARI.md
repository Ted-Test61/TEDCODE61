# TEDKOD 8.2.1 — Doğrulama notları

Tarih: 7 Aralık 2026.

## 8.2.1 sınıf ve performans güncellemesi

Bu bölüm 8.2 sürümünün üzerine yapılan bakımın sonucudur. Aşağıdaki eski bölümler önceki sürümün kontrol kayıtlarıdır.

- Başvuru ve oyun arayüzü 5–10. sınıfları destekler. Yerel tarayıcı önizlemesinde 9 ve 10 seçilerek başvurunun ikinci adımına geçildi; canlı kayıt gönderilmedi.
- **11 başvuru liveness testi:** geçerli/geçersiz sınıflar, bekleyen istek, 25 saniye sınırı, geç dönen yanıt, BFCache/sayfadan ayrılma, hata sonrası alanların ve kontrollerin korunması. Gerçek betik, sentetik DOM ve sahte RPC kullanıldı.
- **12 oyun regresyon testi:** 9/10 payload, değişmeyen üç oyun kanıtı, çift gönderim engeli, 15 saniye sınırı, geç yanıt, sayfa yaşam döngüsü, robot zamanlayıcıları ve komut öğelerinin korunması. Aynı testlerin 7'si önceki oyun betiğinde başarısızdı.
- **7 kaydırma performans testi:** kararlı kaydırma karelerinde öğe geometrisi okunmaması, ölçümlerden önce DOM yazılmaması, ekran dışı bölümde RAF başlatılmaması, olayların bir karede birleştirilmesi, boyut/sekme/hareket tercihi değişimleri.
- Masaüstü Chromium'da üç sahnenin geçişi, oyun bölümünden geri kaydırma ve hareketi azalt tercihi kontrol edildi. Hareket azaltıldığında üç sahne görünür kaldı. Bu, kullanıcının Safari cihazında kare hızı ölçümü değildir; belirli bir cihazdaki donmanın tek sebebi kanıtlanmış sayılmaz.
- **44 izole PostgreSQL kontrolü:** ayrı teslim edilen 5–10 sınıf SQL'inin iki RPC ve iki tablo kuralını genişletmesi, mevcut kayıt/deadline/RLS/izinlerin korunması, tekrar çalıştırma ve bilinmeyen özel kuralda tüm işlemin geri alınması. Canlı Supabase'e uygulanmadı; canlı 9/10 kayıt kabulü henüz doğrulanmadı.
- 92 statik kaynak ve 173 CSP/SRI kontrolü geçti. Yayın kapısı 50 public dosya ve 247 yerel kaynağı doğruladı.

`config.js`, Supabase projesi, öğretmen hesapları ve kayıt alanları korunmuştur. SQL dosyası ve sentetik test ortamları web yayın çıktısına dahil değildir.

## Mevcut sistemle uyum

İncelenen kaynak: `Ted-Test61/TEDCODE61`, commit `818cc1f2ddb56bc2aba5f1daa21b49f3dab68f1b`.

- `config.js` mevcut GitHub kaynağıyla bayt düzeyinde aynı. Ortak istemci ve iki öğretmen modülü, veri/RPC sözleşmeleri korunarak oturum/çıkış güvenliği için güncellendi.
- Yeni Supabase projesi, tablo, RPC veya SQL geçişi eklenmedi. Başvuru tarihi 11 Aralık 2026, 23.59.59 +03.00 olarak korundu.
- Oyunlar hâlâ `pattern`, `maze`, `matrix` kimliklerini ve mevcut sunucu doğrulamalarını kullanır. Seviye ve süre yalnızca o denemenin arayüz bilgisidir; yeni veritabanı alanları değildir.

## Statik denetim

**92 kontrol başarılı, 0 başarısız (8.2 son kaynak).** Önceki sürümün üç byte-eşitlik kontrolü, artık bilinçli olarak değiştirilen auth modülleri için kaldırıldı; bunların yerine aşağıdaki çalışma zamanı regresyon testleri eklendi. Yerel SDK da sözdizimi taramasına alındı. Kontrollerin kapsamı:

- 10 JavaScript dosyasının sözdizimi.
- 20 bağımsız HTML dosyası ve 5 geliştirme şablonu.
- 236 yerel adres, kaynak ve sayfa içi hedef; eksik hedef yok.
- 7 JSON-LD bloğu ve 5 uzantısız site haritası adresi.
- Başvuru alanlarının ve altı sorunun mevcut kayıt sözleşmesiyle uyumu.
- İki örüntü bankasının doğru cevap dizisi `[2,0,1,3]`.
- Matrisin hem beş hem üç ipucuyla tek çözümünün `ABCCABBCA` olduğunun bağımsız doğrulanması.
- Robot duvarları, geçerli yol, sınır ve adım kısıtları.
- Öğrenci modüllerinin kişisel veriyi kalıcı tarayıcı depolamasına yazmaması; açık panoda yalnızca kaşif kodu, oyun ve tarihin işlenmesi.

Zamanlayıcı iptali ve oturum belirteci kontrolleri statik kaynak incelemesidir. Bunlar tek başına tarayıcı davranışı testi sayılmaz.

## Gelişmiş oyunların tarayıcı kontrolü

Kayıt akışları, canlı Supabase’e yazmayan ayrı test kopyasında denendi.

- **Robot Rotası / Meydan okuma:** komut tekrarları, engel sonucu, adım adım ilerleme, çalıştırma, duraklatma ve devam etme. `R×2, D×5, R×3` programı 10 gerçek adımda hedefe ulaştı; kaydedilen yol `RRDDDDDRRR`.
- Çalışan robot programından Örüntü Avcısı’na geçildi. Yeni oyuna eski programdan adım taşınmadı; sonraki oyun tamamlanabildi.
- **Örüntü / Meydan okuma:** yanlış cevap geri bildirimi, kare sayılar, iç içe diziler, görsel dönüş ve toplam örüntüsü. Dört tur tamamlandı; kayıtta gerçek cevaplar `[2,0,1,3]` gönderildi.
- **Matris / Meydan okuma:** aday notu çözüm sayılmadı; boş alanlar ve tekrar eden semboller uyarı verdi. Altı boşluk tamamlandı, `ABCCABBCA` kaydı doğrulandı.
- Üç oyunun başarı formunda ad-soyad, sınıf, şube ve onay ile test kaydı başarılı. Başarı mesajı `saved: true` yanıtıyla gösterildi.
- Önceki sürüm kontrolünde adsız oyuna giriş engeli ve Keşif seviyelerinin temel akışı da doğrulanmıştı.

## Yarışmalar

**21 bağımsız tarih/takvim kontrolü başarılı.** Türkiye saati–UTC dönüşümü, kapanış sınırı, başvuru–etkinlik ayrımı, bilinmeyen tarih davranışı, takvim metni kaçışları ve UTF-8 satır katlama kontrol edildi.

Tarayıcıda ayrıca:

- Beş kayıt ve resmî kaynaklar yüklendi.
- `tubitak` araması Türkçe başlıkla eşleşti.
- Bir yarışma takip listesine eklendi, sayfa yenilendikten sonra takip korundu.
- Robotik filtresi üç kayıt, Robotik + Duyuru beklenen filtresi iki kayıt gösterdi.
- Eşleşmeyen arama açıklayıcı boş durum verdi; filtreleri temizleme çalıştı.
- TÜBİTAK için takvim dosyası indirildi. İçindeki `DTSTART:20270210T143000Z`, 10 Şubat 2027 17.30 Türkiye saatine karşılık gelir.

Yarışma kayıtları 7 Aralık 2026 tarihinde resmî kaynaklarla kontrol edilmiş bir listedir. Sayfa yeni duyuruları otomatik olarak toplamaz. Takip listesi yalnızca kullanılan tarayıcıda tutulur.

## Görünüm, hareket ve mobil

- Masaüstü ana sahne, özgün 3B robot görseli, menü ve üç farklı kaydırma sahnesi incelendi.
- Kaydırmada aktif görsel sahne değişiyor; içerik ve normal sayfa kaydırması korunuyor.
- “Hareketi azalt” seçimi dekoratif oyun animasyonunu da durdurdu ve Yarışmalar sayfasına geçişte korundu.
- JavaScript kapalı menü ve yarışma listesi yedekleri kaynak kodda doğrulandı. Bu durum için ayrı tarayıcı oturumu testi yapılmadı.
- 390×844 dar çerçevede ana sayfa, mobil menü, robot konsolu, yarışma filtreleri ve başvuru sayfası kontrol edildi. Belgelerde kullanılabilir alan 375px, içerik genişliği 375px; yatay taşma yok.
- Mobil robot komutu eklendi ve adım adım çalıştı. Izgara satırları eşit karelere düzeltildi; yaklaşık 37.33×37.33px hücreler yeniden doğrulandı.
- Mobil ana görselin yüklendiği doğrulandı. Bazı cihazlarda görünmeyebilen yön karakterleri SVG simgeleriyle değiştirildi.

## Başvuru ve eski adresler

Bu çalışmanın ilk aşamasında boş alan engeli, Enter ile ilerleme, altı soru, iki açık uçlu yanıt, başarı referansı, eksik sunucu yanıtında hata ve geçmiş tarihte kapanma test edildi. Başvuru modülü sonraki oyun/tasarım güncellemesinde değiştirilmedi. Son sürümde mobil başvuru görünümü yeniden kontrol edildi.

Eski `hakkimizda.html` adresinin `/hakkimizda/` adresine tarayıcıda yönlendiği görüldü. Diğer yönlendirmeler, yerel hedefler ve canonical adresler statik denetime dahil edildi.

## Sınırlar

Gerçek öğrenci bilgisi veya test başvurusu canlı veritabanına yazılmadı. Mevcut Supabase genel başarı panosu salt okunur olarak erişilebildi; o kontrol sırasında onaylı kayıt bulunmuyordu. Canlı RLS politikalarının tamamı, gerçek öğretmen oturumu ve gerçek kayıt yazma sonucu bu çalışmada yeniden denenmedi.

Mobil denetim masaüstü Chromium içinde dar görünüm alanıyla yapıldı; gerçek telefon veya Safari testi değildir. Google’da indekslenme ve arama sıralaması test edilmedi veya garanti edilmedi.

Bu rapordaki temel kontroller canlı yayından önce hazırlanmış paket üzerinde yapıldı. Gerçek yayın durumu GitHub Actions içindeki son başarılı deploy işiyle değerlendirilmelidir. Test kopyası, test verileri ve SQL arşivleri yayın ZIP’ine dahil edilmez.

## 8.2 güvenlik bakım doğrulaması

- 173 HTML/CSP/SRI kontrolü başarılı: 20 sayfada erken CSP, kısıtlı script/kaynak izinleri, sabit yerel SDK bütünlüğü, yönlendirme/JSON-LD inline hashleri ve referrer politikası.
- 11 hedefli çevrimdışı oturum testi başarılı: kalıcı token taşınması, ayrı public istemci, sekme depolaması, çevrimdışı çıkış, depolama engeli, geciken yenileme ve veri cevapları, öğrenci detayının temizlenmesi, kullanıcı değişimi yarışı. Sahte kayıt ve sahte istemci kullanıldı; canlı kullanıcı oluşturulmadı.
- Tarayıcı önizlemesinde gerçek yerel SDK ile genel başarı panosu salt okunur yüklendi; robot PNG ve bir Robot Rotası komut/adım işlemi çalıştı. Başvuru formu, yarışma JSON'u ve iki öğretmen giriş ekranı açıldı. Uygulamadan CSP/JavaScript hatası görülmedi.
- Canlı Supabase'de anonim özel tablo okumaları ve öğretmen cevap anahtarı çağrısı izin hatasıyla engellendi. Public pano 200 döndü. Yeni kullanıcı kaydı açık görüldü. Tablo sorguları `limit=0` kullandı; öğrenci kaydı alınmadı.
- GitHub'ın erişilebilir geçmişinde 21 commit, 114 benzersiz blob ve 3 ZIP tarandı; bilinen yüksek güvenli gizli anahtar kalıpları bulunmadı. Erişilemeyen eski commit, fork ve dış kopyalar kapsam dışıdır.

Bu kontroller tam sızma testi, gerçek öğretmen oturumu testi veya bütün RLS politikalarının canlı kanıtı değildir. Sunucu tarafı CAPTCHA/hız sınırı, yeni kullanıcı kaydını kapatma ve öğretmen olmayan girişli kullanıcı yetkileri için `SECURITY.md` içindeki kalan işlemler geçerlidir.
