# Hediye Kutusu

Solmayan bir hediye gönder. Üç boyutlu bir buket, pasta ya da kar küresi hazırlarsın, notunu yazarsın, çıkan bağlantıyı sevdiğine yollarsın. Karşı taraf bağlantıyı açınca bir hediye kutusu görür; kutuya dokununca hediye ortaya çıkar ve notun açılır.

- **Buket:** çiçeğe dokununca anlamı görünür. İstenirse her gün bir çiçek açar.
- **Pasta:** alan kişi mumlara dokunarak ya da düğmeyle üfler; son mum sönünce not açılır.
- **Kar küresi:** düğmeyle, hızlı çevirerek ya da telefonu sallayarak kar yağdırılır.
- Vazo, krema, taban ve kurdele rengi seçilir; her tema için hazır mesajlar vardır.
- Kutu seçilen güne kadar kilitli kalabilir. Alan kişi hediyeyi resim olarak kaydeder ve tek dokunuşla teşekkür hediyesi hazırlar.
- Telefonu eğince hediye döner, sallayınca konfeti yağar.
- Türkçe ve İngilizce. Hediye, gönderenin dilinde açılır.

Hesap, veritabanı ve sunucu kodu yok. Hediye ve not bağlantının `#` sonrasındaki kısmında taşınır; tarayıcılar bu kısmı sunucuya göndermez.

## Çalıştırma

```bash
npm install
npm run dev
```

```bash
npm test
```

```bash
npm run build
```

## Yayınlama

Vercel'de depoyu içe aktarmak yeterli: Vite'ı kendisi tanır, ayar gerekmez. Çıktı `dist` klasöründeki durağan dosyalardır.

WhatsApp gibi uygulamaların bağlantı önizlemesi `public/og.jpg` görselini kullanır. Görselin tam adresi derleme sırasında Vercel'in verdiği `VERCEL_PROJECT_PRODUCTION_URL` değişkeninden gelir (`vite.config.js`); başka bir yerde yayınlarsan bu değişkeni kendin ver.

Açılış günü ve "her gün bir çiçek" yalnızca alıcının cihazındaki tarihe bakar. Sürpriz içindir, güvenlik için değil: cihaz saatini değiştiren kutuyu erken açar.

Telefon hareketi (eğme, sallama) gerçek bir telefonda denenmedi; eşikler `src/scene.js` içinde `shortcut:` notuyla işaretli. iPhone, hareket verisi için kutu açılırken izin sorar.

## Dosyalar

- `src/data.js`: temalar, hediye türleri ve içlerine konanlar, renkler. Sıraları bağlantı biçiminin parçasıdır; yalnızca sona ekleme yapın, yoksa eski bağlantılar bozulur.
- `src/i18n.js`: ekrandaki bütün metinler, Türkçe ve İngilizce. İki dilin anahtarları aynı kalmalıdır; test bunu denetler.
- `src/codec.js`: hediyeyi bağlantıya çevirir ve geri okur. Bağlantıdan gelen her şey doğrulanır. Biçim değişirse `VERSION` artırılır ve eski bağlantılar açılmaz.
- `src/flowers.js`: çiçek geometrileri ve buket dizilimi.
- `src/things.js`: pasta süsleri ve kar küresi minyatürleri.
- `src/scene.js`: three.js sahnesi; vazo, pasta ve küre, kutu açılışı, konfeti, kar, ses, dokunma, telefon hareketi, resim.
- `src/main.js`: hazırlama ekranı ve alıcı görünümü.

## İlham

Mimari fikir (three.js sahnesi, dokunarak yerleştirme, bağlantının içinde taşınan hediye) Peter Yang'ın "3D Greeting Card" artifact'inden ve "Gingerbread house builder" artifact'inden esinlenildi. Kod ve çizimler bu proje için sıfırdan yazıldı.
