/* Herkese açık sayfalar: ana sayfa, randevu, sorun bulucu, giriş */
(function () {
  'use strict';
  const A = window.App;
  const { C, T, $, $$, esc, icon, DB, Q, Auth, tr, toast, modal } = A;
  const P = {};

  function mountChrome(active) {
    const h = $('#site-header'); if (h) { h.outerHTML = A.siteHeader(active); A.bindHeader(); }
    const f = $('#site-footer'); if (f) f.outerHTML = A.siteFooter();
  }

  /* Tedavi ayrıntısı */
  function treatmentModal(id) {
    const t = tr(id); if (!t) return;
    modal({
      title: t.name, body: `<div class="tx-modal">
        <div class="tx-m mono xs muted" style="display:flex;gap:16px">${esc(t.dur)}${/seans/.test(t.dur) ? '' : ` · ${t.visitsRange ? t.visitsRange.join('–') : t.visits} seans`}</div>
        <p style="margin-top:12px">${esc(t.about)}</p>
        <h3>Ne zaman gerekir</h3><ul>${t.when.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <h3>Nasıl yapılır</h3><ol>${t.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        <h3>Sonrasında</h3><p class="sec small">${esc(t.after)}</p></div>`,
      foot: `<button class="btn btn-quiet" data-close>Kapat</button><a class="btn btn-primary" href="randevu.html?tedavi=${t.id}">Bu ${T.treatmentL} için randevu al</a>`
    });
  }
  A.treatmentModal = treatmentModal;

  /* ---------------- Ana sayfa ---------------- */
  P.landing = function () {
    mountChrome('index.html');
    // Tedaviler
    const grid = $('#tx-grid'), chips = $('#tx-chips');
    if (grid) {
      let cat = 'all';
      const draw = () => {
        grid.innerHTML = C.treatments.filter(t => cat === 'all' || t.cat === cat).map(t => `
          <button class="card tx" data-t="${t.id}">
            <div class="tx-m"><span>${esc(t.dur)}</span>${/seans/.test(t.dur) ? "" : `<span>${t.visitsRange ? t.visitsRange.join("–") : t.visits} seans</span>`}</div>
            <h3>${esc(t.name)}</h3><p>${esc(t.short)}</p>
            <span class="link-acc">Nasıl yapılır ${icon('arrow', 14)}</span></button>`).join('');
        $$('[data-t]', grid).forEach(b => b.addEventListener('click', () => treatmentModal(b.dataset.t)));
      };
      if (chips) {
        chips.innerHTML = [['all', 'Tümü'], ...C.categories].map(([k, l]) => `<button class="chip" data-c="${k}" aria-pressed="${k === 'all'}">${esc(l)}</button>`).join('');
        $$('.chip', chips).forEach(c => c.addEventListener('click', () => { cat = c.dataset.c; $$('.chip', chips).forEach(x => x.setAttribute('aria-pressed', x === c)); draw(); }));
      }
      draw();
    }
    // Hekimler
    const docs = $('#docs');
    if (docs) docs.innerHTML = Q.providers().map(u => {
      const nf = A.nextFree(u.id, C.treatments[0].id);
      return `<article class="card doc">
        <div class="doc-top"><span class="avatar avatar-lg">${esc(A.initials(u.name, u.surname))}</span><div><h3>${esc(Q.provName(u.id))}</h3><div class="sub">${esc(u.job)}</div></div></div>
        <p>${esc(u.bio || '')}</p>
        <div class="doc-f"><span class="muted">En yakın boş saat <b>${nf ? `${A.relDay(nf.date)} ${nf.time}` : '—'}</b></span><a class="link-acc" href="randevu.html?hekim=${u.id}">Randevu ${icon('arrow', 14)}</a></div>
      </article>`;
    }).join('');
    // Canlı boş saat
    const live = $('#live-slot');
    if (live) {
      let best = null;
      Q.providers().forEach(u => { if (!A.canDo(u.id, C.treatments[0].id)) return; const nf = A.nextFree(u.id, C.treatments[0].id); if (nf && (!best || nf.date + nf.time < best.date + best.time)) best = Object.assign({ u }, nf); });
      live.innerHTML = best ? `<span class="dot-live" aria-hidden="true"></span><span>${esc(C.liveLabel || 'En yakın boş saat')} <b>${A.relDay(best.date)} ${best.time}</b> · ${esc(Q.provName(best.u.id))}</span>` : '';
    }
    // Görüşme türleri listesi (kompakt site)
    const tl = $('#tx-list');
    if (tl) {
      tl.innerHTML = C.treatments.map(t => `<button class="tl-row" data-t="${t.id}"><span class="tl-name">${esc(t.name)}</span><span class="tl-short">${esc(t.short)}</span><span class="tl-dur num">${esc(t.dur)}</span>${icon('chev-r')}</button>`).join('');
      $$('[data-t]', tl).forEach(b => b.addEventListener('click', () => treatmentModal(b.dataset.t)));
    }
    // Hızlı randevu
    const q = $('#quick');
    if (q) {
      const ts = $('[name=t]', q), ps = $('[name=p]', q), ds = $('[name=d]', q);
      ts.innerHTML = C.treatments.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('');
      const fillP = () => { ps.innerHTML = `<option value="">Fark etmez</option>` + Q.providers().filter(u => A.canDo(u.id, ts.value)).map(u => `<option value="${u.id}">${esc(Q.provName(u.id))}</option>`).join(''); };
      ts.addEventListener('change', fillP); fillP();
      ds.min = A.today(); ds.value = A.today();
      q.addEventListener('submit', e => { e.preventDefault(); const p = new URLSearchParams({ tedavi: ts.value }); if (ps.value) p.set('hekim', ps.value); if (ds.value) p.set('tarih', ds.value); location.href = 'randevu.html?' + p; });
    }
    // Saatler ve SSS
    const hrs = $('#hours');
    if (hrs) {
      const d = new Date().getDay();
      const idx = d === 0 ? 2 : d === 6 ? 1 : 0;
      hrs.innerHTML = C.hours.map((h, i) => `<tr class="${i === idx ? 'today' : ''}"><td>${esc(h[0])}${i === idx ? ' <span class="muted small">· bugün</span>' : ''}</td><td>${esc(h[1])}</td></tr>`).join('');
    }
    const faq = $('#faq');
    if (faq) faq.innerHTML = C.faq.map(([q2, a]) => `<details><summary>${esc(q2)}${icon('chev-d', 18)}</summary><p>${esc(a)}</p></details>`).join('');
    $$('[data-fill]').forEach(el => { const k = el.dataset.fill; el.textContent = k === 'phone' ? C.phone : k === 'address' ? C.address : k === 'district' ? C.district : k === 'email' ? C.email : k === 'transit' ? C.transit : C[k] || ''; });
    $$('[data-tel]').forEach(a => a.href = 'tel:' + A.digits(C.phone));
    // Önizleme röntgeni
    const pv = $('#pv-film');
    if (pv) pv.innerHTML = A.XR.svg({ state: { 36: 'crown-canal', 25: 'caries', 16: 'filling', 46: 'implant', 27: 'filling', 18: 'missing', 38: 'missing' }, labels: true, highlight: [36, 25], seed: 314, date: A.fmtDate(A.ymd(A.addDays(new Date(), -41))), code: '#1000' });
  };

  /* ---------------- Randevu ---------------- */
  P.booking = function () {
    mountChrome('randevu.html');
    const root = $('#book');
    const url = new URLSearchParams(location.search);
    const sess = Auth.get();
    const me = sess && sess.role === 'patient' ? Auth.user() : null;
    const S = { t: url.get('tedavi') || C.treatments[0].id, prov: url.get('hekim') || '', date: url.get('tarih') || '', time: '', anyMap: {} };
    if (!tr(S.t)) S.t = C.treatments[0].id;
    const wizNote = sessionStorage.getItem(C.key + ':wiz') || '';
    const DAYN = 21;

    root.innerHTML = `
      <div class="card" id="steps">
        <section class="step" id="s1"><div class="step-h"><span class="step-n">01</span><h2>${esc(T.treatment)}</h2></div><div id="t-list"></div></section>
        <section class="step" id="s2"><div class="step-h"><span class="step-n">02</span><h2>${esc(T.provider)}</h2></div><div class="opts" id="p-list"></div></section>
        <section class="step" id="s3"><div class="step-h"><span class="step-n">03</span><h2>Gün ve saat</h2></div><div class="days" id="d-list"></div><div id="slot-list"></div></section>
        <section class="step" id="s4"><div class="step-h"><span class="step-n">04</span><h2>Bilgileriniz</h2></div><form id="who" class="stack" novalidate></form></section>
      </div>
      <aside class="card summary"><div class="card-h"><h2>Randevu özeti</h2></div><div class="card-b" style="padding-top:8px">
        <div id="sum"></div>
        <div class="err" id="b-err" hidden></div>
        <button class="btn btn-primary btn-lg btn-block" id="b-ok" style="margin-top:16px" disabled>Randevuyu onayla</button>
        <p class="muted xs" style="margin-top:12px">İptal ya da değişiklik için ${esc(T.patientL)} panelini kullanabilir ya da ${esc(C.phone)} numarasını arayabilirsiniz.</p>
      </div></aside>`;

    function drawT() {
      $('#t-list').innerHTML = C.categories.map(([k, l]) => {
        const ts = C.treatments.filter(t => t.cat === k); if (!ts.length) return '';
        return `<div class="opt-group"><span class="lbl">${esc(l)}</span><div class="opts">${ts.map(t => `<button type="button" class="opt" data-t="${t.id}" aria-pressed="${S.t === t.id}"><b>${esc(t.name)}</b><span>${esc(t.dur)}${t.id === C.treatments[0].id ? ' · emin değilseniz bununla başlayın' : ''}</span></button>`).join('')}</div></div>`;
      }).join('');
      $$('[data-t]', $('#t-list')).forEach(b => b.addEventListener('click', () => { S.t = b.dataset.t; if (S.prov && S.prov !== 'any' && !A.canDo(S.prov, S.t)) S.prov = ''; S.time = ''; drawAll(); }));
    }
    function drawP() {
      const ps = Q.providers().filter(u => A.canDo(u.id, S.t));
      if (S.prov && S.prov !== 'any' && !ps.find(u => u.id === S.prov)) S.prov = '';
      if (!S.prov) S.prov = ps.length > 1 ? 'any' : (ps[0] || {}).id;
      $('#p-list').innerHTML = (ps.length > 1 ? `<button type="button" class="opt" data-p="any" aria-pressed="${S.prov === 'any'}"><b>İlk boş ${esc(T.providerL)}</b><span>En erken saati gösterir</span></button>` : '') +
        ps.map(u => { const nf = A.nextFree(u.id, S.t); return `<button type="button" class="opt" data-p="${u.id}" aria-pressed="${S.prov === u.id}"><b>${esc(Q.provName(u.id))}</b><span>${nf ? 'En yakın ' + A.relDay(nf.date) + ' ' + nf.time : 'Yakın tarihte boş saat yok'}</span></button>`; }).join('');
      $$('[data-p]', $('#p-list')).forEach(b => b.addEventListener('click', () => { S.prov = b.dataset.p; S.time = ''; drawAll(); }));
    }
    function slotsFor(date) {
      if (S.prov !== 'any') return A.freeSlots(S.prov, date, S.t).map(t => [t, S.prov]);
      const map = {};
      Q.providers().filter(u => A.canDo(u.id, S.t)).forEach(u => A.freeSlots(u.id, date, S.t).forEach(t => { if (!map[t]) map[t] = u.id; }));
      return Object.keys(map).sort().map(t => [t, map[t]]);
    }
    function drawD() {
      const days = [];
      for (let k = 0; k < DAYN; k++) { const ds = A.ymd(A.addDays(new Date(), k)); days.push([ds, slotsFor(ds).length]); }
      if (!S.date || !days.find(d => d[0] === S.date && d[1])) { const f = days.find(d => d[1]); S.date = f ? f[0] : ''; }
      $('#d-list').innerHTML = days.map(([ds, n]) => { const d = A.parse(ds); return `<button type="button" class="day" data-d="${ds}" aria-pressed="${S.date === ds}" ${n ? '' : 'disabled'} title="${n} boş saat"><small>${A.DAY3[d.getDay()]}</small><b>${d.getDate()}</b><small>${A.MON3[d.getMonth()]}</small></button>`; }).join('');
      $$('[data-d]', $('#d-list')).forEach(b => b.addEventListener('click', () => { S.date = b.dataset.d; S.time = ''; drawD(); drawSum(); }));
      const sl = S.date ? slotsFor(S.date) : [];
      S.anyMap = Object.fromEntries(sl);
      $('#slot-list').innerHTML = sl.length ? `<div class="slots">${sl.map(([t]) => `<button type="button" class="slot" data-s="${t}" aria-pressed="${S.time === t}">${t}</button>`).join('')}</div>` : `<p class="muted small" style="margin-top:16px">Önümüzdeki ${DAYN} günde boş saat yok. Lütfen ${esc(C.phone)} numarasını arayın.</p>`;
      $$('[data-s]', $('#slot-list')).forEach(b => b.addEventListener('click', () => { S.time = b.dataset.s; $$('[data-s]').forEach(x => x.setAttribute('aria-pressed', x === b)); drawSum(); }));
      const sel = $('.day[aria-pressed="true"]'); if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    function drawWho() {
      const f = $('#who');
      if (me) {
        f.innerHTML = `<div class="note">${icon('user')}<span><b>${esc(Q.pName(me))}</b> olarak randevu alıyorsunuz · ${esc(A.fmtPhone(me.phone))}</span></div>
          <label class="field"><span>Not <small>isteğe bağlı</small></span><textarea class="input" name="note" rows="3" placeholder="Şikâyetinizi kısaca yazabilirsiniz">${esc(wizNote)}</textarea></label>`;
        return;
      }
      f.innerHTML = `<div class="grid-2"><label class="field"><span>Ad</span><input class="input" name="name" autocomplete="given-name" required></label><label class="field"><span>Soyad</span><input class="input" name="surname" autocomplete="family-name" required></label></div>
        <div class="grid-2"><label class="field"><span>Cep telefonu</span><input class="input" name="phone" type="tel" inputmode="tel" placeholder="05XX XXX XX XX" autocomplete="tel" required><small>Panelinize bu numaraya gelen kodla girersiniz</small></label>
        <label class="field"><span>E-posta <small>isteğe bağlı</small></span><input class="input" name="email" type="email" autocomplete="email"></label></div>
        <label class="field"><span>Not <small>isteğe bağlı</small></span><textarea class="input" name="note" rows="3" placeholder="Şikâyetinizi kısaca yazabilirsiniz">${esc(wizNote)}</textarea></label>
        <label class="check"><input type="checkbox" name="acc"><span>Hesap oluştur. E-posta ve şifreyle de giriş yapabilirim</span></label>
        <label class="field" id="pw-f" hidden><span>Şifre</span><input class="input" name="password" type="password" minlength="6" autocomplete="new-password" placeholder="En az 6 karakter"></label>
        <label class="check"><input type="checkbox" name="kvkk" required><span>Kişisel ve sağlık verilerimin randevu ve tedavi amacıyla işlenmesine ilişkin <a href="#" class="link-acc" id="kvkk-l">aydınlatma metnini</a> okudum</span></label>
        <p class="muted xs">Hesabınız var mı? <a class="link-acc" href="giris.html?next=randevu.html">Giriş yapın</a></p>`;
      $('[name=acc]', f).addEventListener('change', e => { $('#pw-f').hidden = !e.target.checked; });
      $('#kvkk-l').addEventListener('click', e => { e.preventDefault(); kvkkModal(); });
    }
    function drawSum() {
      const t = tr(S.t);
      const prov = S.prov === 'any' ? (S.time ? S.anyMap[S.time] : null) : S.prov;
      $('#sum').innerHTML = [
        [T.treatment, t.name], [T.provider, prov ? Q.provName(prov) : (S.prov === 'any' ? 'İlk boş ' + T.providerL : '—')],
        ['Gün', S.date ? A.fmtLong(S.date) : '—'], ['Saat', S.time || '—'], ['Süre', t.dur], ['Adres', C.address]
      ].map(([k, v]) => `<div class="sum-row"><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join('');
      $('#b-ok').disabled = !(S.t && S.date && S.time);
    }
    function drawAll() { drawT(); drawP(); drawD(); drawSum(); }
    drawAll(); drawWho();

    $('#b-ok').addEventListener('click', () => {
      const err = $('#b-err'); err.hidden = true;
      const f = $('#who'); const v = A.formData(f);
      let patient = me, created = false;
      if (!me) {
        const ph = A.normPhone(v.phone);
        const bad = !v.name ? 'Adınızı yazın' : !v.surname ? 'Soyadınızı yazın' : ph.length !== 10 || ph[0] !== '5' ? 'Geçerli bir cep telefonu yazın' : v.email && !/^\S+@\S+\.\S+$/.test(v.email) ? 'E-posta adresi geçersiz' : v.acc && !v.email ? 'Hesap için e-posta gerekli' : v.acc && (v.password || '').length < 6 ? 'Şifre en az 6 karakter olmalı' : !v.kvkk ? 'Aydınlatma metnini onaylayın' : '';
        if (bad) { err.textContent = bad; err.hidden = false; return; }
        patient = Q.byPhone(ph);
        if (!patient) {
          if (v.email && Q.byEmail(v.email)) { err.textContent = 'Bu e-postayla bir hesap var. Giriş yapıp randevu alın'; err.hidden = false; return; }
          const no = Math.max(...DB.all('patients').map(p => p.no)) + 1;
          patient = DB.add('patients', { no, name: v.name, surname: v.surname, phone: ph, email: v.email || '', password: v.acc ? v.password : '', account: !!v.acc, google: false, gender: '', birth: '', allergies: '', chronic: '', notes: '', since: A.today() });
          created = true;
        }
      }
      const prov = S.prov === 'any' ? S.anyMap[S.time] : S.prov;
      if (!A.freeSlots(prov, S.date, S.t).includes(S.time)) { toast('Bu saat az önce doldu, başka bir saat seçin', 'neg'); S.time = ''; drawD(); drawSum(); return; }
      const t = tr(S.t);
      const proc = DB.add('procs', { patientId: patient.id, t: t.id, tooth: null, prov, price: t.perVisit ? t.price * (t.visitsRange ? t.visitsRange[0] : t.visits) : t.price, visits: t.visitsRange ? t.visitsRange[0] : t.visits, done: 0, status: 'planned', created: A.today(), doneAt: null, note: '' });
      const appt = DB.add('appts', { patientId: patient.id, prov, t: t.id, procId: proc.id, date: S.date, time: S.time, status: 'planned', note: v.note || '', by: 'online' });
      sessionStorage.removeItem(C.key + ':wiz');
      if (created) Auth.set({ id: patient.id, role: 'patient' });
      const loggedIn = !!(me || created);
      root.innerHTML = `<div class="card done-card wiz-enter"><div class="card-b stack">
        <span class="tag tag-ok" style="justify-self:start">Randevunuz alındı</span>
        <div><div class="done-big">${A.relDay(S.date) === 'Bugün' || A.relDay(S.date) === 'Yarın' ? A.relDay(S.date) : A.fmtDay(S.date)}, ${S.time}</div><p class="sec" style="margin-top:8px">${esc(t.name)} · ${esc(Q.provName(prov))}</p></div>
        <div class="kv"><dt>Adres</dt><dd>${esc(C.address)}, ${esc(C.district)}</dd><dt>${esc(T.patient)}</dt><dd>${esc(Q.pName(patient))} · ${esc(A.fmtPhone(patient.phone))}</dd></div>
        <div class="note">${icon('alert')}<span>${loggedIn ? `Randevunuzu ${esc(T.patientL)} panelinizden görebilir ve iptal edebilirsiniz.` : `Bu numarayla kayıtlı ${esc(T.patientOur || T.patientL + 'mızsınız')}. Panelinize telefonunuza gelen kodla giriş yapabilirsiniz.`}</span></div>
        <div class="row-flex"><a class="btn btn-primary" href="${loggedIn ? 'hasta.html' : 'giris.html?rol=hasta'}">${loggedIn ? 'Panelime git' : 'Telefonla giriş yap'}</a><button class="btn btn-quiet" id="ics">${icon('calendar-plus')}Takvime ekle</button></div>
      </div></div>`;
      $('#ics').addEventListener('click', () => A.downloadFile('randevu.ics', A.ics(appt), 'text/calendar'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  function kvkkModal() {
    modal({
      title: 'Aydınlatma metni', body: `<div class="stack small sec">
      <p>${esc(C.legal)} olarak kimlik, iletişim ve sağlık verilerinizi 6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında yalnızca randevu, muayene, tedavi ve faturalama amacıyla işliyoruz.</p>
      <p>Verileriniz yasal zorunluluklar dışında üçüncü kişilerle paylaşılmaz. Sağlık verileriniz yalnızca tedavinizle ilgilenen ekip tarafından görülür.</p>
      <p>Verilerinize erişmek, düzeltilmesini ya da silinmesini istemek için ${esc(C.email)} adresine yazabilirsiniz.</p>
      <p class="muted xs">Bu metin örnektir. Yayına almadan önce hukuk danışmanınızla güncelleyin.</p></div>`,
      foot: '<button class="btn btn-primary" data-close>Anladım</button>'
    });
  }

  /* ---------------- Sorun bulucu ---------------- */
  P.wizard = function () {
    mountChrome(T.wizardPage);
    const W = C.wizard, root = $('#wiz');
    const UL = Object.assign({ acil: 'Bugün arayın', soon: '1–2 gün içinde muayene olun', week: 'Bu hafta içinde muayene olun', routine: 'Uygun bir gününüzde gelin' }, W.urgency || {});
    const URG = { acil: [UL.acil, 'u-acil'], soon: [UL.soon, 'u-soon'], week: [UL.week, 'u-week'], routine: [UL.routine, 'u-routine'] };
    let hist = [];
    const state = () => {
      const sc = {}, flags = new Set(); let sev = 0;
      hist.forEach(h => { if (h.add) Object.entries(h.add).forEach(([k, v]) => sc[k] = (sc[k] || 0) + v); if (h.flag) flags.add(h.flag); if (h.sev) sev = h.sev; });
      return { sc, flags, sev };
    };
    function intro() {
      root.innerHTML = `<div class="wiz wiz-enter"><div class="page-h" style="padding-top:24px"><h1>${esc(W.title)}</h1><p>${esc(W.intro)}</p></div>
        <div class="note" style="margin-bottom:24px">${icon('alert')}<span>${esc(W.note)}</span></div>
        <button class="btn btn-primary btn-lg" id="go">Başla ${icon('arrow')}</button>
        ${W.crisisNote ? `<p class="muted small" style="margin-top:24px">${W.crisisNote}</p>` : ''}</div>`;
      $('#go').addEventListener('click', () => ask(W.start));
    }
    function ask(id) {
      if (id === 'son') return result();
      const n = W.nodes[id];
      const step = hist.length + 1;
      const est = id === 'siddet' ? 1 : id === 'sure' ? 2 : 3;
      const pctW = Math.min(92, Math.round(hist.length / (hist.length + est) * 100));
      let body;
      if (n.type === 'scale') {
        body = `<div class="scale">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => `<button data-k="${k}" class="num">${k}</button>`).join('')}</div><div class="scale-l"><span>Hafif</span><span>Dayanılmaz</span></div>`;
      } else if (n.multi) {
        body = `<div class="wiz-opts">${n.options.map((o, i) => `<button class="wiz-opt" data-i="${i}" aria-pressed="false"><span class="k">${i + 1}</span>${esc(o.label)}</button>`).join('')}</div><button class="btn btn-primary" id="multi-ok" style="margin-top:16px" disabled>Devam ${icon('arrow')}</button>`;
      } else {
        body = `<div class="wiz-opts">${n.options.map((o, i) => `<button class="wiz-opt" data-i="${i}"><span class="k">${i + 1}</span>${esc(o.label)}${icon('chev-r')}</button>`).join('')}</div>`;
      }
      root.innerHTML = `<div class="wiz"><div class="wiz-top"><button class="btn btn-ghost btn-sm" id="back">${icon('arrow-l')}Geri</button><div class="wiz-bar" aria-hidden="true"><i style="width:${pctW}%"></i></div><span class="muted xs mono">Soru ${step}</span></div>
        <div class="wiz-enter"><h2 class="wiz-q">${esc(n.q)}</h2>${n.hint ? `<p class="sec" style="margin:-12px 0 20px">${esc(n.hint)}</p>` : ''}${body}</div></div>`;
      $('#back').addEventListener('click', () => { if (!hist.length) return intro(); const h = hist.pop(); ask(h.node); });
      if (n.type === 'scale') {
        $$('[data-k]', root).forEach(b => b.addEventListener('click', () => { const k = +b.dataset.k; hist.push({ node: id, q: n.q, a: k + ' / 10', sev: k }); ask(n.next); }));
      } else if (n.multi) {
        const sel = new Set();
        $$('[data-i]', root).forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i; sel.has(i) ? sel.delete(i) : sel.add(i); b.setAttribute('aria-pressed', sel.has(i)); $('#multi-ok').disabled = !sel.size; }));
        $('#multi-ok').addEventListener('click', () => {
          const os = [...sel].sort().map(i => n.options[i]); const add = {}; let flag = null;
          os.forEach(o => { if (o.add) Object.entries(o.add).forEach(([k, v]) => add[k] = (add[k] || 0) + v); if (o.flag) flag = o.flag; });
          hist.push({ node: id, q: n.q, a: os.map(o => o.label).join(', '), add, flag });
          if (flag === 'kriz') return result();
          ask(n.next);
        });
      } else {
        $$('[data-i]', root).forEach(b => b.addEventListener('click', () => { const o = n.options[+b.dataset.i]; hist.push({ node: id, q: n.q, a: o.label, add: o.add, flag: o.flag }); if (o.flag === 'kriz') return result(); ask(o.next || n.next); }));
      }
    }
    document.addEventListener('keydown', e => { const k = +e.key; if (k >= 1 && k <= 9) { const b = $(`[data-i="${k - 1}"]`, root) || $(`[data-k="${k}"]`, root); if (b) b.click(); } });
    function result() {
      const { sc, flags, sev } = state();
      const ranked = Object.entries(sc).filter(([k]) => W.results[k]).sort((a, b) => b[1] - a[1]);
      const top = ranked.length ? W.results[ranked[0][0]] : W.fallback || { title: 'Muayenede birlikte bakalım', text: 'Anlattıklarınız tek bir nedene işaret etmiyor. Muayene ve röntgenle kısa sürede netleşir.', t: C.treatments[0].id, urgency: 'routine' };
      let urg = top.urgency;
      if (flags.has('acil')) urg = 'acil';
      else if (sev >= 8 && (urg === 'week' || urg === 'routine')) urg = 'soon';
      let tId = top.t;
      if (W.swap) flags.forEach(f => { const m = W.swap[f]; if (m && m[tId]) tId = m[tId]; });
      const t = tr(tId);
      const alts = ranked.slice(1, 3).map(([k]) => W.results[k]).filter(r => r.title !== top.title);
      const summary = hist.map(h => `${h.q} ${h.a}`).join(' · ');
      if (flags.has('kriz')) {
        root.innerHTML = `<div class="wiz wiz-enter"><div class="card"><div class="card-b stack">
          <h2 class="wiz-q" style="margin:0">${esc(W.crisis.title)}</h2>
          <p class="sec">${esc(W.crisis.text)}</p>
          <div class="row-flex"><a class="btn btn-primary btn-lg" href="tel:112">${icon('phone')}112’yi ara</a><a class="btn btn-quiet btn-lg" href="tel:${A.digits(C.phone)}">${icon('phone')}${esc(C.phone)}</a></div>
          <p class="muted small">${esc(W.crisis.after)}</p></div></div>
          <button class="btn btn-ghost" id="again" style="margin-top:16px">${icon('arrow-l')}Baştan başla</button></div>`;
        $('#again').addEventListener('click', () => { hist = []; intro(); });
        return;
      }
      root.innerHTML = `<div class="wiz wiz-enter">
        <div class="wiz-top"><button class="btn btn-ghost btn-sm" id="back">${icon('arrow-l')}Geri</button><div class="wiz-bar"><i style="width:100%"></i></div><span class="muted xs mono">Sonuç</span></div>
        <div class="card"><div class="card-b stack">
          <span class="res-urg ${URG[urg][1]}"><i></i>${URG[urg][0]}</span>
          <h2 class="wiz-q" style="margin:0">${esc(top.title)}</h2>
          <p class="sec">${esc(top.text)}</p>
          ${urg === 'acil' ? `<div class="note note-warn">${icon('alert')}<span>${esc(W.urgentText || '')} <a href="tel:${A.digits(C.phone)}" class="mono" style="font-weight:500">${esc(C.phone)}</a></span></div>` : ''}
          <div class="res-alt"><div><span class="muted xs">Önerilen ${esc(T.treatmentL)}</span><div style="font-weight:500">${esc(t.name)}</div><div class="muted xs">${esc(t.dur)}</div></div><button class="btn btn-ghost btn-sm" id="tx-more">Nasıl yapılır</button></div>
          ${alts.length ? `<div><span class="lbl">Diğer olasılıklar</span><div class="res-list" style="margin-top:8px">${alts.map(r => `<div class="res-alt"><span>${esc(r.title)}</span><span class="muted xs">${esc(tr(r.t).name)}</span></div>`).join('')}</div></div>` : ''}
          <div class="row-flex"><button class="btn btn-primary btn-lg" id="book">Bu bilgilerle randevu al</button><button class="btn btn-quiet btn-lg" id="again">Baştan başla</button></div>
        </div></div>
        <details class="card" style="margin-top:16px"><summary class="card-h" style="cursor:pointer;border-bottom:0"><h3>Yanıtlarınız</h3>${icon('chev-d')}</summary><div class="card-b ans" style="padding-top:0">${hist.map(h => `<div><span>${esc(h.q)}</span><span>${esc(h.a)}</span></div>`).join('')}</div></details>
        <p class="muted xs" style="margin-top:16px">${esc(W.note)}</p></div>`;
      $('#back').addEventListener('click', () => { const h = hist.pop(); ask(h.node); });
      $('#again').addEventListener('click', () => { hist = []; intro(); });
      $('#tx-more').addEventListener('click', () => treatmentModal(t.id));
      $('#book').addEventListener('click', () => { sessionStorage.setItem(C.key + ':wiz', `${C.terms.wizard}: ${top.title}. ${summary}`); location.href = 'randevu.html?tedavi=' + (W.bookAs || t.id) + (top.prov ? '&hekim=' + top.prov : ''); });
    }
    intro();
  };

  /* ---------------- Giriş ---------------- */
  P.login = function () {
    mountChrome('giris.html');
    const url = new URLSearchParams(location.search);
    const roleMap = { hasta: 'patient', personel: 'staff', hekim: 'owner' };
    let role = roleMap[url.get('rol')] || 'patient';
    let view = 'login';
    let method = 'phone';
    let otp = null, otpPhone = null;
    const next = url.get('next');
    const root = $('#auth');
    const go = r => { location.href = next && r === 'patient' ? next : Auth.home(r); };
    const s = Auth.get();
    if (s && Auth.user() && !url.get('rol')) { root.innerHTML = `<div class="auth-card card"><div class="card-b"><h1>Zaten giriş yaptınız</h1><p class="sec">${esc(Q.pName(Auth.user()))}</p><div class="row-flex"><a class="btn btn-primary" href="${Auth.home(s.role)}">Panele git</a><button class="btn btn-quiet" id="lo">Çıkış yap</button></div></div></div>`; $('#lo').addEventListener('click', () => { localStorage.removeItem(Auth.k); location.reload(); }); return; }

    const google = () => `<button type="button" class="btn btn-google" id="g">${A.GOOGLE_G}Google ile devam et</button><div class="divider">ya da</div>`;
    function draw() {
      const tabs = `<div class="seg seg-full" role="tablist">${[['patient', T.patient], ['staff', 'Personel'], ['owner', T.provider]].map(([k, l]) => `<button role="tab" data-r="${k}" aria-selected="${role === k}">${esc(l)}</button>`).join('')}</div>`;
      let body = '';
      if (role === 'patient' && view === 'login') {
        body = `<div><h1>${esc(T.patient)} girişi</h1><p class="sec small" style="margin-top:4px">Randevularınız, ${esc(C.features.xray ? 'röntgenleriniz ve tedavi planınız' : 'seanslarınız ve ödemeleriniz')}</p></div>
          ${google()}
          <div class="seg seg-full" role="tablist"><button role="tab" data-m="phone" aria-selected="${method === 'phone'}">Telefon ile</button><button role="tab" data-m="email" aria-selected="${method === 'email'}">E-posta ile</button></div>
          ${method === 'phone' ? (otp ? `
            <form id="f-otp" class="stack" novalidate>
              <div class="note note-acc">${icon('phone2')}<span><span class="mono">${esc(A.fmtPhone(otpPhone))}</span> numarasına 6 haneli kod gönderildi</span></div>
              <label class="field"><span>Doğrulama kodu</span><input class="input mono" name="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="••••••" required></label>
              <div class="note">${icon('alert')}<span class="otp-hint">Demo: SMS servisi bağlı değil. Kod ${otp}</span></div>
              <div class="err" hidden></div>
              <button class="btn btn-primary btn-lg btn-block">Giriş yap</button>
              <button type="button" class="btn btn-ghost btn-sm" id="chg" style="justify-self:start">Numarayı değiştir</button></form>` : `
            <form id="f-phone" class="stack" novalidate>
              <label class="field"><span>Cep telefonu</span><div class="input-ic">${icon('phone')}<input class="input" name="phone" type="tel" inputmode="tel" placeholder="05XX XXX XX XX" autocomplete="tel" required></div><small>Hesap açmanız gerekmez. Randevu alırken verdiğiniz numara yeterli</small></label>
              <div class="err" hidden></div>
              <button class="btn btn-primary btn-lg btn-block">Kod gönder</button></form>`) : `
            <form id="f-email" class="stack" novalidate>
              <label class="field"><span>E-posta</span><input class="input" name="email" type="email" autocomplete="email" required></label>
              <label class="field"><span>Şifre</span><input class="input" name="password" type="password" autocomplete="current-password" required></label>
              <div class="err" hidden></div>
              <button class="btn btn-primary btn-lg btn-block">Giriş yap</button></form>`}
          <p class="small sec">Hesabınız yok mu? <a href="#" class="link-acc" id="to-reg">Hesap oluşturun</a></p>`;
      } else if (role === 'patient' && view === 'register') {
        body = `<div><h1>Hesap oluştur</h1><p class="sec small" style="margin-top:4px">İsteğe bağlıdır. Hesap olmadan da telefonla giriş yapabilirsiniz</p></div>
          ${google()}
          <form id="f-reg" class="stack" novalidate>
            <div class="grid-2"><label class="field"><span>Ad</span><input class="input" name="name" required></label><label class="field"><span>Soyad</span><input class="input" name="surname" required></label></div>
            <label class="field"><span>Cep telefonu</span><input class="input" name="phone" type="tel" inputmode="tel" placeholder="05XX XXX XX XX" required></label>
            <label class="field"><span>E-posta</span><input class="input" name="email" type="email" required></label>
            <label class="field"><span>Şifre</span><input class="input" name="password" type="password" minlength="6" placeholder="En az 6 karakter" autocomplete="new-password" required></label>
            <label class="check"><input type="checkbox" name="kvkk"><span>Kişisel ve sağlık verilerimin tedavi amacıyla işlenmesini kabul ediyorum</span></label>
            <div class="err" hidden></div>
            <button class="btn btn-primary btn-lg btn-block">Hesap oluştur</button></form>
          <p class="small sec">Hesabınız var mı? <a href="#" class="link-acc" id="to-login">Giriş yapın</a></p>`;
      } else if (role === 'owner' && view === 'register') {
        body = `<div><h1>Klinik hesabı oluştur</h1><p class="sec small" style="margin-top:4px">${esc(T.provider)} ve işletme sahibi hesabı. Finans ve personel ekranlarını görür</p></div>
          <form id="f-oreg" class="stack" novalidate>
            <div class="grid-2"><label class="field"><span>Ad</span><input class="input" name="name" required></label><label class="field"><span>Soyad</span><input class="input" name="surname" required></label></div>
            <div class="grid-2"><label class="field"><span>Unvan</span><select class="select input" name="title">${(C.titles || ['Dt.', 'Dr. Dt.', 'Uzm. Dt.', 'Doç. Dr.', 'Prof. Dr.']).map(t => `<option>${t}</option>`).join('')}</select></label>
            <label class="field"><span>Uzmanlık</span><input class="input" name="job" placeholder="${esc(C.jobHint || 'Örn. Endodonti')}"></label></div>
            <label class="field"><span>E-posta</span><input class="input" name="email" type="email" required></label>
            <label class="field"><span>Cep telefonu</span><input class="input" name="phone" type="tel" required></label>
            <label class="field"><span>Şifre</span><input class="input" name="password" type="password" minlength="6" autocomplete="new-password" required></label>
            <div class="err" hidden></div>
            <button class="btn btn-primary btn-lg btn-block">Hesabı oluştur</button></form>
          <p class="small sec">Hesabınız var mı? <a href="#" class="link-acc" id="to-login">Giriş yapın</a></p>`;
      } else {
        body = `<div><h1>${role === 'owner' ? esc(T.provider) + ' girişi' : 'Personel girişi'}</h1><p class="sec small" style="margin-top:4px">${role === 'owner' ? 'Klinik özeti, ' + esc(T.patientsL) + ', finans ve personel' : 'Günlük takvim, randevular ve ' + esc(T.patientL) + ' kayıtları'}</p></div>
          ${google()}
          <form id="f-staff" class="stack" novalidate>
            <label class="field"><span>E-posta</span><input class="input" name="email" type="email" autocomplete="username" required></label>
            <label class="field"><span>Şifre</span><input class="input" name="password" type="password" autocomplete="current-password" required></label>
            <div class="err" hidden></div>
            <button class="btn btn-primary btn-lg btn-block">Giriş yap</button></form>
          ${role === 'owner' ? `<p class="small sec">Yeni klinik mi? <a href="#" class="link-acc" id="to-oreg">Klinik hesabı oluşturun</a></p>` : `<p class="small muted">Hesabınızı ${esc(T.providerL)} ya da klinik yöneticisi açar</p>`}`;
      }
      const demo = C.staff.find(u => u.role === 'owner'), demoS = C.staff.find(u => u.role === 'staff' && !u.provider), dp = C.demoPatient;
      root.innerHTML = `<div class="auth-card"><div class="card"><div class="card-b">${tabs}${body}</div></div>
        <div class="demo"><div class="between" style="margin-bottom:4px"><span class="lbl">Demo hesaplar</span><span class="muted xs">Tıklayınca form dolar</span></div>
          <div class="demo-r"><span>${esc(T.patient)} · telefon</span><button class="btn btn-ghost btn-sm" data-demo="pp"><code>${esc(A.fmtPhone(dp.phone))}</code></button></div>
          <div class="demo-r"><span>${esc(T.patient)} · e-posta</span><button class="btn btn-ghost btn-sm" data-demo="pe"><code>${esc(dp.email)} / ${esc(dp.password)}</code></button></div>
          <div class="demo-r"><span>Personel</span><button class="btn btn-ghost btn-sm" data-demo="st"><code>${esc(demoS.email)} / ${esc(demoS.password)}</code></button></div>
          <div class="demo-r"><span>${esc(T.provider)}</span><button class="btn btn-ghost btn-sm" data-demo="ow"><code>${esc(demo.email)} / ${esc(demo.password)}</code></button></div>
        </div></div>`;
      bind();
    }
    function fail(form, msg) { const e = $('.err', form); e.textContent = msg; e.hidden = false; }
    function bind() {
      $$('[data-r]', root).forEach(b => b.addEventListener('click', () => { role = b.dataset.r; view = 'login'; otp = null; draw(); }));
      $$('[data-m]', root).forEach(b => b.addEventListener('click', () => { method = b.dataset.m; otp = null; draw(); }));
      const on = (sel, ev, fn) => { const el = $(sel, root); if (el) el.addEventListener(ev, fn); };
      on('#to-reg', 'click', e => { e.preventDefault(); view = 'register'; draw(); });
      on('#to-login', 'click', e => { e.preventDefault(); view = 'login'; draw(); });
      on('#to-oreg', 'click', e => { e.preventDefault(); view = 'register'; draw(); });
      on('#chg', 'click', () => { otp = null; draw(); });
      on('#g', 'click', () => googleSignIn(role));
      on('#f-phone', 'submit', e => {
        e.preventDefault(); const ph = A.normPhone(e.target.phone.value);
        if (ph.length !== 10) return fail(e.target, 'Numarayı 05XX XXX XX XX biçiminde yazın');
        if (!Q.byPhone(ph)) return fail(e.target, 'Bu numarayla kayıt bulunamadı. Önce randevu alın ya da hesap oluşturun');
        otpPhone = ph; otp = String(Math.floor(100000 + Math.random() * 900000)); draw();
      });
      on('#f-otp', 'submit', e => {
        e.preventDefault();
        if (A.digits(e.target.code.value) !== otp) return fail(e.target, 'Kod hatalı');
        const p = Q.byPhone(otpPhone); Auth.set({ id: p.id, role: 'patient' }); go('patient');
      });
      on('#f-email', 'submit', e => {
        e.preventDefault(); const v = A.formData(e.target);
        const p = Q.byEmail(v.email);
        if (!p || !p.password || p.password !== v.password) return fail(e.target, 'E-posta ya da şifre hatalı');
        Auth.set({ id: p.id, role: 'patient' }); go('patient');
      });
      on('#f-reg', 'submit', e => {
        e.preventDefault(); const v = A.formData(e.target); const ph = A.normPhone(v.phone);
        if (!v.name || !v.surname) return fail(e.target, 'Ad ve soyad gerekli');
        if (ph.length !== 10) return fail(e.target, 'Geçerli bir cep telefonu yazın');
        if (!/^\S+@\S+\.\S+$/.test(v.email)) return fail(e.target, 'E-posta adresi geçersiz');
        if ((v.password || '').length < 6) return fail(e.target, 'Şifre en az 6 karakter olmalı');
        if (!v.kvkk) return fail(e.target, 'Devam etmek için onay kutusunu işaretleyin');
        const em = Q.byEmail(v.email); if (em && em.phone !== ph) return fail(e.target, 'Bu e-postayla bir hesap zaten var');
        let p = Q.byPhone(ph);
        if (p && p.account) return fail(e.target, 'Bu numarayla bir hesap var. Telefonla giriş yapabilirsiniz');
        if (p) DB.set('patients', p.id, { email: v.email, password: v.password, account: true });
        else p = DB.add('patients', { no: Math.max(...DB.all('patients').map(x => x.no)) + 1, name: v.name, surname: v.surname, phone: ph, email: v.email, password: v.password, account: true, google: false, gender: '', birth: '', allergies: '', chronic: '', notes: '', since: A.today() });
        Auth.set({ id: p.id, role: 'patient' }); toast('Hesabınız oluşturuldu'); go('patient');
      });
      on('#f-staff', 'submit', e => {
        e.preventDefault(); const v = A.formData(e.target);
        const u = Q.staffByEmail(v.email);
        if (!u || u.password !== v.password) return fail(e.target, 'E-posta ya da şifre hatalı');
        if (u.active === false) return fail(e.target, 'Bu hesap pasif. Klinik yöneticisiyle görüşün');
        Auth.set({ id: u.id, role: u.role }); go(u.role);
      });
      on('#f-oreg', 'submit', e => {
        e.preventDefault(); const v = A.formData(e.target);
        if (!v.name || !v.surname) return fail(e.target, 'Ad ve soyad gerekli');
        if (!/^\S+@\S+\.\S+$/.test(v.email)) return fail(e.target, 'E-posta adresi geçersiz');
        if (Q.staffByEmail(v.email)) return fail(e.target, 'Bu e-postayla bir hesap var');
        if ((v.password || '').length < 6) return fail(e.target, 'Şifre en az 6 karakter olmalı');
        const u = DB.add('users', { role: 'owner', provider: true, title: v.title, name: v.name, surname: v.surname, job: v.job || T.provider, email: v.email, phone: A.normPhone(v.phone), password: v.password, salary: 0, workDays: [1, 2, 3, 4, 5], since: A.today(), active: true, bio: '' });
        Auth.set({ id: u.id, role: 'owner' }); toast('Hesabınız oluşturuldu'); go('owner');
      });
      $$('[data-demo]', root).forEach(b => b.addEventListener('click', () => {
        const k = b.dataset.demo, dp = C.demoPatient;
        if (k === 'pp') { role = 'patient'; view = 'login'; method = 'phone'; otp = null; draw(); $('[name=phone]', root).value = A.fmtPhone(dp.phone); }
        if (k === 'pe') { role = 'patient'; view = 'login'; method = 'email'; draw(); $('[name=email]', root).value = dp.email; $('[name=password]', root).value = dp.password; }
        if (k === 'st' || k === 'ow') { const u = C.staff.find(x => k === 'ow' ? x.role === 'owner' : x.role === 'staff' && !x.provider); role = k === 'ow' ? 'owner' : 'staff'; view = 'login'; draw(); $('[name=email]', root).value = u.email; $('[name=password]', root).value = u.password; }
      }));
    }
    function googleSignIn(r) {
      if (C.googleClientId && location.protocol.startsWith('http')) {
        const start = () => {
          window.google.accounts.id.initialize({
            client_id: C.googleClientId,
            callback: res => {
              const pl = JSON.parse(decodeURIComponent(escape(atob(res.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))));
              if (r === 'patient') {
                let p = Q.byEmail(pl.email);
                if (!p) p = DB.add('patients', { no: Math.max(...DB.all('patients').map(x => x.no)) + 1, name: pl.given_name || '', surname: pl.family_name || '', phone: '', email: pl.email, password: '', account: true, google: true, gender: '', birth: '', allergies: '', chronic: '', notes: '', since: A.today() });
                else DB.set('patients', p.id, { google: true, account: true });
                Auth.set({ id: p.id, role: 'patient' }); go('patient');
              } else {
                const u = Q.staffByEmail(pl.email);
                if (!u) return toast('Bu Google hesabı klinik personeline ait değil', 'neg');
                Auth.set({ id: u.id, role: u.role }); go(u.role);
              }
            }
          });
          window.google.accounts.id.prompt();
        };
        if (window.google && window.google.accounts) return start();
        const sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.onload = start; document.head.appendChild(sc);
        return;
      }
      const target = r === 'patient' ? C.demoPatient : C.staff.find(x => r === 'owner' ? x.role === 'owner' : x.role === 'staff' && !x.provider);
      modal({
        title: 'Google ile giriş', body: `<div class="stack"><p class="sec">Google bağlantısı henüz ayarlanmadı. Gerçek Google girişi için <span class="mono">assets/config.js</span> dosyasına bir Google OAuth istemci kimliği eklenir ve site bir alan adında yayınlanır.</p>
          <div class="note">${icon('alert')}<span>Demo olarak <b>${esc(target.name + ' ' + target.surname)}</b> hesabıyla devam edebilirsiniz.</span></div></div>`,
        foot: `<button class="btn btn-quiet" data-close>Vazgeç</button><button class="btn btn-primary" id="g-demo">Demo hesapla devam et</button>`,
        onMount(el, close) {
          $('#g-demo', el).addEventListener('click', () => {
            close();
            if (r === 'patient') { const p = Q.byEmail(target.email); Auth.set({ id: p.id, role: 'patient' }); go('patient'); }
            else { const u = Q.staffByEmail(target.email); Auth.set({ id: u.id, role: u.role }); go(u.role); }
          });
        }
      });
    }
    draw();
  };

  A.Pages = Object.assign(A.Pages || {}, P);
})();
