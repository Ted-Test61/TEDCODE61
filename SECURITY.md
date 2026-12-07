# TEDKOD güvenlik notları

Güvenlik bakım sürümü: **8.2** · 7 Aralık 2026.

## Public depo ve gizli bilgiler

Bu depo öğrenci sitesinin kaynak kodunu içerir. Öğrenci başvuruları, oyun kayıtları, öğretmen listeleri, CSV dışa aktarımları, veritabanı yedekleri, parolalar ve sunucu anahtarları depoya eklenmemelidir. Bir dosyayı son commit'ten silmek Git geçmişindeki kopyasını kaldırmaz. Gizli anahtar yanlışlıkla paylaşılırsa ilgili sağlayıcıda iptal/yenileme gerekir.

`config.js` yalnızca mevcut Supabase proje adresini ve tarayıcıda kullanılabilen `sb_publishable_` anahtarını içerir. Bu anahtarı gizlemek, veritabanı erişim kontrolünün yerine geçmez. `sb_secret_` ve `service_role` gibi ayrıcalıklı anahtarlar tarayıcıya veya GitHub'a konamaz.

GitHub Pages çıktısı `scripts/prepare_pages.py` içindeki açık dosya listesiyle hazırlanır. ZIP, SQL ve raporlar Pages'e gönderilmez; ancak public depoya commit edilen dosyalar GitHub üzerinden yine okunabilir. `.gitignore` daha önce izlenen dosyaları veya geçmişi gizlemez.

## Ön yüzdeki korumalar

- Öğrenci sayfaları öğretmen oturumunu geri yüklemez. Öğretmen kimlik bilgileri sekme oturum alanında tutulur; eski kalıcı oturum anahtarı admin sayfasında bir kez kaldırılır.
- Çıkış veya oturum kaybında öğrenci listesi, açık ayrıntılar ve formdaki parola temizlenir. Geciken okumalar eski kullanıcıya ait bilgileri tekrar gösteremez.
- Öğrenci ve sunucu metinleri DOM'a metin olarak yerleştirilir. CSV dışa aktarımında formül başlangıçları etkisizleştirilir.
- JavaScript için CSP'de geniş kaynak izni, `unsafe-inline` veya `unsafe-eval` yoktur. Yerel SDK sürümü ve bütünlük özeti sabittir. Animasyonlar için inline CSS izni korunmuştur.
- Meta CSP, `frame-ancestors`, sunucu HTTP güvenlik başlıkları veya HttpOnly çerez sağlamaz. Aynı origin'deki JavaScript sekme depolamasına erişebilir; ayrı saklama anahtarları ayrı güvenlik origin'i değildir.

## Supabase yönetiminde ayrıca doğrulanması gerekenler

1. Öğretmen hesaplarını yönetici oluşturuyorsa yeni kullanıcı kayıtlarını kapatın. Mevcut hesapları silmeye gerek yoktur. Öğrenci başvuru formu ve oyun kaydı, Supabase Auth'ta öğrenci hesabı açmaz.
2. Özel tablolarda hem tablo/sütun izinlerini hem RLS politikalarını doğrulayın. Öğretmen olmayan girişli kullanıcının başvuru, oyun kaydı ve öğretmen hesaplarına erişemediğini verisiz test ortamında sınayın. Ön yüzdeki öğretmen kontrolü tek başına yeterli değildir.
3. Kayıt RPC'lerinin uzunluk, tür, tarih ve izin kontrollerini sunucuda tutun. `SECURITY DEFINER` işlevlerinde güvenli `search_path`, tam nitelikli tablo adları ve açık `EXECUTE` izinlerini denetleyin.
4. Otomatik başvuru ve oyun göndermeye karşı CAPTCHA ve hız sınırını güvenilir sunucu/Edge Function katmanında doğrulayın. Bu koruma eklenirse doğrudan anonim RPC çağrılarının aynı kontrolü atlamaması gerekir. İstemci tarafı bekleme ve honeypot güçlü bir kötüye kullanım sınırı değildir.
5. Öğretmen hesapları için güçlü benzersiz parolalar ve uygun MFA/oturum politikası kullanın. MFA'yı zorunlu kılan sunucu politikası ayrıca tasarlanmalıdır; yalnızca bir arayüz seçeneği eklemek yeterli değildir.
6. GitHub hesabında iki adımlı doğrulamayı, depoda secret scanning/push protection ve uygunsa dal korumasını etkinleştirin. Pages workflow'undaki tarama, GitHub'a gizli dosya commit edilmesini önleyemez; sadece yeni yayın işini durdurur.

7 Aralık 2026 anonim okuma kontrollerinde üç özel tablo ve öğretmen cevap anahtarı erişimi reddedildi. Yeni kullanıcı kaydı açıktı. Bu sürüm canlı Supabase ayarlarını değiştirmez. Yetkili/öğretmen olmayan girişli kullanıcıların tüm izinleri ve canlı yazma işlemleri bu incelemede test edilmedi.

## Oyun kayıtlarının anlamı

Bulmaca çözümleri istemci kodundan öğrenilebilir; doğru çözüm gönderilmesi öğrencinin gerçekten oynadığını veya adı kendisine ait olduğunu kanıtlamaz. Öğretmen onayı korunmalıdır. Yüksek güven gerektiren ödül/sıralama için doğrulanmış öğrenci kimliği ve sunucunun ürettiği tek kullanımlık görev gerekir.

## Sorun bildirme

Öğrenci bilgisi, parola veya erişim tokenını public GitHub issue'larına eklemeyin. Olası veri erişimi sorunlarını TEDKOD danışman öğretmenlerine veya okul yönetimine özel kanaldan bildirin. Bir güvenlik incelemesi, sistemde hiçbir açık kalmadığının garantisi değildir.

## Resmî belgeler

- [Supabase API anahtarları](https://supabase.com/docs/guides/getting-started/api-keys)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase API güvenliği](https://supabase.com/docs/guides/api/securing-your-api)
- [Supabase oturum kapatma](https://supabase.com/docs/reference/javascript/auth-signout)
- [CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy)
