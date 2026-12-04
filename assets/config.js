/* Ayna Diş Kliniği — site ayarları.
   Klinik adı, iletişim, hekimler, tedaviler ve "Sorununu bul" soruları buradan değişir.
   googleClientId doldurulursa "Google ile devam et" gerçek Google hesabıyla çalışır. */
window.CLINIC = {
  key: 'ayna-dis',
  version: 5,
  kind: 'dental',
  name: 'Ayna Diş Kliniği',
  short: 'Ayna',
  legal: 'Ayna Ağız ve Diş Sağlığı Polikliniği',
  phone: '0216 418 27 60',
  email: 'randevu@aynadis.com.tr',
  address: 'Bağdat Caddesi No: 214, Kat 3',
  district: 'Caddebostan, Kadıköy / İstanbul',
  transit: 'Marmaray Suadiye durağından 6 dakika yürüme. Binada otopark var.',
  hours: [['Pazartesi – Cuma', '09:00 – 19:00'], ['Cumartesi', '10:00 – 16:00'], ['Pazar', 'Kapalı']],
  open: { 1: [9, 19], 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 19], 6: [10, 16] },
  slotMin: 30,
  seedPatients: 470,
  liveLabel: 'En yakın boş muayene saati',
  googleClientId: '',

  terms: {
    patient: 'Hasta', patients: 'Hastalar', patientL: 'hasta', patientsL: 'hastalar',
    provider: 'Hekim', providers: 'Hekimler', providerL: 'hekim',
    treatment: 'Tedavi', treatments: 'Tedaviler', treatmentL: 'tedavi',
    proc: 'İşlem', procs: 'İşlemler', plan: 'Tedavi planı',
    visit: 'Randevu', wizard: 'Sorunumu bul', wizardPage: 'sorun-bul.html', byType: 'Son 30 günde tedavilere göre', patientOur: 'hastamızsınız'
  },
  features: { teeth: true, xray: true, scales: false },

  categories: [
    ['koruyucu', 'Muayene ve koruyucu'], ['tedavi', 'Tedavi'], ['cerrahi', 'Cerrahi'],
    ['protez', 'Protez ve implant'], ['estetik', 'Estetik'], ['ortodonti', 'Ortodonti'], ['cocuk', 'Çocuk']
  ],

  treatments: [
    { id: 'muayene', cat: 'koruyucu', name: 'Muayene ve panoramik röntgen', price: 1500, slots: 1, visits: 1, interval: 0, dur: '30 dk',
      short: 'İlk adım. Ağız içi muayene, panoramik röntgen ve yazılı tedavi planı.',
      about: 'Hekim dişlerinizi, diş etlerinizi ve çene eklemini tek tek kontrol eder. Aynı seansta panoramik röntgen çekilir ve görüntü hasta panelinize yüklenir.',
      when: ['Son kontrolünüzün üzerinden bir yıl geçtiyse', 'Bir ağrı ya da hassasiyet başladıysa', 'Başka bir tedaviye başlamadan önce'],
      steps: ['Şikâyetinizi ve sağlık geçmişinizi konuşuruz', 'Panoramik röntgen çekilir', 'Hekim dişleri tek tek inceler', 'Tedavi planı ve süre panelinize yazılır'],
      after: 'Planı evde inceleyebilir, sorularınızı bir sonraki randevuda sorabilirsiniz.' },
    { id: 'temizlik', cat: 'koruyucu', name: 'Diş taşı temizliği', price: 2800, slots: 2, visits: 1, interval: 0, dur: '45 dk',
      short: 'Diş taşı ve renklenmelerin ultrasonik aletle temizlenmesi, ardından cila.',
      about: 'Fırçayla çıkmayan sertleşmiş plak, ultrasonik uçlarla diş yüzeyinden ve diş eti çizgisinden temizlenir. Ardından dişler cilalanır.',
      when: ['Diş etleri fırçalarken kanıyorsa', 'Dişlerin arkasında sarı-kahve birikim varsa', 'Altı ayda bir rutin olarak'],
      steps: ['Diş eti ölçümü', 'Ultrasonik temizlik', 'El aletleriyle ince temizlik', 'Cila ve flor'],
      after: 'Birkaç gün hafif hassasiyet olabilir. İlk 2 saat koyu renkli içecek önerilmez.' },
    { id: 'dolgu', cat: 'tedavi', name: 'Kompozit dolgu', price: 4200, slots: 2, visits: 1, interval: 0, dur: '45 dk', teeth: true, xray: ['caries', 'filling'],
      short: 'Çürük temizlenir, diş renginde dolgu malzemesiyle katman katman kapatılır.',
      about: 'Çürük doku temizlendikten sonra boşluk diş renginde kompozit malzemeyle doldurulur ve ışıkla sertleştirilir. Renk diş renginize göre seçilir.',
      when: ['Soğuk ya da tatlıda kısa süreli sızı', 'Dişte görünen siyahlık veya delik', 'Dolgu düştüyse ya da kırıldıysa'],
      steps: ['Lokal anestezi', 'Çürüğün temizlenmesi', 'Katmanlı dolgu', 'Kapanış kontrolü ve cila'],
      after: 'Anestezi geçene kadar yaklaşık 2 saat yemek yemeyin. Dolgu hemen kullanılabilir.' },
    { id: 'kanal', cat: 'tedavi', name: 'Kanal tedavisi', price: 9500, slots: 2, visits: 2, interval: 7, dur: '60–90 dk', teeth: true, xray: ['caries', 'canal'],
      short: 'İltihaplanan diş siniri temizlenir, kanallar şekillendirilip doldurulur.',
      about: 'Çürük sinire ulaştığında iltihaplı doku kanallardan temizlenir, kanallar dezenfekte edilip doldurulur. Diş çekilmeden ağızda kalır.',
      when: ['Kendiliğinden başlayan, gece uyandıran ağrı', 'Sıcakla uzun süren sızı', 'Diş etinde sivilce gibi şişlik'],
      steps: ['Periapikal röntgen', 'Anestezi ve kanalların temizlenmesi', 'Geçici dolgu ve ilaç', 'İkinci seansta kanal dolgusu'],
      after: 'Birkaç gün çiğnerken hassasiyet normaldir. Arka dişlerde genellikle kron önerilir.' },
    { id: 'cekim', cat: 'cerrahi', name: 'Diş çekimi', price: 3000, slots: 1, visits: 1, interval: 0, dur: '30 dk', teeth: true, xray: [null, 'missing'],
      short: 'Kurtarılamayan dişin lokal anestezi altında çekilmesi.',
      about: 'Tedaviyle kurtarılamayacak kadar hasar görmüş ya da sallanan dişler lokal anestezi altında çekilir. Gerekirse aynı seansta implant planı konuşulur.',
      when: ['Kökü kırılmış ya da çok büyük çürük', 'İleri diş eti hastalığıyla sallanan diş', 'Ortodonti için yer açmak gerektiğinde'],
      steps: ['Röntgen ve anestezi', 'Dişin çekilmesi', 'Gerekirse dikiş', 'Bakım talimatı'],
      after: 'İlk gün sıcak içecek, sigara ve pipetten kaçının. Tampon 30 dakika ısırılır.' },
    { id: 'yirmilik', cat: 'cerrahi', name: 'Gömülü 20’lik diş çekimi', price: 9000, slots: 2, visits: 2, interval: 7, dur: '60 dk', teeth: true, xray: [null, 'missing'],
      short: 'Çene kemiği içinde kalan ya da yarım çıkan yirmi yaş dişlerinin cerrahi çekimi.',
      about: 'Yer bulamayan 20’lik dişler komşu dişe baskı yapar ve diş etinde tekrarlayan iltihaba yol açar. Çekim cerrahi olarak yapılır, bir hafta sonra dikiş alınır.',
      when: ['Çenenin en arkasında baskı ya da şişlik', 'Ağız açmakta zorlanma', 'Röntgende yatık duran diş'],
      steps: ['Panoramik röntgenle planlama', 'Anestezi ve cerrahi çekim', 'Dikiş', 'Bir hafta sonra dikiş alma'],
      after: '2–3 gün şişlik olabilir. İlk gün buz uygulayın, yumuşak gıdalarla beslenin.' },
    { id: 'implant', cat: 'protez', name: 'İmplant', price: 32000, slots: 2, visits: 3, interval: 45, dur: '3–4 ay', teeth: true, lab: 0.28, xray: ['missing', 'implant'],
      short: 'Eksik dişin yerine çene kemiğine titanyum vida ve üzerine kron.',
      about: 'Eksik dişin yerine kemiğe titanyum bir vida yerleştirilir. Kemikle kaynaşması 2–3 ay sürer, ardından üstüne porselen ya da zirkonyum kron yapılır.',
      when: ['Bir ya da birkaç diş eksikse', 'Komşu dişleri kesmeden diş yerine koymak isteniyorsa', 'Hareketli protezi sabitlemek için'],
      steps: ['3 boyutlu röntgen ve planlama', 'İmplantın yerleştirilmesi', 'Kaynaşma süresi', 'Ölçü ve kronun takılması'],
      after: 'İlk hafta o bölgeyle çiğnemeyin. Kontroller 6 ayda bir yapılır.' },
    { id: 'zirkonyum', cat: 'protez', name: 'Zirkonyum kron', price: 12000, slots: 2, visits: 3, interval: 10, dur: '3 seans', teeth: true, lab: 0.32, xray: ['caries', 'crown'],
      short: 'Kanal tedavili ya da çok kırık dişlerin metal içermeyen kaplamayla korunması.',
      about: 'Diş kaplama için küçültülür, dijital ölçü alınır ve laboratuvarda zirkonyum kron hazırlanır. Doğal diş rengine yakındır, metal içermez.',
      when: ['Kanal tedavisi görmüş arka dişler', 'Büyük kısmı kırılmış dişler', 'Eski metal destekli kronların yenilenmesi'],
      steps: ['Dişin hazırlanması ve dijital ölçü', 'Geçici kron', 'Prova', 'Kronun yapıştırılması'],
      after: 'Geçici kronla yapışkan gıdalardan kaçının. Kalıcı kron hemen kullanılabilir.' },
    { id: 'lamina', cat: 'estetik', name: 'Porselen lamina', price: 14000, slots: 2, visits: 3, interval: 10, dur: '3 seans', teeth: true, lab: 0.35, xray: [null, 'crown'],
      short: 'Ön dişlerin önüne yapıştırılan ince porselen yapraklar.',
      about: 'Ön dişlerin ön yüzünden çok az aşındırılarak ince porselen yapraklar yapıştırılır. Renk, şekil ve aralıklar birlikte düzeltilir.',
      when: ['Ön dişlerde aralık ya da şekil bozukluğu', 'Beyazlatmayla açılmayan renklenme', 'Kenarlarından kırılmış ön dişler'],
      steps: ['Dijital gülüş tasarımı', 'Hazırlık ve ölçü', 'Prova', 'Yapıştırma'],
      after: 'Lamina ile sert çekirdek kırmak ya da tırnak yemek önerilmez.' },
    { id: 'beyazlatma', cat: 'estetik', name: 'Diş beyazlatma', price: 9000, slots: 3, visits: 1, interval: 0, dur: '75 dk',
      short: 'Klinikte jel ve ışıkla, tek seansta birkaç ton açma.',
      about: 'Diş etleri korunduktan sonra dişlere beyazlatma jeli uygulanır ve ışıkla aktive edilir. Sonuç dişlerin başlangıç rengine göre değişir.',
      when: ['Çay, kahve ya da sigaraya bağlı renklenme', 'Yaşla koyulaşan diş rengi', 'Lamina öncesi renk eşitlemek için'],
      steps: ['Diş taşı kontrolü', 'Diş eti bariyeri', 'Jel uygulaması, 3 tur', 'Renk ölçümü'],
      after: 'İlk 48 saat çay, kahve, kola ve sigaradan uzak durun.' },
    { id: 'ortodonti', cat: 'ortodonti', name: 'Ortodontik tedavi', price: 85000, slots: 1, visits: 14, interval: 30, dur: '12–24 ay', lab: 0.1,
      short: 'Braket ya da şeffaf plakla çapraşık dişlerin ve kapanışın düzeltilmesi.',
      about: 'Dişler braketlerle ya da sırayla değiştirilen şeffaf plaklarla yavaşça doğru konuma getirilir. Kontroller ayda bir yapılır.',
      when: ['Çapraşık ya da öne doğru dişler', 'Alt-üst çene kapanış bozukluğu', 'Dişler arasında boşluklar'],
      steps: ['Ölçü, fotoğraf ve sefalometrik röntgen', 'Tedavi planı ve simülasyon', 'Braket ya da plak başlangıcı', 'Aylık kontroller ve pekiştirme'],
      after: 'Tedavi sonunda dişlerin yerinde kalması için pekiştirme plağı kullanılır.' },
    { id: 'plak', cat: 'tedavi', name: 'Gece plağı', price: 6500, slots: 1, visits: 2, interval: 10, dur: '2 seans', lab: 0.3,
      short: 'Diş sıkma ve gıcırdatmaya karşı kişiye özel koruyucu plak.',
      about: 'Uykuda diş sıkma dişleri aşındırır ve çene kaslarını yorar. Ağzınıza özel hazırlanan şeffaf plak dişleri ve çene eklemini korur.',
      when: ['Sabahları çene yorgunluğu ya da baş ağrısı', 'Dişlerde düzleşme ve aşınma', 'Çene ekleminde tık sesi'],
      steps: ['Ölçü', 'Laboratuvarda üretim', 'Teslim ve ayar'],
      after: 'Plak her sabah yıkanıp kutusunda saklanır, 6 ayda bir kontrol edilir.' },
    { id: 'diseti', cat: 'tedavi', name: 'Diş eti tedavisi', price: 7500, slots: 2, visits: 2, interval: 14, dur: '2 seans',
      short: 'Diş eti altına inen taşların temizlenmesi ve kök yüzeylerinin düzeltilmesi.',
      about: 'Diş eti cebine inen taşlar ve iltihaplı doku lokal anestezi altında temizlenir. Böylece diş eti dişe yeniden tutunur.',
      when: ['Diş etlerinde sürekli kanama', 'Diş eti çekilmesi', 'Geçmeyen ağız kokusu ya da sallanan dişler'],
      steps: ['Cep derinliği ölçümü', 'Anestezi altında derin temizlik', 'İkinci çene yarımı', 'Kontrol ölçümü'],
      after: 'İlk günlerde yumuşak fırça kullanın. Kontrol 3 ay sonra yapılır.' },
    { id: 'protez', cat: 'protez', name: 'Hareketli protez', price: 28000, slots: 2, visits: 4, interval: 7, dur: '4 seans', lab: 0.35,
      short: 'Çok sayıda eksik diş için çıkarılıp takılabilen tam ya da bölümlü protez.',
      about: 'Ölçü, mum prova ve diş dizimi aşamalarıyla ağzınıza özel protez hazırlanır. Gerekirse implantlarla sabitlenebilir.',
      when: ['Bir çenedeki dişlerin çoğu eksikse', 'Eski protez oturmuyorsa', 'İmplant yapılamayan durumlarda'],
      steps: ['Ölçü', 'Mum prova ve kapanış kaydı', 'Diş dizimi provası', 'Teslim ve ayarlamalar'],
      after: 'İlk haftalarda küçük vurmalar olabilir, ayar için kliniğe uğrayın.' },
    { id: 'pedodonti', cat: 'cocuk', name: 'Çocuk diş hekimliği', price: 2200, slots: 1, visits: 1, interval: 0, dur: '30 dk',
      short: 'Süt dişlerinin kontrolü, flor ve fissür örtücüyle koruma.',
      about: 'Çocuğunuzun ilk diş deneyimi oyunla ve acele etmeden yapılır. Süt dişlerinin kontrolü, flor uygulaması ve fissür örtücüler bu kapsamdadır.',
      when: ['İlk dişler çıktıktan sonra ilk kontrol', 'Süt dişlerinde çürük', 'Altı yaş dişleri çıktığında'],
      steps: ['Tanışma ve alışma', 'Muayene', 'Flor ya da fissür örtücü', 'Ebeveynle bakım planı'],
      after: 'Flor sonrası 30 dakika yiyip içmemesi yeterlidir.' }
  ],

  staff: [
    { id: 'u1', role: 'owner', provider: true, title: 'Dr. Dt.', name: 'Selin', surname: 'Aydın', job: 'Kurucu hekim · Protetik diş tedavisi',
      email: 'selin.aydin@aynadis.com.tr', phone: '5324182760', password: 'ayna2026', salary: 0, workDays: [1, 2, 4, 5], since: '2017-03-01',
      bio: 'Kronlar, köprüler ve implant üstü protezler. Ayna’yı 2017’de kurdu.' },
    { id: 'u2', role: 'staff', provider: true, title: 'Dt.', name: 'Emre', surname: 'Korkmaz', job: 'Diş hekimi · Endodonti',
      email: 'emre.korkmaz@aynadis.com.tr', phone: '5357263418', password: 'emre2026', salary: 95000, workDays: [1, 2, 3, 4, 5, 6], since: '2019-09-02',
      bio: 'Kanal tedavileri ve dolgular. Kanal tedavisini mikroskop altında yapıyor.' },
    { id: 'u3', role: 'staff', provider: true, title: 'Dr. Dt.', name: 'Zeynep', surname: 'Arslan', job: 'Ortodonti uzmanı',
      email: 'zeynep.arslan@aynadis.com.tr', phone: '5426518093', password: 'zeynep2026', salary: 88000, workDays: [2, 3, 6], since: '2021-01-11',
      bio: 'Braket ve şeffaf plak tedavileri, çocuklarda erken dönem ortodonti.' },
    { id: 'u4', role: 'staff', title: '', name: 'Ayşe', surname: 'Demir', job: 'Hasta karşılama ve randevu',
      email: 'ayse.demir@aynadis.com.tr', phone: '5307741265', password: 'personel123', salary: 36000, since: '2018-05-14' },
    { id: 'u5', role: 'staff', title: '', name: 'Merve', surname: 'Çelik', job: 'Diş hekimi asistanı',
      email: 'merve.celik@aynadis.com.tr', phone: '5389012476', password: 'merve2026', salary: 34000, since: '2020-02-03' },
    { id: 'u6', role: 'staff', title: '', name: 'Burak', surname: 'Şahin', job: 'Diş hekimi asistanı',
      email: 'burak.sahin@aynadis.com.tr', phone: '5316640928', password: 'burak2026', salary: 34000, since: '2022-06-20' },
    { id: 'u7', role: 'staff', title: '', name: 'Gül', surname: 'Kaya', job: 'Sterilizasyon ve klinik bakım',
      email: 'gul.kaya@aynadis.com.tr', phone: '5468830514', password: 'gul2026', salary: 30000, since: '2019-11-04' }
  ],

  // Hangi tedaviyi hangi hekim yapıyor (boşsa çalışan tüm hekimler)
  providerMap: {
    ortodonti: ['u3'], pedodonti: ['u3', 'u2'], kanal: ['u2'], dolgu: ['u2', 'u2', 'u1'], temizlik: ['u2', 'u3'],
    implant: ['u1'], zirkonyum: ['u1'], lamina: ['u1'], protez: ['u1'], yirmilik: ['u1', 'u2'], cekim: ['u1', 'u2'],
    beyazlatma: ['u1', 'u3'], plak: ['u1'], diseti: ['u2'], muayene: ['u1', 'u2', 'u3']
  },
  imageOn: { muayene: 'Panoramik', kanal: 'Periapikal', implant: 'Periapikal', yirmilik: 'Panoramik' },
  materialItems: ['Kompozit ve bonding seti', 'Anestezik ve iğne', 'Eldiven, maske ve örtü', 'Kanal eğeleri ve güta', 'Ölçü maddesi', 'Sterilizasyon poşetleri'],
  labItem: 'Laboratuvar: kron, implant üstü ve plak işleri',

  fixedCosts: [
    ['Kira', 68000], ['Faturalar', 13500], ['Yazılım ve abonelik', 4800], ['Reklam', 16000], ['Muhasebe', 9000]
  ],
  materialRate: 0.07,
  expenseCats: ['Kira', 'Maaşlar', 'SGK ve vergi', 'Malzeme', 'Laboratuvar', 'Faturalar', 'Yazılım ve abonelik', 'Reklam', 'Muhasebe', 'Bakım ve onarım', 'Diğer'],

  demoPatient: { name: 'Elif', surname: 'Yıldız', phone: '5321112233', email: 'elif.yildiz@gmail.com', password: 'hasta123',
    birth: '1991-06-18', gender: 'K', allergies: 'Penisilin', chronic: 'Yok' },
  demoPlan: [
    { t: 'muayene', days: [-41], prov: 'u1' },
    { t: 'temizlik', days: [-34], prov: 'u2' },
    { t: 'kanal', tooth: 36, days: [-27, -20], prov: 'u2' },
    { t: 'zirkonyum', tooth: 36, days: [-6, 3, 17], prov: 'u1' },
    { t: 'dolgu', tooth: 25, days: [10], prov: 'u2' }
  ],

  // Rastgele hasta hikâyeleri için tedavi seçici
  planPicker(r, age) {
    const out = [{ t: 'muayene' }];
    const post = [16, 17, 26, 27, 36, 37, 46, 47, 14, 15, 24, 25, 34, 35, 44, 45];
    const ant = [11, 12, 13, 21, 22, 23];
    const pick = a => a[Math.floor(r() * a.length)];
    if (age < 13) { out.push({ t: 'pedodonti' }); if (r() < 0.25) out.push({ t: 'ortodonti' }); return out; }
    if (r() < 0.5) out.push({ t: 'temizlik' });
    if (r() < 0.55) { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) out.push({ t: 'dolgu', tooth: pick(post) }); }
    if (r() < 0.28) { const tooth = pick(post); out.push({ t: 'kanal', tooth }); if (r() < 0.65) out.push({ t: 'zirkonyum', tooth }); }
    if (r() < 0.12) out.push({ t: 'yirmilik', tooth: pick([38, 48, 18, 28]) });
    if (r() < 0.07) out.push({ t: 'cekim', tooth: pick(post) });
    if (r() < 0.16 && age > 28) { const n = 1 + Math.floor(r() * 2); for (let i = 0; i < n; i++) out.push({ t: 'implant', tooth: pick([36, 46, 26, 16, 35, 45, 37]) }); }
    if (r() < 0.1) { const n = 2 + Math.floor(r() * 4); for (let i = 0; i < n; i++) out.push({ t: 'zirkonyum', tooth: pick(post) }); }
    if (r() < 0.05 && age < 50) { const n = 4 + Math.floor(r() * 3); for (let i = 0; i < n; i++) out.push({ t: 'lamina', tooth: ant[i % ant.length] }); }
    if (r() < 0.12 && age < 55) out.push({ t: 'beyazlatma' });
    if (r() < 0.06 && age < 35) out.push({ t: 'ortodonti' });
    if (r() < 0.09) out.push({ t: 'plak' });
    if (r() < 0.1 && age > 30) out.push({ t: 'diseti' });
    if (r() < 0.04 && age > 58) out.push({ t: 'protez' });
    return out;
  },

  wizard: {
    title: 'Sorununuzu birlikte bulalım',
    intro: 'Şikâyetinizi birkaç soruda anlatın. Size uygun muayeneyi, olası nedeni ve ne kadar beklenebileceğini gösterelim.',
    note: 'Bu bir teşhis değildir. Kesin değerlendirmeyi hekim muayenede ve röntgenle yapar.',
    urgentText: 'Yüzde şişlik ve ateş yayılan bir enfeksiyon belirtisi olabilir. Bugün kliniği arayın, mesai dışında en yakın acil servise başvurun.',
    start: 'alan',
    nodes: {
      alan: { q: 'Sizi en çok ne rahatsız ediyor?', options: [
        { label: 'Diş ağrısı ya da hassasiyet', next: 'agri' },
        { label: 'Diş eti kanaması ya da şişlik', next: 'dieti' },
        { label: 'Kırık, çatlak ya da düşen dolgu', next: 'kirik' },
        { label: 'Eksik diş, çiğnemekte zorlanma', next: 'eksik' },
        { label: 'Dişlerimin görünümü', next: 'estetik' },
        { label: 'Çene ağrısı, diş sıkma ya da ağız kokusu', next: 'cene' },
        { label: 'Çocuğum için', next: 'cocuk' }] },
      agri: { q: 'Ağrı ne zaman başlıyor?', options: [
        { label: 'Soğuk, sıcak ya da tatlıyla, birkaç saniye sürüyor', add: { curuk: 3, hassasiyet: 2 }, next: 'yer' },
        { label: 'Kendiliğinden zonkluyor, geceleri uyandırıyor', add: { pulpa: 5 }, next: 'yer' },
        { label: 'Çiğnerken ya da dişe bastırınca', add: { catlak: 2, apse: 2, curuk: 1 }, next: 'yer' },
        { label: 'En arkada, çene köşesinde baskı gibi', add: { yirmilik: 5 }, next: 'yer' }] },
      yer: { q: 'Ağrıyı en çok nerede hissediyorsunuz?', options: [
        { label: 'Üst dişlerde', next: 'sislik' }, { label: 'Alt dişlerde', next: 'sislik' },
        { label: 'Ön dişlerde', next: 'sislik' }, { label: 'Tam yerini gösteremiyorum', add: { pulpa: 1 }, next: 'sislik' }] },
      sislik: { q: 'Yüzünüzde ya da diş etinizde şişlik var mı?', options: [
        { label: 'Hayır', next: 'sure' },
        { label: 'Diş etinde sivilce gibi küçük bir kabarıklık', add: { apse: 4 }, next: 'sure' },
        { label: 'Yüzüm şişti ya da ateşim var', add: { apse: 6 }, flag: 'acil', next: 'sure' }] },
      dieti: { q: 'Diş etinizde ne fark ediyorsunuz?', options: [
        { label: 'Fırçalarken kanıyor', add: { diseti: 3 }, next: 'diseti2' },
        { label: 'Diş etim çekildi, dişler uzun görünüyor', add: { diseti: 3, hassasiyet: 1 }, next: 'diseti2' },
        { label: 'Bir dişin çevresi şiş ve ağrılı', add: { apse: 3, yirmilik: 1 }, next: 'sislik' },
        { label: 'Dişlerim sallanıyor', add: { diseti: 5 }, next: 'diseti2' }] },
      diseti2: { q: 'En son ne zaman diş taşı temizliği yaptırdınız?', options: [
        { label: 'Son 6 ay içinde', next: 'sure' },
        { label: 'Bir yıldan uzun süre önce', add: { diseti: 2 }, next: 'sure' },
        { label: 'Hiç yaptırmadım', add: { diseti: 2 }, next: 'sure' }] },
      kirik: { q: 'Ne oldu?', options: [
        { label: 'Dolgum düştü', add: { dolgu: 4 }, next: 'kirikAgri' },
        { label: 'Dişimin küçük bir parçası kırıldı', add: { dolgu: 2, catlak: 2 }, next: 'kirikAgri' },
        { label: 'Dişin büyük kısmı kırıldı', add: { kron: 5 }, next: 'kirikAgri' },
        { label: 'Kaplamam ya da köprüm çıktı', add: { kron: 4 }, next: 'kirikAgri' }] },
      kirikAgri: { q: 'Kırık dişte ağrı var mı?', options: [
        { label: 'Yok', next: 'sure' },
        { label: 'Soğukla sızlıyor', add: { hassasiyet: 1 }, next: 'sure' },
        { label: 'Sürekli ağrıyor', add: { pulpa: 4 }, next: 'sure' }] },
      eksik: { q: 'Kaç dişiniz eksik?', options: [
        { label: 'Bir diş', add: { eksik: 4 }, next: 'son' },
        { label: 'Yan yana birkaç diş', add: { eksik: 4, protez: 1 }, next: 'son' },
        { label: 'Bir çenedeki dişlerin çoğu', add: { protez: 6 }, next: 'son' }] },
      estetik: { q: 'Neyi değiştirmek istersiniz?', options: [
        { label: 'Rengini, daha açık olsun', add: { beyaz: 4 }, next: 'son' },
        { label: 'Şeklini, aralıklarını ya da kırık kenarlarını', add: { lamina: 4 }, next: 'son' },
        { label: 'Çapraşık ya da öne doğru dişleri', add: { orto: 5 }, next: 'son' }] },
      cene: { q: 'Hangisi size daha yakın?', options: [
        { label: 'Sabahları çenem yorgun, dişlerimi sıkıyorum', add: { bruksizm: 5 }, next: 'sure' },
        { label: 'Ağzımı açarken çenemde tık sesi ya da ağrı var', add: { bruksizm: 3 }, next: 'sure' },
        { label: 'Ağız kokusu geçmiyor', add: { diseti: 3, curuk: 1 }, next: 'sure' }] },
      cocuk: { q: 'Çocuğunuz kaç yaşında?', options: [
        { label: '0–5 yaş', add: { pedo: 2 }, next: 'cocuk2' }, { label: '6–12 yaş', add: { pedo: 2 }, next: 'cocuk2' },
        { label: '13–17 yaş', add: { orto: 1 }, next: 'cocuk2' }] },
      cocuk2: { q: 'Ne için geliyorsunuz?', options: [
        { label: 'İlk kontrol ya da koruyucu bakım', add: { pedo: 4 }, next: 'son' },
        { label: 'Dişinde ağrı ya da çürük var', add: { pedo: 3, curuk: 2 }, next: 'son' },
        { label: 'Dişleri çapraşık çıkıyor', add: { orto: 4 }, next: 'son' }] },
      sure: { q: 'Ne zamandır sürüyor?', options: [
        { label: 'Bugün ya da dün başladı', next: 'siddet' },
        { label: 'Birkaç gündür', next: 'siddet' },
        { label: 'Birkaç haftadır', next: 'siddet' },
        { label: 'Aylardır', add: { diseti: 1, bruksizm: 1 }, next: 'siddet' }] },
      siddet: { q: '1 ile 10 arasında ne kadar rahatsız ediyor?', type: 'scale', next: 'son' }
    },
    results: {
      curuk: { title: 'Diş çürüğü olabilir', text: 'Kısa süren soğuk ya da tatlı hassasiyeti çoğunlukla çürüğün mineyi aştığını gösterir. Erken yakalanırsa tek seanslık dolguyla çözülür.', t: 'dolgu', urgency: 'week' },
      pulpa: { title: 'Diş siniri iltihaplanmış olabilir', text: 'Kendiliğinden başlayan, geceleri artan zonklama çürüğün sinire ulaştığını düşündürür. Bu durumda genellikle kanal tedavisi gerekir.', t: 'kanal', urgency: 'soon' },
      apse: { title: 'Dişte apse olabilir', text: 'Şişlik ve basınçla artan ağrı, kök ucunda iltihap birikmesine işaret edebilir. Bekledikçe yayılabileceği için erken muayene önemli.', t: 'kanal', urgency: 'soon' },
      catlak: { title: 'Dişte çatlak olabilir', text: 'Çiğnerken gelen kısa, keskin ağrı çatlak dişlerde sık görülür. Çatlağın yeri röntgen ve muayeneyle belirlenir.', t: 'muayene', urgency: 'week' },
      hassasiyet: { title: 'Diş hassasiyeti olabilir', text: 'Diş eti çekilmesi ya da aşınmayla açığa çıkan kök yüzeyleri soğuğa hassaslaşır. Çoğunlukla basit uygulamalarla azalır.', t: 'muayene', urgency: 'routine' },
      yirmilik: { title: '20’lik diş sorunu olabilir', text: 'Çenenin en arkasındaki baskı ve şişlik, yer bulamayan yirmi yaş dişlerinde sık görülür. Panoramik röntgenle konumu netleşir.', t: 'yirmilik', urgency: 'week' },
      diseti: { title: 'Diş eti iltihabı olabilir', text: 'Kanama, çekilme ve ağız kokusu çoğunlukla diş taşı birikmesiyle başlar. Temizlik ve gerekirse diş eti tedavisiyle geri döner.', t: 'temizlik', urgency: 'routine' },
      dolgu: { title: 'Dolgu yenilenmeli', text: 'Düşen ya da kırılan dolgu dişi açıkta bırakır. Çürük ilerlemeden yenilenmesi gerekir.', t: 'dolgu', urgency: 'week' },
      kron: { title: 'Dişin kaplanması gerekebilir', text: 'Büyük kısmı kırılan dişler dolguyla taşınamaz. Kök sağlamsa diş kronla korunur.', t: 'zirkonyum', urgency: 'week' },
      eksik: { title: 'Eksik diş için implant ya da köprü', text: 'Eksik dişin yeri boş kaldıkça komşu dişler kayar ve kemik incelir. Muayenede implant ve köprü seçenekleri karşılaştırılır.', t: 'implant', urgency: 'routine' },
      protez: { title: 'Protez ya da implant destekli çözüm', text: 'Bir çenedeki dişlerin çoğu eksikse hareketli protez ya da implantlarla sabitlenen protez düşünülür.', t: 'protez', urgency: 'routine' },
      beyaz: { title: 'Beyazlatma uygun olabilir', text: 'Dış kaynaklı renklenmeler klinik beyazlatmaya iyi yanıt verir. Öncesinde diş taşı ve dolgular kontrol edilir.', t: 'beyazlatma', urgency: 'routine' },
      lamina: { title: 'Lamina ya da estetik dolgu', text: 'Şekil ve aralık sorunları ince porselen laminalar ya da estetik dolgularla düzeltilebilir.', t: 'lamina', urgency: 'routine' },
      orto: { title: 'Ortodonti değerlendirmesi', text: 'Çapraşıklık ve kapanış bozuklukları her yaşta tedavi edilebilir. İlk görüşmede ölçü ve röntgen alınır.', t: 'ortodonti', urgency: 'routine' },
      bruksizm: { title: 'Diş sıkma (bruksizm) olabilir', text: 'Uykuda diş sıkma çene kaslarını yorar ve dişleri aşındırır. Kişiye özel gece plağı dişleri korur.', t: 'plak', urgency: 'routine' },
      pedo: { title: 'Çocuk diş hekimliği muayenesi', text: 'Süt dişleri kalıcı dişlere yol gösterir. Kontrol, flor ve fissür örtücülerle çürük önlenir.', t: 'pedodonti', urgency: 'routine' }
    }
  },

  faq: [
    ['İlk muayenede ne olur?', 'Hekim ağız içini muayene eder ve panoramik röntgen çekilir. Tedavi planı, seans sayısı ve tahmini süre hasta panelinize yazılır. Muayene yaklaşık 30 dakika sürer.'],
    ['Randevumu nasıl iptal ederim?', 'Hasta panelinde Randevular bölümünden iptal edebilirsiniz. Hesap açmadıysanız telefon numaranızla giriş yapmanız yeterli.'],
    ['Hesap açmak zorunda mıyım?', 'Hayır. Randevu alırken verdiğiniz telefon numarasına gelen kodla panelinize girebilirsiniz. İsterseniz e-posta ve şifreyle ya da Google hesabınızla hesap açabilirsiniz.'],
    ['Röntgenlerimi nereden görürüm?', 'Çekilen her röntgen aynı gün hasta panelinizdeki Röntgenler bölümüne eklenir. Başka bir hekime göstermek için indirebilirsiniz.'],
    ['Ödemeyi nasıl yapabilirim?', 'Klinikte nakit, kredi kartı ya da havaleyle ödeyebilirsiniz. Uzun tedavilerde ödeme seanslara bölünebilir.']
  ]
};
