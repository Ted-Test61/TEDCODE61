# TEDKOD | Arama motoru görünürlüğü güncellemesi

## Amaç
Google'da `TED Trabzon Kod Takımı`, `TEDKOD`, `TED Trabzon Koleji teknoloji takımı` gibi aramalarda keşfedilebilirliği iyileştirmek.

## Dosyaları yükleme
GitHub deponuz `Ted-Test61/TEDCODE61` ana dizininde aynı isimli 4 HTML dosyasını değiştirin ve `robots.txt` ile `sitemap.xml` dosyalarını ekleyin. `assets`, `config.js`, `admin` ve Supabase dosyalarına dokunmayın. **ZIP'in kendisini yüklemeyin.** Commit değişikliğinden sonra GitHub Actions yayınını kontrol edin.

## Search Console
1. https://search.google.com/search-console adresine gidin.
2. Alan adı özelliği olarak `konferanstakip.com` ekleyin.
3. Google'ın gösterdiği benzersiz `google-site-verification=...` TXT kaydını Hostinger DNS panelinde `@` için oluşturun. MX/SPF/DKIM kayıtlarını silmeyin.
4. Doğrulama ardından `Dizin oluşturma > Site Haritaları` bölümünden `sitemap.xml` gönderin.
5. `URL Denetimi` alanından `https://konferanstakip.com/` ve `https://konferanstakip.com/hakkimizda.html` adreslerini kontrol edin; uygun olduğunda dizine ekleme isteyin.

## Notlar
- Arama motorunun bir siteyi hemen göstermesi veya üst sıralara yerleştirmesi garanti değildir.
- Hakkımızda ve ana sayfada doğal takım adı kullanıldı, ana sayfa başlığı ve açıklaması güncellendi.
- Sadece SEO dosyaları değiştirildi; başvuru, oyun ve öğretmen veri akışları korunuyor.
- Eski GitHub Pages adresi yerine canonical URL olarak https://konferanstakip.com/ kullanılır.
- Google doğrulama TXT kodu kullanıcıya özeldir ve bu pakette hazır bir kod bulunmaz.
