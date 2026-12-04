# Ayna Diş Kliniği

Bir diş kliniği için hazırlanmış web sitesi ve yönetim paneli. Hasta online randevu alır. Personel ve hekim ise kliniği aynı sistemden yönetir.

**Canlı demo:** https://maeran0.github.io/ayna-dis-klinigi/

> Klinik adı, kişiler ve tüm veriler örnek amaçlıdır.

## Sayfalar

| Sayfa | Ne yapar |
| --- | --- |
| `index.html` | Ana sayfa: tedaviler, hekimler, en yakın boş saat, çalışma saatleri, SSS |
| `randevu.html` | Randevu al: tedavi → hekim → gün ve saat → bilgiler. Hesap gerekmez |
| `sorun-bul.html` | Adım adım soru sihirbazı: olası durum ve aciliyeti gösterir, bilgilerle randevuya geçer |
| `giris.html` | Hasta (telefon kodu, e-posta), personel ve hekim girişi, hesap oluşturma |
| `hasta.html` | Hasta paneli: yaklaşan randevular ve iptal, tedavi planı, röntgenler, ödemeler |
| `personel.html` | Personel paneli: günlük takvim, randevu ekle/iptal/tamamla, hastalar, işlem ve ödeme |
| `doktor.html` | Hekim (sahip) paneli: genel bakış, takvim, hastalar, finans (gelir, gider, kâr), personel |

## Demo hesaplar

| Rol | Giriş |
| --- | --- |
| Hasta (telefon) | 0532 111 22 33, doğrulama kodu ekranda gösterilir |
| Hasta (e-posta) | elif.yildiz@gmail.com / hasta123 |
| Personel | ayse.demir@aynadis.com.tr / personel123 |
| Hekim | selin.aydin@aynadis.com.tr / ayna2026 |

Giriş sayfasının altındaki demo hesaplara tıklayınca form kendiliğinden dolar. Veriler tarayıcıda (`localStorage`) tutulur. Hekim panelindeki **Demo verisini sıfırla** düğmesi örnek verileri yeniden oluşturur.

## Teknik

- Saf HTML, CSS ve JavaScript. Derleme adımı ve bağımlılık yok.
- Yerelde çalıştırmak için `index.html` dosyasını açmak yeterli. İsterseniz basit bir sunucu da kullanabilirsiniz: `npx serve .`

## Özelleştirme

- Klinik adı, adres, telefon, saatler, hekimler, tedaviler, fiyatlar ve sihirbaz soruları: `assets/config.js`
- Renkler ve yazı tipleri: `assets/theme.css`
- Ortak motor: `assets/core.js`, `assets/public.js`, `assets/panel.js`, `assets/app.css`
