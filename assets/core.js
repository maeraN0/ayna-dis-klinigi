/* Klinik çekirdeği: veri deposu, oturum, arayüz yardımcıları, röntgen ve grafik çizimi.
   Diş ve psikoloji sitelerinde aynı dosya kullanılır, farklar config.js içindedir.
   Not: Veriler tarayıcıda (localStorage) tutulur. Gerçek kullanım için bir sunucu ve veritabanı gerekir. */
(function () {
  'use strict';
  const C = window.CLINIC;
  const T = C.terms;

  /* ---------------- Yardımcılar ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const today = () => ymd(new Date());
  const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const MON3 = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const DAY3 = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  const fmtDate = s => { if (!s) return '—'; const d = parse(s); return `${d.getDate()} ${MON3[d.getMonth()]} ${d.getFullYear()}`; };
  const fmtDay = s => { const d = parse(s); return `${DAY3[d.getDay()]}, ${d.getDate()} ${MON3[d.getMonth()]}`; };
  const fmtLong = s => { const d = parse(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${DAYS[d.getDay()]}`; };
  const relDay = s => {
    const diff = Math.round((parse(s) - parse(today())) / 864e5);
    if (diff === 0) return 'Bugün'; if (diff === 1) return 'Yarın'; if (diff === -1) return 'Dün';
    return fmtDay(s);
  };
  const money = n => (n < 0 ? '−₺' : '₺') + Math.abs(Math.round(n || 0)).toLocaleString('tr-TR');
  const short = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.', ',') + ' Mn' : n >= 1000 ? Math.round(n / 1000) + ' B' : String(Math.round(n));
  const pct = (a, b) => b ? Math.round((a - b) / b * 100) : 0;
  const uid = p => p + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6);
  const slug = s => s.toLocaleLowerCase('tr-TR').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]/g, '');
  const digits = s => String(s || '').replace(/\D/g, '');
  const normPhone = s => { let d = digits(s); if (d.startsWith('90')) d = d.slice(2); if (d.startsWith('0')) d = d.slice(1); return d; };
  const fmtPhone = s => { const d = normPhone(s); return d.length === 10 ? `0${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8)}` : s || '—'; };
  const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const fromMin = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const age = birth => { if (!birth) return ''; const b = parse(birth), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
  const initials = (a, b) => ((a || '')[0] || '') + ((b || '')[0] || '');
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ---------------- İkonlar (lucide çizgileri) ---------------- */
  const ICONS = {
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    'calendar-plus': '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    user: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M16 13H8M16 17H8M10 9H8"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    'chev-r': '<path d="m9 18 6-6-6-6"/>',
    'chev-l': '<path d="m15 18-6-6 6-6"/>',
    'chev-d': '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    'arrow-l': '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    list: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m7 15 4-5 4 3 5-7"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8M12 17.5v-11"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    trash: '<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    edit: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    phone2: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    briefcase: '<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    card: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
    'check-c': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    'x-c': '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    settings: '<path d="M20 7h-9M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
    tooth: '<path d="M7 3C4.8 3 3 4.8 3 7.2c0 2.3.9 3.6 1.5 5.6.6 2 .8 4 1.3 6.3.3 1.4 1 2.4 1.9 2.4 1.1 0 1.4-1.4 1.7-3 .3-1.6.6-3.5 2.6-3.5s2.3 1.9 2.6 3.5c.3 1.6.6 3 1.7 3 .9 0 1.6-1 1.9-2.4.5-2.3.7-4.3 1.3-6.3.6-2 1.5-3.3 1.5-5.6C21 4.8 19.2 3 17 3c-1.9 0-2.9 1-5 1S8.9 3 7 3Z"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
    note: '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'
  };
  const icon = (n, s = 16) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  const GOOGLE_G = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

  /* ---------------- İsim havuzu ---------------- */
  const NAMES = {
    K: ['Ayşe', 'Fatma', 'Zeynep', 'Elif', 'Merve', 'Esra', 'Büşra', 'Derya', 'Gamze', 'Seda', 'Ece', 'İrem', 'Melis', 'Dilara', 'Ceren', 'Selin', 'Nazlı', 'Gizem', 'Hande', 'Sibel', 'Özlem', 'Tuba', 'Pınar', 'Deniz', 'Nur', 'Aslı', 'Burcu', 'Ebru', 'Yasemin', 'Hilal', 'Defne', 'Ela', 'Azra', 'Duru', 'Leyla', 'Sevgi', 'Gülşen', 'Nermin', 'Hatice', 'Emine'],
    E: ['Mehmet', 'Mustafa', 'Ahmet', 'Ali', 'Hüseyin', 'Hasan', 'İbrahim', 'Murat', 'Emre', 'Burak', 'Can', 'Kerem', 'Onur', 'Serkan', 'Volkan', 'Oğuz', 'Barış', 'Cem', 'Tolga', 'Umut', 'Kaan', 'Arda', 'Efe', 'Yusuf', 'Eren', 'Selim', 'Kemal', 'Levent', 'Sinan', 'Tuncay', 'Ömer', 'Batuhan', 'Alp', 'Deniz', 'Erkan', 'Gökhan', 'Halil', 'Orhan', 'Rıza', 'Yiğit'],
    S: ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Yıldırım', 'Öztürk', 'Aydın', 'Özdemir', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özkan', 'Şimşek', 'Polat', 'Korkmaz', 'Erdoğan', 'Aksoy', 'Güneş', 'Tekin', 'Karaca', 'Acar', 'Ünal', 'Bulut', 'Turan', 'Uçar', 'Ekinci', 'Sarı', 'Taş', 'Bozkurt', 'Eren', 'Gürsoy', 'Tunç', 'Akın']
  };

  /* ---------------- Veri deposu ---------------- */
  const tr = id => C.treatments.find(t => t.id === id);
  const billedOf = p => !p.visits || !p.done ? 0 : p.done >= p.visits ? p.price : Math.round(p.price / p.visits / 50) * 50 * p.done;

  function seed() {
    const r = rng(hash(C.key) ^ 20261202);
    const int = (a, b) => a + Math.floor(r() * (b - a + 1));
    const pick = a => a[Math.floor(r() * a.length)];
    const d = { v: C.version, users: C.staff.map(s => Object.assign({ active: true }, s)), patients: [], appts: [], procs: [], pays: [], exps: [], images: [], scales: [] };
    const T0 = new Date(); T0.setHours(0, 0, 0, 0);
    const t0 = ymd(T0);
    const nowM = new Date().getHours() * 60 + new Date().getMinutes();
    const busy = new Set();
    const userById = id => d.users.find(u => u.id === id);
    const provs = d.users.filter(u => u.provider);

    function slotFor(prov, date, t) {
      const o = C.open[date.getDay()]; if (!o) return null;
      if (prov.workDays && !prov.workDays.includes(date.getDay())) return null;
      const n = (o[1] - o[0]) * 60 / C.slotMin;
      for (let k = 0; k < 8; k++) {
        const i = int(0, n - (t.slots || 1));
        let ok = true;
        for (let j = 0; j < (t.slots || 1); j++) if (busy.has(prov.id + ymd(date) + (i + j))) ok = false;
        if (ok) {
          for (let j = 0; j < (t.slots || 1); j++) busy.add(prov.id + ymd(date) + (i + j));
          return fromMin(o[0] * 60 + i * C.slotMin);
        }
      }
      return null;
    }
    function place(prov, date, t) {
      for (let k = 0; k < 40; k++) { const dd = addDays(date, k); const tm = slotFor(prov, dd, t); if (tm) return [dd, tm]; }
      return null;
    }
    function status(date, time) {
      const ds = ymd(date);
      if (ds < t0) return 'done'; if (ds > t0) return 'planned';
      return toMin(time) + 40 <= nowM ? 'done' : 'planned';
    }
    function chooseProv(t) {
      const ids = (C.providerMap && C.providerMap[t.id]) || provs.map(p => p.id);
      return userById(pick(ids)) || provs[0];
    }
    const methods = ['Kredi kartı', 'Kredi kartı', 'Kredi kartı', 'Nakit', 'Havale'];

    function story(p, start, plan, fixed) {
      let cursor = start;
      const owes = !fixed && r() < 0.1;
      let lastPay = null;
      plan.forEach(item => {
        const t = tr(item.t); if (!t) return;
        const prov = item.prov ? userById(item.prov) : chooseProv(t);
        const visits = item.visits || (t.visitsRange ? int(t.visitsRange[0], t.visitsRange[1]) : t.visits);
        const price = t.perVisit ? t.price * visits : t.price;
        const proc = { id: 'r' + (d.procs.length + 1), patientId: p.id, t: t.id, tooth: item.tooth || null, prov: prov.id, price, visits, done: 0, status: 'planned', created: ymd(cursor), doneAt: null, note: '' };
        d.procs.push(proc);
        let guard = 0;
        for (let v = 0; v < visits && guard < visits + 4; v++, guard++) {
          const target = item.days ? addDays(T0, item.days[v]) : cursor;
          if (ymd(target) > ymd(addDays(T0, 45))) break;
          const pl = place(prov, target, t); if (!pl) break;
          const [dd, tm] = pl;
          let st = status(dd, tm);
          if (st === 'done' && !fixed && r() < 0.05) st = 'cancelled';
          const a = { id: 'a' + (d.appts.length + 1), patientId: p.id, prov: prov.id, t: t.id, procId: proc.id, date: ymd(dd), time: tm, status: st, note: '', by: 'seed' };
          d.appts.push(a);
          if (st === 'cancelled') { cursor = addDays(dd, int(2, 6)); v--; continue; }
          if (st === 'done') {
            proc.done++;
            proc.doneAt = a.date;
            const per = Math.round(price / visits / 50) * 50;
            const amt = proc.done === visits ? price - per * (visits - 1) : per;
            const pay = { id: 'y' + (d.pays.length + 1), patientId: p.id, procId: proc.id, amount: amt, date: a.date, method: pick(methods), by: 'u4' };
            d.pays.push(pay); lastPay = pay;
            const img = C.imageOn && C.imageOn[t.id];
            if (img && proc.done === 1) d.images.push({ id: 'g' + (d.images.length + 1), patientId: p.id, kind: img, date: a.date, tooth: img === 'Periapikal' ? proc.tooth : null, seed: int(1, 99999), note: '' });
            if (C.features.scales && (t.id === 'ilk' || (t.perVisit && proc.done % 4 === 0))) {
              const prev = d.scales.filter(s => s.patientId === p.id).pop();
              const phq = prev ? Math.max(1, prev.phq - int(0, 3)) : int(7, 21);
              const gad = prev ? Math.max(1, prev.gad - int(0, 3)) : int(6, 19);
              d.scales.push({ id: 's' + (d.scales.length + 1), patientId: p.id, date: a.date, phq, gad });
            }
            if (C.sessionNotes && t.perVisit) a.note = pick(C.sessionNotes);
          }
          cursor = addDays(dd, t.interval ? t.interval + int(-1, 3) : int(2, 9));
        }
        proc.status = proc.done >= visits ? 'done' : proc.done > 0 ? 'active' : 'planned';
        if (proc.status !== 'done') proc.doneAt = null;
      });
      if (owes && lastPay) d.pays.splice(d.pays.indexOf(lastPay), 1);
    }

    // Demo hasta
    const dp = Object.assign({ id: 'p0', no: 1000, account: true, google: false, notes: '', since: ymd(addDays(T0, C.demoPlan[0].days[0])) }, C.demoPatient);
    d.patients.push(dp);
    const phones = new Set([dp.phone]);
    story(dp, addDays(T0, C.demoPlan[0].days[0]), C.demoPlan, true);
    // Son ödenmemiş seans: demo hastada bakiye görünsün
    const dPays = d.pays.filter(x => x.patientId === 'p0');
    if (dPays.length) d.pays.splice(d.pays.indexOf(dPays[dPays.length - 1]), 1);

    const pre = ['530', '531', '532', '533', '535', '536', '537', '538', '539', '541', '542', '543', '544', '545', '505', '506', '507', '551', '552', '553', '554', '555'];
    const N = C.seedPatients || 200;
    for (let i = 1; i <= N; i++) {
      const g = r() < 0.55 ? 'K' : 'E';
      const name = pick(NAMES[g]), surname = pick(NAMES.S);
      const ar = C.ageRange || [16, 79];
      const ag = C.childShare && r() < C.childShare ? int(4, 12) : int(ar[0], ar[1]);
      let ph; do { ph = pick(pre) + String(int(1000000, 9999999)); } while (phones.has(ph)); phones.add(ph);
      const acc = r() < 0.32;
      const start = i > N - 28 ? addDays(T0, int(0, 18)) : addDays(T0, -int(1, C.spreadDays || 450));
      const p = {
        id: 'p' + i, no: 1000 + i, name, surname, gender: g,
        birth: `${T0.getFullYear() - ag}-${pad(int(1, 12))}-${pad(int(1, 28))}`,
        phone: ph, email: acc || r() < 0.3 ? `${slug(name)}.${slug(surname)}${int(1, 99)}@${pick(['gmail.com', 'gmail.com', 'hotmail.com', 'outlook.com', 'icloud.com'])}` : '',
        password: acc ? 'hasta123' : '', account: acc, google: false,
        allergies: pick(['Yok', 'Yok', 'Yok', 'Yok', 'Yok', 'Penisilin', 'Lateks', 'Aspirin']),
        chronic: pick(['Yok', 'Yok', 'Yok', 'Yok', 'Hipertansiyon', 'Diyabet (Tip 2)', 'Astım', 'Tiroid']),
        notes: '', since: ymd(start)
      };
      d.patients.push(p);
      story(p, start, C.planPicker(r, ag), false);
    }

    // Giderler: son 12 ay ve bu ay
    const rev = {}, lab = {};
    d.pays.forEach(p => { const k = p.date.slice(0, 7); rev[k] = (rev[k] || 0) + p.amount; });
    d.procs.forEach(p => { const t = tr(p.t); if (t.lab && p.done > 0) { const a = d.appts.find(x => x.procId === p.id && x.status === 'done'); const k = a.date.slice(0, 7); lab[k] = (lab[k] || 0) + p.price * t.lab; } });
    const salaries = d.users.reduce((s, u) => s + (u.salary || 0), 0);
    for (let m = 12; m >= 0; m--) {
      const base = new Date(T0.getFullYear(), T0.getMonth() - m, 1);
      const key = ymd(base).slice(0, 7);
      const prevName = MONTHS[(base.getMonth() + 11) % 12], name = MONTHS[base.getMonth()];
      const add = (day, cat, amount, desc) => { const dt = new Date(base.getFullYear(), base.getMonth(), day); if (ymd(dt) <= t0) d.exps.push({ id: 'e' + (d.exps.length + 1), date: ymd(dt), cat, amount: Math.round(amount / 10) * 10, desc }); };
      C.fixedCosts.forEach(([cat, amt], i) => add(2 + i * 3, cat, cat === 'Kira' ? amt : amt * (0.9 + r() * 0.2), cat === 'Kira' ? `${name} kirası` : cat === 'Faturalar' ? 'Elektrik, su, doğalgaz, internet' : cat === 'Reklam' ? 'Harita ve arama reklamları' : cat === 'Muhasebe' ? 'Mali müşavir' : 'Randevu ve muhasebe yazılımı'));
      add(1, 'Maaşlar', salaries, `${prevName} maaşları`);
      add(15, 'SGK ve vergi', salaries * 0.235, `${prevName} SGK ve stopaj`);
      const mr = (rev[key] || 0) * (C.materialRate || 0.05);
      if (mr) { add(6, 'Malzeme', mr * 0.45, pick(C.materialItems)); add(19, 'Malzeme', mr * 0.55, pick(C.materialItems)); }
      if (lab[key]) { add(12, 'Laboratuvar', lab[key] * 0.5, C.labItem); add(27, 'Laboratuvar', lab[key] * 0.5, C.labItem); }
      if (r() < 0.35) add(int(8, 26), 'Bakım ve onarım', int(3000, 16000), pick(['Ünit bakımı', 'Kompresör servisi', 'Klima bakımı', 'Otoklav servisi']));
    }
    d.exps.sort((a, b) => a.date < b.date ? -1 : 1);
    return d;
  }

  const DB = {
    k: C.key + ':db',
    d: null,
    load() {
      try { this.d = JSON.parse(localStorage.getItem(this.k)); } catch (e) { this.d = null; }
      if (!this.d || this.d.v !== C.version) { this.d = seed(); this.save(); }
      return this.d;
    },
    save() {
      try { localStorage.setItem(this.k, JSON.stringify(this.d)); }
      catch (e) { toast('Tarayıcı depolama alanı doldu. Büyük görüntüleri silip tekrar deneyin', 'neg'); }
    },
    all(c) { return this.d[c]; },
    get(c, id) { return this.d[c].find(x => x.id === id); },
    add(c, o) { o.id = o.id || uid(c[0]); this.d[c].push(o); this.save(); return o; },
    set(c, id, patch) { const o = this.get(c, id); if (o) Object.assign(o, patch); this.save(); return o; },
    del(c, id) { this.d[c] = this.d[c].filter(x => x.id !== id); this.save(); },
    reset() { localStorage.removeItem(this.k); localStorage.removeItem(C.key + ':session'); }
  };

  /* ---------------- Sorgular ---------------- */
  const Q = {
    providers: () => DB.all('users').filter(u => u.provider && u.active !== false),
    user: id => DB.get('users', id),
    patient: id => DB.get('patients', id),
    provName: id => { const u = DB.get('users', id); return u ? `${u.title ? u.title + ' ' : ''}${u.name} ${u.surname}` : '—'; },
    pName: p => p ? `${p.name} ${p.surname}` : '—',
    apptsOf: pid => DB.all('appts').filter(a => a.patientId === pid).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1)),
    upcoming: pid => Q.apptsOf(pid).filter(a => a.status === 'planned' && (a.date > today() || (a.date === today()))),
    procsOf: pid => DB.all('procs').filter(p => p.patientId === pid),
    paysOf: pid => DB.all('pays').filter(p => p.patientId === pid).sort((a, b) => a.date < b.date ? 1 : -1),
    imagesOf: pid => DB.all('images').filter(p => p.patientId === pid).sort((a, b) => a.date < b.date ? 1 : -1),
    balance(pid) {
      const billed = Q.procsOf(pid).reduce((s, p) => s + billedOf(p), 0);
      const paid = Q.paysOf(pid).reduce((s, p) => s + p.amount, 0);
      const total = Q.procsOf(pid).reduce((s, p) => s + p.price, 0);
      return { billed: Math.round(billed), paid, due: Math.max(0, Math.round(billed - paid)), total };
    },
    lastVisit: pid => { const a = Q.apptsOf(pid).filter(x => x.status === 'done'); return a.length ? a[a.length - 1].date : null; },
    nextVisit: pid => Q.upcoming(pid)[0] || null,
    byPhone: ph => DB.all('patients').find(p => p.phone === normPhone(ph)),
    byEmail: em => { const e = String(em || '').trim().toLowerCase(); return e ? DB.all('patients').find(p => (p.email || '').toLowerCase() === e) : null; },
    staffByEmail: em => { const e = String(em || '').trim().toLowerCase(); return DB.all('users').find(u => u.email.toLowerCase() === e); },
    monthSum(coll, key) { return DB.all(coll).filter(x => x.date.startsWith(key)).reduce((s, x) => s + x.amount, 0); }
  };

  /* ---------------- Randevu saatleri ---------------- */
  function freeSlots(provId, date, tId, ignoreId) {
    const d = parse(date), o = C.open[d.getDay()];
    const prov = DB.get('users', provId), t = tr(tId) || { slots: 1 };
    if (!o || !prov || (prov.workDays && !prov.workDays.includes(d.getDay()))) return [];
    const taken = new Set();
    DB.all('appts').forEach(a => {
      if (a.prov !== provId || a.date !== date || a.status === 'cancelled' || a.id === ignoreId) return;
      const at = tr(a.t) || { slots: 1 };
      for (let j = 0; j < (at.slots || 1); j++) taken.add(toMin(a.time) + j * C.slotMin);
    });
    const out = [];
    const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
    for (let m = o[0] * 60; m + (t.slots || 1) * C.slotMin <= o[1] * 60; m += C.slotMin) {
      if (date === today() && m < nowM + 60) continue;
      let ok = true;
      for (let j = 0; j < (t.slots || 1); j++) if (taken.has(m + j * C.slotMin)) ok = false;
      if (ok) out.push(fromMin(m));
    }
    return out;
  }
  function nextFree(provId, tId) {
    for (let k = 0; k < 30; k++) {
      const ds = ymd(addDays(new Date(), k));
      const s = freeSlots(provId, ds, tId);
      if (s.length) return { date: ds, time: s[0] };
    }
    return null;
  }
  function canDo(provId, tId) {
    const m = C.providerMap && C.providerMap[tId];
    return !m || m.includes(provId);
  }

  /* Bir randevu tamamlandı: işlem ilerlemesi ve ödeme */
  function completeAppt(a, payNow, method) {
    if (a.status === 'done') return;
    DB.set('appts', a.id, { status: 'done' });
    const p = a.procId && DB.get('procs', a.procId);
    if (p) {
      p.done = Math.min(p.visits, p.done + 1);
      p.status = p.done >= p.visits ? 'done' : 'active';
      if (p.status === 'done') p.doneAt = a.date;
      if (payNow) {
        const per = Math.round(p.price / p.visits / 50) * 50;
        const amt = p.done === p.visits ? p.price - per * (p.visits - 1) : per;
        DB.add('pays', { patientId: a.patientId, procId: p.id, amount: amt, date: today(), method: method || 'Kredi kartı', by: (Auth.get() || {}).id });
      }
      DB.save();
    }
  }

  /* ---------------- Oturum ---------------- */
  const Auth = {
    k: C.key + ':session',
    get() { try { return JSON.parse(localStorage.getItem(this.k)); } catch (e) { return null; } },
    set(s) { localStorage.setItem(this.k, JSON.stringify(s)); },
    out() { localStorage.removeItem(this.k); location.href = 'giris.html'; },
    user() { const s = this.get(); if (!s) return null; return s.role === 'patient' ? DB.get('patients', s.id) : DB.get('users', s.id); },
    home(role) { return role === 'patient' ? 'hasta.html' : role === 'owner' ? 'doktor.html' : 'personel.html'; },
    require(roles) {
      const s = this.get();
      const u = s && this.user();
      if (!s || !u || !roles.includes(s.role)) { location.replace('giris.html?rol=' + (roles[0] === 'patient' ? 'hasta' : roles[0] === 'owner' ? 'hekim' : 'personel')); return null; }
      return u;
    }
  };

  /* ---------------- Arayüz ---------------- */
  function toast(msg, kind) {
    let box = $('#toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' toast-' + kind : '');
    el.innerHTML = (kind === 'neg' ? icon('alert') : icon('check')) + `<span>${esc(msg)}</span>`;
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 250); }, 3600);
  }

  function modal({ title, body, wide, foot, onMount }) {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal${wide ? ' modal-wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-h"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Kapat">${icon('x', 18)}</button></div>
      <div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div>`;
    document.body.appendChild(bg);
    document.body.classList.add('locked');
    requestAnimationFrame(() => bg.classList.add('in'));
    const close = () => { bg.classList.remove('in'); document.body.classList.remove('locked'); setTimeout(() => bg.remove(), 200); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    bg.addEventListener('mousedown', e => { if (e.target === bg) close(); });
    $$('[data-close]', bg).forEach(b => b.addEventListener('click', close));
    const m = $('.modal', bg);
    if (onMount) onMount(m, close);
    const f = $('input, select, textarea', m); if (f && !('ontouchstart' in window)) setTimeout(() => f.focus(), 60);
    return { el: m, close };
  }

  function confirmBox(text, { ok = 'Onayla', danger = false, title = 'Emin misiniz?' } = {}) {
    return new Promise(res => {
      let done = false;
      const m = modal({
        title, body: `<p class="sec">${esc(text)}</p>`,
        foot: `<button class="btn btn-quiet" data-close>Vazgeç</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${esc(ok)}</button>`,
        onMount(el, close) { $('[data-ok]', el).addEventListener('click', () => { done = true; close(); res(true); }); }
      });
      const obs = new MutationObserver(() => { if (!document.body.contains(m.el)) { obs.disconnect(); if (!done) res(false); } });
      obs.observe(document.body, { childList: true });
    });
  }

  const formData = form => { const o = {}; new FormData(form).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; }); return o; };

  const STATUS = {
    planned: ['Planlandı', 'tag-plan'], done: ['Tamamlandı', 'tag-ok'], cancelled: ['İptal', 'tag-cancel'],
    active: ['Devam ediyor', 'tag-plan'], noshow: ['Gelmedi', 'tag-warn']
  };
  const tag = st => { const s = STATUS[st] || [st, '']; return `<span class="tag ${s[1]}">${s[0]}</span>`; };
  const toothTag = n => n ? `<span class="fdi" title="FDI diş numarası">${n}</span>` : '';

  function downloadFile(name, content, type) {
    const blob = new Blob([content], { type });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csv(rows) { return '﻿' + rows.map(r => r.map(c => `"${String(c == null ? '' : c).replace(/"/g, '""')}"`).join(';')).join('\r\n'); }
  function ics(a) {
    const t = tr(a.t), d = a.date.replace(/-/g, ''), s = a.time.replace(':', '') + '00';
    const end = fromMin(toMin(a.time) + (t.slots || 1) * C.slotMin).replace(':', '') + '00';
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + C.name + '//TR', 'BEGIN:VEVENT', `UID:${a.id}@${C.key}`, `DTSTART:${d}T${s}`, `DTEND:${d}T${end}`,
      `SUMMARY:${C.name} · ${t.name}`, `LOCATION:${C.address}, ${C.district}`, `DESCRIPTION:${Q.provName(a.prov)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }

  /* ---------------- Röntgen çizimi ---------------- */
  const XR = (function () {
    const W = 600, H = 300, CX = 300;
    const widths = [22, 19, 23, 23, 23, 33, 31, 28];
    const chU = [27, 25, 27, 23, 22, 22, 21, 20], rhU = [44, 40, 56, 42, 42, 36, 34, 28];
    const chL = [22, 21, 24, 22, 22, 22, 21, 20], rhL = [38, 38, 50, 44, 44, 40, 38, 32];
    const occ = x => { const u = (x - CX) / 235; return 152 - 28 * u * u; };
    const slope = x => -2 * 28 * (x - CX) / (235 * 235);
    const teeth = [];
    [-1, 1].forEach(side => {
      let off = 1;
      widths.forEach((w, i) => {
        const x = CX + side * (off + w / 2);
        off += w + 1.6;
        const a = Math.atan(slope(x)) * 180 / Math.PI;
        teeth.push({ fdi: (side < 0 ? 10 : 20) + i + 1, i, x, y: occ(x) - 3, a, w, ch: chU[i], rh: rhU[i], up: true });
        teeth.push({ fdi: (side < 0 ? 40 : 30) + i + 1, i, x, y: occ(x) + 3, a, w: w * (i < 2 ? 0.82 : i < 5 ? 0.96 : 1.04), ch: chL[i], rh: rhL[i], up: false });
      });
    });
    const f = n => n.toFixed(1);
    function body(w, ch, rh, roots) {
      const h = w / 2, c = -ch;
      let d = `M${f(-h * 0.9)},${f(c)} C${f(-h * 1.04)},${f(c * 0.55)} ${f(-h)},-3 ${f(-h * 0.68)},-1 Q0,2.5 ${f(h * 0.68)},-1 C${f(h)},-3 ${f(h * 1.04)},${f(c * 0.55)} ${f(h * 0.9)},${f(c)}`;
      if (roots === 1) d += ` C${f(h * 0.78)},${f(c - rh * 0.55)} ${f(h * 0.3)},${f(c - rh)} 0,${f(c - rh)} C${f(-h * 0.3)},${f(c - rh)} ${f(-h * 0.78)},${f(c - rh * 0.55)} ${f(-h * 0.9)},${f(c)}Z`;
      else d += ` C${f(h * 0.92)},${f(c - rh * 0.5)} ${f(h * 0.62)},${f(c - rh)} ${f(h * 0.4)},${f(c - rh)} C${f(h * 0.2)},${f(c - rh)} ${f(h * 0.2)},${f(c - rh * 0.42)} 0,${f(c - rh * 0.3)} C${f(-h * 0.2)},${f(c - rh * 0.42)} ${f(-h * 0.2)},${f(c - rh)} ${f(-h * 0.4)},${f(c - rh)} C${f(-h * 0.62)},${f(c - rh)} ${f(-h * 0.92)},${f(c - rh * 0.5)} ${f(-h * 0.9)},${f(c)}Z`;
      return d;
    }
    function crown(w, ch, k = 1) {
      const h = w / 2 * k, c = -ch * k;
      return `M${f(-h * 0.94)},${f(c * 0.82)} C${f(-h * 1.04)},${f(c * 0.45)} ${f(-h)},-3 ${f(-h * 0.68)},-1 Q0,2.5 ${f(h * 0.68)},-1 C${f(h)},-3 ${f(h * 1.04)},${f(c * 0.45)} ${f(h * 0.94)},${f(c * 0.82)} Q0,${f(c * 0.7)} ${f(-h * 0.94)},${f(c * 0.82)}Z`;
    }
    function canals(w, ch, rh, roots) {
      const h = w / 2, c = -ch;
      return roots === 1 ? `M0,${f(c * 0.8)} Q${f(h * 0.05)},${f(c - rh * 0.5)} 0,${f(c - rh + 4)}`
        : `M${f(-h * 0.15)},${f(c * 0.85)} Q${f(-h * 0.3)},${f(c - rh * 0.5)} ${f(-h * 0.4)},${f(c - rh + 4)} M${f(h * 0.15)},${f(c * 0.85)} Q${f(h * 0.3)},${f(c - rh * 0.5)} ${f(h * 0.4)},${f(c - rh + 4)}`;
    }
    function drawTooth(t, st) {
      if (st === 'missing') return '';
      const roots = t.i >= 5 ? 2 : 1;
      const tf = `translate(${f(t.x)},${f(t.y)}) rotate(${f(t.a)})${t.up ? '' : ' scale(1,-1)'}`;
      let g = `<g transform="${tf}">`;
      if (st === 'implant') {
        const h = t.w / 2, c = -t.ch, len = t.rh * 0.92;
        let th = '';
        for (let y = c - 4; y > c - len + 2; y -= 4) th += `M${f(-h * 0.26)},${f(y)} L${f(h * 0.26)},${f(y - 1.4)} `;
        g += `<path d="M${f(-h * 0.24)},${f(c)} L${f(-h * 0.2)},${f(c - len)} Q0,${f(c - len - 3)} ${f(h * 0.2)},${f(c - len)} L${f(h * 0.24)},${f(c)}Z" class="xr-metal"/>`;
        g += `<path d="${th}" class="xr-thread"/>`;
        g += `<path d="${crown(t.w, t.ch, 1.04)}" class="xr-metal-soft"/></g>`;
        return g;
      }
      g += `<path d="${body(t.w, t.ch, t.rh, roots)}" class="xr-dentin"/>`;
      g += `<path d="${crown(t.w, t.ch)}" class="xr-enamel"/>`;
      if (st === 'canal' || st === 'crown-canal') g += `<path d="${canals(t.w, t.ch, t.rh, roots)}" class="xr-gp"/>`;
      else g += `<ellipse cx="0" cy="${f(-t.ch * 0.72)}" rx="${f(t.w * 0.16)}" ry="${f(t.ch * 0.16)}" class="xr-pulp"/><path d="${canals(t.w, t.ch, t.rh, roots)}" class="xr-canal"/>`;
      if (st === 'filling' || st === 'canal') g += `<path d="M${f(-t.w * 0.22)},${f(-2)} Q0,${f(-t.ch * 0.55)} ${f(t.w * 0.24)},${f(-2)}Z" class="xr-metal"/>`;
      if (st === 'crown' || st === 'crown-canal') g += `<path d="${crown(t.w, t.ch, 1.06)}" class="xr-metal-soft"/>`;
      if (st === 'caries') g += `<ellipse cx="${f(t.w * 0.22)}" cy="${f(-t.ch * 0.3)}" rx="${f(t.w * 0.13)}" ry="${f(t.ch * 0.14)}" class="xr-caries"/>`;
      return g + '</g>';
    }
    function baseState(seed) {
      const r = rng(seed), s = {};
      const post = [16, 17, 26, 27, 36, 37, 46, 47, 15, 25, 35, 45];
      const n = Math.floor(r() * 4);
      for (let i = 0; i < n; i++) s[post[Math.floor(r() * post.length)]] = 'filling';
      if (r() < 0.55) s[[18, 28, 38, 48][Math.floor(r() * 4)]] = 'missing';
      if (r() < 0.35) s[[18, 28, 38, 48][Math.floor(r() * 4)]] = 'missing';
      return s;
    }
    function stateFor(patientId, date, seed) {
      const s = baseState(seed || hash(patientId));
      DB.all('procs').filter(p => p.patientId === patientId && p.tooth).forEach(p => {
        const t = tr(p.t); if (!t || !t.xray) return;
        const [before, after] = t.xray;
        const started = p.created <= date;
        const finished = p.status === 'done' && p.doneAt && p.doneAt <= date;
        const firstDone = DB.all('appts').some(a => a.procId === p.id && a.status === 'done' && a.date <= date);
        let v = null;
        if (finished || (t.id === 'implant' && firstDone)) v = after;
        else if (started) v = before;
        if (t.id === 'kanal' && firstDone && !finished) v = 'canal';
        if (v === 'crown' && s[p.tooth] === 'canal') v = 'crown-canal';
        if (v) s[p.tooth] = v;
      });
      return s;
    }
    function svg({ state = {}, view = 'pan', tooth = null, labels = false, highlight = [], date = '', code = '', seed = 7, fit = 'slice' } = {}) {
      let vb = [0, 0, W, H];
      const tt = teeth.find(t => t.fdi === tooth);
      if (view === 'peri' && tt) vb = tt.up ? [tt.x - 52, tt.y - 112, 104, 132] : [tt.x - 52, tt.y - 22, 104, 132];
      if (view === 'bite' && tt) vb = [tt.x - 78, tt.y - 52, 156, 104];
      const id = 'x' + Math.floor(Math.random() * 1e8);
      const k = vb[2] / W;
      const r = rng(seed);
      const hi = new Set(highlight);
      let s = `<svg class="xr-svg" viewBox="${vb.map(f).join(' ')}" preserveAspectRatio="xMidYMid ${fit}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${view === 'pan' ? 'Panoramik' : view === 'peri' ? 'Periapikal' : 'Bitewing'} röntgen">
      <defs>
        <radialGradient id="${id}v" cx="50%" cy="52%" r="62%"><stop offset="0" stop-color="#22272c"/><stop offset=".62" stop-color="#121518"/><stop offset="1" stop-color="#050607"/></radialGradient>
        <filter id="${id}b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f(9 * Math.max(k, 0.35))}"/></filter>
        <filter id="${id}s"><feGaussianBlur stdDeviation="${f(0.7 * Math.max(k, 0.4))}"/></filter>
        <filter id="${id}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${f(1.1 / Math.max(k, 0.3))}" numOctaves="2" seed="${seed % 97}"/><feColorMatrix values="0 0 0 0 .8  0 0 0 0 .82  0 0 0 0 .84  0 0 0 .9 0"/></filter>
      </defs>
      <rect x="${f(vb[0])}" y="${f(vb[1])}" width="${f(vb[2])}" height="${f(vb[3])}" fill="url(#${id}v)"/>
      <g filter="url(#${id}b)" class="xr-bone">
        <path d="M70,196 Q300,340 530,196" stroke-width="74" opacity=".34"/>
        <path d="M58,214 L78,52 M542,214 L522,52" stroke-width="46" opacity=".2"/>
        <path d="M82,100 Q300,36 518,100" stroke-width="72" opacity=".3"/>
        <ellipse cx="172" cy="58" rx="62" ry="24" fill="#000" stroke="none" opacity=".5"/>
        <ellipse cx="428" cy="58" rx="62" ry="24" fill="#000" stroke="none" opacity=".5"/>
        <ellipse cx="300" cy="44" rx="42" ry="20" fill="#000" stroke="none" opacity=".45"/>
        <path d="M60,150 Q300,${f(148 + r() * 4)} 540,150" stroke="#000" stroke-width="12" opacity=".5"/>
      </g>
      <path d="M112,84 Q300,58 488,84" stroke="#c9ced3" stroke-width="2.4" fill="none" opacity=".22" filter="url(#${id}s)"/>
      <path d="M96,238 Q300,292 504,238" stroke="#000" stroke-width="5" fill="none" opacity=".35" filter="url(#${id}s)"/>
      <g filter="url(#${id}s)">${teeth.map(t => drawTooth(t, state[t.fdi])).join('')}</g>
      <rect x="${f(vb[0])}" y="${f(vb[1])}" width="${f(vb[2])}" height="${f(vb[3])}" filter="url(#${id}n)" opacity=".07"/>`;
      if (labels) {
        const fs = f(Math.max(8.5 * k, 3.4));
        teeth.forEach(t => {
          const ly = t.up ? 25 : 288;
          if (view !== 'pan' && (t.x < vb[0] || t.x > vb[0] + vb[2])) return;
          const on = hi.has(t.fdi);
          const yy = view === 'pan' ? ly : (t.up ? t.y - t.ch - t.rh - 6 : t.y + t.ch + t.rh + 10);
          s += `<text x="${f(t.x)}" y="${f(yy)}" text-anchor="middle" class="xr-label${on ? ' on' : ''}" font-size="${fs}">${t.fdi}</text>`;
        });
      }
      highlight.forEach(n => {
        const t = teeth.find(x => x.fdi === n); if (!t) return;
        const top = t.up ? t.y - t.ch - t.rh - 3 : t.y - 3, h = t.ch + t.rh + 8;
        s += `<rect x="${f(t.x - t.w / 2 - 3)}" y="${f(top)}" width="${f(t.w + 6)}" height="${f(h)}" rx="${f(t.w / 2)}" class="xr-ring"/>`;
      });
      if (view === 'pan') {
        s += `<text x="16" y="290" class="xr-meta">R</text><text x="584" y="290" text-anchor="end" class="xr-meta">L</text>`;
        if (date || code) s += `<text x="584" y="11" text-anchor="end" class="xr-meta">${esc(code)}${code && date ? '  ' : ''}${esc(date)}</text>`;
      }
      return s + '</svg>';
    }
    return { svg, stateFor, teeth };
  })();

  function xrayFor(img, opts = {}) {
    if (img.src) return `<img class="xr-img" src="${img.src}" alt="${esc(img.kind)} görüntü">`;
    const p = Q.patient(img.patientId);
    const state = XR.stateFor(img.patientId, img.date, hash(img.patientId));
    const view = img.kind === 'Periapikal' ? 'peri' : img.kind === 'Bitewing' ? 'bite' : 'pan';
    return XR.svg(Object.assign({ state, view, tooth: img.tooth, seed: img.seed, date: fmtDate(img.date), code: p ? '#' + p.no : '' }, opts));
  }

  /* Diş şeması (odontogram) */
  function odontogram(pid, { pick = false, selected = null } = {}) {
    const procs = Q.procsOf(pid).filter(p => p.tooth);
    const st = XR.stateFor(pid, '9999-12-31', hash(pid));
    const rowU = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
    const rowL = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
    const cell = n => {
      const ps = procs.filter(p => p.tooth === n);
      const planned = ps.some(p => p.status !== 'done');
      const done = ps.some(p => p.status === 'done');
      const s = st[n];
      const cls = ['odo-t', planned ? 'is-plan' : '', done ? 'is-done' : '', s === 'missing' ? 'is-missing' : '', selected === n ? 'is-sel' : ''].join(' ');
      const tip = ps.map(p => `${tr(p.t).name} · ${STATUS[p.status][0]}`).join('\n') || (s === 'missing' ? 'Eksik' : s === 'filling' ? 'Eski dolgu' : '');
      const m = n % 10;
      const shape = m >= 6 ? 'M5 5c0-1.7 1.3-3 3-3h8c1.7 0 3 1.3 3 3v6c0 2-1 3-1.5 5l-1 5H14l-1-4h-2l-1 4H7.5l-1-5C6 14 5 13 5 11Z'
        : m >= 4 ? 'M7 5c0-1.7 1.3-3 3-3h4c1.7 0 3 1.3 3 3v6c0 2-.8 3-1.3 5L14.5 22h-5L8.3 16C7.8 14 7 13 7 11Z'
          : 'M8 4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v7c0 2-.6 3-1 5l-1.2 6h-3.6L9 16c-.4-2-1-3-1-5Z';
      return `<${pick ? 'button type="button"' : 'div'} class="${cls}" data-tooth="${n}" title="${esc(n + (tip ? '\n' + tip : ''))}">
        <svg viewBox="0 0 24 24" class="odo-g ${n > 30 ? 'flip' : ''}"><path d="${shape}"/>${s === 'filling' || s === 'canal' ? '<circle cx="12" cy="7" r="2.2" class="odo-f"/>' : ''}${s === 'crown' || s === 'crown-canal' || s === 'implant' ? '<path d="M6 3h12v6H6Z" class="odo-f"/>' : ''}</svg>
        <span class="mono">${n}</span></${pick ? 'button' : 'div'}>`;
    };
    return `<div class="odo"><div class="odo-row">${rowU.map(cell).join('')}</div><div class="odo-row">${rowL.map(cell).join('')}</div></div>
      <div class="odo-legend"><span><i class="lg lg-plan"></i>Planlanan</span><span><i class="lg lg-done"></i>Tamamlanan</span><span><i class="lg lg-miss"></i>Eksik</span></div>`;
  }

  /* ---------------- Grafikler ---------------- */
  function niceMax(v) { if (v <= 0) return 4; const e = Math.pow(10, Math.floor(Math.log10(v / 4))); const n = v / 4 / e; const s = n <= 1 ? 1 : n <= 1.5 ? 1.5 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 3 ? 3 : n <= 4 ? 4 : n <= 5 ? 5 : n <= 6 ? 6 : n <= 8 ? 8 : 10; return s * e * 4; }
  function smooth(pts) {
    if (pts.length < 2) return '';
    let d = `M${f2(pts[0][0])},${f2(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${f2(c1[0])},${f2(c1[1])} ${f2(c2[0])},${f2(c2[1])} ${f2(p2[0])},${f2(p2[1])}`;
    }
    return d;
  }
  const f2 = n => n.toFixed(1);
  function lineChart(el, { labels, series, fmt = money, axis = short, height = 300, max: fixedMax, bands }) {
    let lastW = 0;
    const draw = () => {
      const W = Math.max(280, el.clientWidth); if (W === lastW) return; lastW = W;
      const H = height, pl = 48, pr = 12, pt = 12, pb = 28;
      const max = fixedMax || niceMax(Math.max(...series.flatMap(s => s.values)) * 1.05);
      const n = labels.length;
      const x = i => pl + (W - pl - pr) * (n === 1 ? 0.5 : i / (n - 1));
      const y = v => pt + (H - pt - pb) * (1 - v / max);
      let g = '';
      if (bands) bands.forEach(b => { g += `<rect x="${pl}" y="${f2(y(b[1]))}" width="${W - pl - pr}" height="${f2(y(b[0]) - y(b[1]))}" class="ch-band"/><text x="${W - pr - 4}" y="${f2(y(b[1]) + 12)}" text-anchor="end" class="ch-band-l">${b[2]}</text>`; });
      for (let k = 0; k <= 4; k++) { const v = max * k / 4; g += `<line x1="${pl}" x2="${W - pr}" y1="${f2(y(v))}" y2="${f2(y(v))}" class="ch-grid"/><text x="${pl - 8}" y="${f2(y(v) + 4)}" text-anchor="end" class="ch-l">${axis(v)}</text>`; }
      const step = Math.ceil(n / Math.floor((W - pl) / 52));
      labels.forEach((l, i) => { if (i % step === 0 || i === n - 1) g += `<text x="${f2(x(i))}" y="${H - 8}" text-anchor="middle" class="ch-l">${l}</text>`; });
      series.forEach(s => {
        const pts = s.values.map((v, i) => [x(i), y(v)]);
        if (s.accent && !s.noArea) g += `<path d="${smooth(pts)} L${f2(x(n - 1))},${f2(y(0))} L${f2(x(0))},${f2(y(0))}Z" class="ch-area"/>`;
        g += `<path d="${smooth(pts)}" class="ch-line ${s.accent ? 'acc' : ''} ${s.dash ? 'dash' : ''}"/>`;
        if (n < 20) pts.forEach(p => { g += `<circle cx="${f2(p[0])}" cy="${f2(p[1])}" r="2.5" class="ch-dot ${s.accent ? 'acc' : ''}"/>`; });
      });
      el.innerHTML = `<div class="ch-wrap"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" class="ch">${g}<line class="ch-cursor" y1="${pt}" y2="${H - pb}" x1="-10" x2="-10"/><rect x="${pl}" y="0" width="${W - pl - pr}" height="${H}" fill="transparent" class="ch-hit"/></svg><div class="ch-tip" hidden></div></div>`;
      const hit = $('.ch-hit', el), tip = $('.ch-tip', el), cur = $('.ch-cursor', el);
      hit.addEventListener('mousemove', e => {
        const rc = el.getBoundingClientRect(); const mx = e.clientX - rc.left;
        const i = Math.max(0, Math.min(n - 1, Math.round((mx - pl) / (W - pl - pr) * (n - 1))));
        cur.setAttribute('x1', x(i)); cur.setAttribute('x2', x(i));
        tip.hidden = false;
        tip.innerHTML = `<div class="ch-tip-h">${esc(s0(labels, i))}</div>` + series.map(s => `<div class="ch-tip-r"><i class="${s.accent ? 'acc' : ''}"></i>${esc(s.name)}<b class="num">${fmt(s.values[i])}</b></div>`).join('');
        const tx = Math.min(W - 180, Math.max(0, x(i) + 12));
        tip.style.transform = `translate(${tx}px, 8px)`;
      });
      hit.addEventListener('mouseleave', () => { tip.hidden = true; cur.setAttribute('x1', -10); cur.setAttribute('x2', -10); });
    };
    const s0 = (l, i) => (series.fullLabels || l)[i];
    draw();
    if (window.ResizeObserver) new ResizeObserver(draw).observe(el);
  }
  function rankList(items, fmt = money) {
    const max = Math.max(1, ...items.map(i => i.value));
    return `<div class="rank">${items.map((it, k) => `<div class="rank-r"><div class="rank-t"><span>${esc(it.label)}</span><span class="num">${fmt(it.value)}</span></div><div class="rank-bar"><i style="width:${(it.value / max * 100).toFixed(1)}%" class="${k === 0 ? 'acc' : ''}"></i></div></div>`).join('')}</div>`;
  }

  /* ---------------- Ortak üst menü ---------------- */
  function siteHeader(active) {
    const s = Auth.get();
    const links = C.nav || [['index.html#tedaviler', T.treatments], ['index.html#hekimler', T.providers], [T.wizardPage, T.wizard], ['index.html#iletisim', 'İletişim']];
    return `<header class="site-h"><div class="wrap site-h-in">
      <a class="logo" href="index.html" aria-label="${esc(C.name)} ana sayfa">${icon(C.logoIcon || 'tooth', 20)}<span>${esc(C.name)}</span></a>
      <nav class="site-nav" aria-label="Ana menü">${links.map(([h, l]) => `<a href="${h}"${active === h ? ' aria-current="page"' : ''}>${esc(l)}</a>`).join('')}</nav>
      <div class="site-act">
        ${s ? `<a class="link" href="${Auth.home(s.role)}">Panelim</a>` : `<a class="link" href="giris.html">Giriş yap</a>`}
        <a class="btn btn-primary btn-sm" href="randevu.html">Randevu al</a>
        <button class="icon-btn menu-btn" aria-label="Menüyü aç" aria-expanded="false">${icon('menu', 18)}</button>
      </div></div>
      <div class="site-drawer" hidden>${links.map(([h, l]) => `<a href="${h}">${esc(l)}</a>`).join('')}<a href="${s ? Auth.home(s.role) : 'giris.html'}">${s ? 'Panelim' : 'Giriş yap'}</a></div>
    </header>`;
  }
  function bindHeader(root = document) {
    const b = $('.menu-btn', root), dr = $('.site-drawer', root);
    if (b && dr) {
      b.addEventListener('click', () => { const open = dr.hidden; dr.hidden = !open; b.setAttribute('aria-expanded', open); });
      $$('a', dr).forEach(a => a.addEventListener('click', () => { dr.hidden = true; b.setAttribute('aria-expanded', 'false'); }));
    }
  }
  function siteFooter() {
    return `<footer class="site-f"><div class="wrap site-f-in">
      <div><a class="logo" href="index.html">${icon(C.logoIcon || 'tooth', 18)}<span>${esc(C.name)}</span></a><p class="muted small">${esc(C.legal)}</p></div>
      <div class="small sec"><div>${esc(C.address)}</div><div>${esc(C.district)}</div></div>
      <div class="small sec"><div><a href="tel:${digits(C.phone)}">${esc(C.phone)}</a></div><div><a href="mailto:${esc(C.email)}">${esc(C.email)}</a></div></div>
      <div class="small"><a href="giris.html?rol=personel">Personel girişi</a><br><a href="giris.html?rol=hekim">${esc(T.provider)} girişi</a></div>
    </div><div class="wrap site-f-b muted small">${esc(C.footnote || 'Bu sitedeki bilgiler genel bilgilendirme amaçlıdır, muayenenin yerini tutmaz.')}</div></footer>`;
  }

  window.App = {
    C, T, $, $$, esc, pad, ymd, parse, addDays, today, MONTHS, MON3, DAYS, DAY3, fmtDate, fmtDay, fmtLong, relDay, money, short, pct,
    uid, slug, digits, normPhone, fmtPhone, toMin, fromMin, age, initials, rng, hash, icon, GOOGLE_G, tr, billedOf,
    DB, Q, Auth, freeSlots, nextFree, canDo, completeAppt, toast, modal, confirmBox, formData, tag, toothTag, STATUS,
    downloadFile, csv, ics, XR, xrayFor, odontogram, lineChart, rankList, siteHeader, siteFooter, bindHeader
  };
  DB.load();
})();
