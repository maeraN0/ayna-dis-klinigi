/* Paneller: hasta, personel ve hekim (işletme sahibi) */
(function () {
  'use strict';
  const A = window.App;
  const { C, T, $, $$, esc, icon, DB, Q, Auth, tr, toast, modal, confirmBox, money, tag, toothTag } = A;
  const P = {};
  let ctx = {};

  const FDI = [11, 12, 13, 14, 15, 16, 17, 18, 21, 22, 23, 24, 25, 26, 27, 28, 31, 32, 33, 34, 35, 36, 37, 38, 41, 42, 43, 44, 45, 46, 47, 48];
  const METHODS = ['Kredi kartı', 'Nakit', 'Havale', 'Banka kartı'];
  const tName = (id, tooth) => (tr(id) || { name: '—' }).name;
  const procLabel = p => `${p.tooth ? p.tooth + ' · ' : ''}${tName(p.t)} (${p.done}/${p.visits})`;
  const err = (form, msg) => { const e = $('.err', form); if (e) { e.textContent = msg; e.hidden = false; } return false; };
  const on = (root, sel, ev, fn) => { const el = $(sel, root); if (el) el.addEventListener(ev, fn); return el; };
  const nextNo = () => Math.max(...DB.all('patients').map(p => p.no)) + 1;
  const imgKind = k => k === 'Periapikal' ? 'xr-peri' : k === 'Bitewing' ? 'xr-bite' : '';

  /* ---------------- Ortak modallar ---------------- */
  function patientPicker() {
    return `<input class="input" name="patient" list="pt-list" placeholder="Ad, soyad ya da hasta no" autocomplete="off">
      <datalist id="pt-list">${DB.all('patients').map(p => `<option value="${esc(p.name + ' ' + p.surname)} · #${p.no}">${esc(A.fmtPhone(p.phone))}</option>`).join('')}</datalist>`;
  }
  const picked = v => { const m = /#(\d+)/.exec(v || ''); return m ? DB.all('patients').find(p => p.no === +m[1]) : null; };

  function apptModal(o = {}, done) {
    const edit = o.edit || null;
    let pid = edit ? edit.patientId : o.patientId;
    const fixed = !!pid;
    const p0 = pid && Q.patient(pid);
    const m = modal({
      title: edit ? 'Randevuyu değiştir' : 'Randevu ekle',
      body: `<form class="stack" id="am" novalidate>
        ${fixed ? `<div class="note">${icon('user')}<span><b>${esc(Q.pName(p0))}</b> · ${esc(A.fmtPhone(p0.phone))}</span></div>`
          : `<label class="field"><span>${esc(T.patient)}</span>${patientPicker()}<small><a href="#" class="link-acc" id="np">Yeni ${esc(T.patientL)} kaydı</a></small></label>`}
        <label class="field"><span>${esc(T.treatment)}</span><select class="select input" name="w" ${edit ? 'disabled' : ''}></select></label>
        ${C.features.teeth ? `<label class="field" id="tooth-f"><span>Diş <small>isteğe bağlı</small></span><select class="select input" name="tooth"><option value="">Belirtilmedi</option>${FDI.map(n => `<option>${n}</option>`).join('')}</select></label>` : ''}
        <label class="field"><span>${esc(T.provider)}</span><select class="select input" name="prov"></select></label>
        <div class="grid-2"><label class="field"><span>Tarih</span><input class="input" type="date" name="date"></label><label class="field"><span>Saat</span><select class="select input" name="time"></select></label></div>
        <label class="field"><span>Not <small>isteğe bağlı</small></span><textarea class="input" name="note" rows="2"></textarea></label>
        <div class="err" hidden></div></form>`,
      foot: `<button class="btn btn-quiet" data-close>Vazgeç</button><button class="btn btn-primary" id="am-ok">${edit ? 'Kaydet' : 'Randevuyu oluştur'}</button>`,
      onMount(el, close) {
        const f = $('#am', el);
        const wSel = f.w, pSel = f.prov, dIn = f.date, tSel = f.time;
        const curT = () => { const v = wSel.value || ''; if (v.startsWith('proc:')) return DB.get('procs', v.slice(5)).t; return v.slice(2); };
        function fillW() {
          const procs = pid ? Q.procsOf(pid).filter(p => p.status !== 'done') : [];
          wSel.innerHTML = (procs.length ? `<optgroup label="${esc(T.plan)}">${procs.map(p => `<option value="proc:${p.id}">${esc(procLabel(p))}</option>`).join('')}</optgroup>` : '') +
            `<optgroup label="Yeni ${esc(T.treatmentL)}">${C.treatments.map(t => `<option value="t:${t.id}">${esc(t.name)}</option>`).join('')}</optgroup>`;
          if (edit) wSel.value = edit.procId ? 'proc:' + edit.procId : 't:' + edit.t;
          else if (o.procId) wSel.value = 'proc:' + o.procId;
          else if (o.t) wSel.value = 't:' + o.t;
          toothVis();
        }
        function toothVis() { const tf = $('#tooth-f', el); if (tf) { const t = tr(curT()); tf.hidden = !(t && t.teeth) || (wSel.value || '').startsWith('proc:'); } }
        function fillP() {
          const tid = curT(); const keep = pSel.value || (edit && edit.prov) || o.prov;
          const ps = Q.providers().filter(u => A.canDo(u.id, tid) || u.id === keep);
          pSel.innerHTML = ps.map(u => `<option value="${u.id}">${esc(Q.provName(u.id))}</option>`).join('');
          if (keep && ps.find(u => u.id === keep)) pSel.value = keep;
          else if (wSel.value.startsWith('proc:')) { const pr = DB.get('procs', wSel.value.slice(5)); if (ps.find(u => u.id === pr.prov)) pSel.value = pr.prov; }
        }
        function fillTime() {
          const keep = tSel.value || (edit && edit.time) || o.time;
          const free = A.freeSlots(pSel.value, dIn.value, curT(), edit && edit.id);
          tSel.innerHTML = free.length ? free.map(t => `<option>${t}</option>`).join('') : '<option value="">Boş saat yok</option>';
          if (keep && free.includes(keep)) tSel.value = keep;
        }
        dIn.min = A.today();
        dIn.value = edit ? edit.date : o.date || A.today();
        fillW(); fillP(); fillTime();
        if (edit) f.note.value = edit.note || '';
        wSel.addEventListener('change', () => { toothVis(); fillP(); fillTime(); });
        pSel.addEventListener('change', fillTime); dIn.addEventListener('change', fillTime);
        if (!fixed) {
          f.patient.addEventListener('change', () => { const p = picked(f.patient.value); pid = p ? p.id : null; fillW(); fillP(); fillTime(); });
          on(el, '#np', 'click', e => { e.preventDefault(); close(); patientModal(null, p => apptModal(Object.assign({}, o, { patientId: p.id }), done)); });
        }
        $('#am-ok', el).addEventListener('click', () => {
          const v = A.formData(f);
          if (!pid) return err(f, `${T.patient} seçin`);
          if (!v.time) return err(f, 'Bu gün için boş saat yok, başka gün seçin');
          if (edit) {
            DB.set('appts', edit.id, { prov: v.prov, date: v.date, time: v.time, note: v.note || '' });
            toast('Randevu güncellendi'); close(); done && done(); return;
          }
          let procId, t;
          const w = wSel.value;
          if (w.startsWith('proc:')) { const pr = DB.get('procs', w.slice(5)); procId = pr.id; t = pr.t; }
          else {
            const tt = tr(w.slice(2)); t = tt.id;
            const visits = tt.visitsRange ? tt.visitsRange[0] : tt.visits;
            procId = DB.add('procs', { patientId: pid, t, tooth: v.tooth ? +v.tooth : null, prov: v.prov, price: tt.perVisit ? tt.price * visits : tt.price, visits, done: 0, status: 'planned', created: A.today(), doneAt: null, note: '' }).id;
          }
          DB.add('appts', { patientId: pid, prov: v.prov, t, procId, date: v.date, time: v.time, status: 'planned', note: v.note || '', by: ctx.user.id });
          toast(`Randevu oluşturuldu · ${A.relDay(v.date)} ${v.time}`); close(); done && done();
        });
      }
    });
    return m;
  }

  function apptDetail(a, done) {
    const p = Q.patient(a.patientId), t = tr(a.t), pr = a.procId && DB.get('procs', a.procId);
    const canEdit = ctx.role !== 'patient';
    modal({
      title: `${A.relDay(a.date)}, ${a.time}`,
      body: `<div class="stack">
        <div class="between"><div><div style="font-weight:500;font-size:16px">${esc(Q.pName(p))}</div><div class="muted small">#${p.no} · ${esc(A.fmtPhone(p.phone))}</div></div>${tag(a.status)}</div>
        <dl class="kv">
          <dt>${esc(T.treatment)}</dt><dd>${esc(t.name)} ${pr && pr.tooth ? toothTag(pr.tooth) : ''}</dd>
          ${pr ? `<dt>İlerleme</dt><dd class="mono small">${pr.done}/${pr.visits} seans</dd>` : ''}
          <dt>${esc(T.provider)}</dt><dd>${esc(Q.provName(a.prov))}</dd>
          <dt>Tarih</dt><dd>${esc(A.fmtLong(a.date))} · <span class="mono">${a.time}</span></dd>
          <dt>Süre</dt><dd>${esc(t.dur)}</dd>
          ${a.note && (ctx.clinical || !C.features.scales || ctx.role === 'patient') ? `<dt>Not</dt><dd class="sec">${esc(a.note)}</dd>` : ''}
          <dt>Oluşturan</dt><dd class="muted small">${a.by === 'online' ? 'Online randevu' : a.by === 'seed' ? 'Klinik' : a.by === 'patient' ? T.patient : esc(Q.provName(a.by))}</dd>
        </dl>
        ${a.status === 'planned' && canEdit ? `<div class="note" id="pay-box"><label class="check" style="flex:1"><input type="checkbox" id="pay-now" checked><span>Tamamlarken seans ücretini tahsil et${pr ? ` · <b class="num">${money(Math.round(pr.price / pr.visits / 50) * 50)}</b>` : ''}</span></label><select class="select input" id="pay-m" style="width:140px;height:32px">${METHODS.map(x => `<option>${x}</option>`).join('')}</select></div>` : ''}
      </div>`,
      foot: canEdit ? `
        ${a.status === 'planned' ? `<button class="btn btn-text-neg" id="ad-cancel" style="margin-right:auto">İptal et</button><button class="btn btn-quiet" id="ad-move">Saati değiştir</button><button class="btn btn-primary" id="ad-done">${icon('check')}Tamamlandı</button>` : ''}
        ${a.status !== 'planned' ? `<a class="btn btn-quiet" href="#/hasta/${p.id}" data-close>${esc(T.patient)} kartı</a>` : `<a class="btn btn-ghost" href="#/hasta/${p.id}" data-close>Kart</a>`}`
        : '<button class="btn btn-quiet" data-close>Kapat</button>',
      onMount(el, close) {
        on(el, '#ad-cancel', 'click', async () => { close(); if (await confirmBox(`${Q.pName(p)} için ${A.fmtDay(a.date)} ${a.time} randevusu iptal edilecek.`, { ok: 'Randevuyu iptal et', danger: true })) { DB.set('appts', a.id, { status: 'cancelled', cancelledBy: ctx.user.id }); toast('Randevu iptal edildi'); done && done(); } });
        on(el, '#ad-move', 'click', () => { close(); apptModal({ edit: a }, done); });
        on(el, '#ad-done', 'click', () => { A.completeAppt(a, $('#pay-now', el) && $('#pay-now', el).checked, $('#pay-m', el) && $('#pay-m', el).value); toast('Randevu tamamlandı'); close(); done && done(); });
      }
    });
  }

  function patientModal(existing, done) {
    const p = existing || {};
    modal({
      title: existing ? 'Bilgileri düzenle' : `Yeni ${T.patientL}`,
      body: `<form class="stack" id="pm" novalidate>
        <div class="grid-2"><label class="field"><span>Ad</span><input class="input" name="name" value="${esc(p.name || '')}"></label><label class="field"><span>Soyad</span><input class="input" name="surname" value="${esc(p.surname || '')}"></label></div>
        <div class="grid-2"><label class="field"><span>Cep telefonu</span><input class="input" name="phone" type="tel" value="${esc(p.phone ? A.fmtPhone(p.phone) : '')}" placeholder="05XX XXX XX XX"></label><label class="field"><span>E-posta <small>isteğe bağlı</small></span><input class="input" name="email" type="email" value="${esc(p.email || '')}"></label></div>
        <div class="grid-2"><label class="field"><span>Doğum tarihi</span><input class="input" name="birth" type="date" value="${esc(p.birth || '')}"></label><label class="field"><span>Cinsiyet</span><select class="select input" name="gender"><option value="">Belirtilmedi</option><option value="K" ${p.gender === 'K' ? 'selected' : ''}>Kadın</option><option value="E" ${p.gender === 'E' ? 'selected' : ''}>Erkek</option></select></label></div>
        <div class="grid-2"><label class="field"><span>Alerji</span><input class="input" name="allergies" value="${esc(p.allergies || '')}" placeholder="Yok"></label><label class="field"><span>Kronik hastalık ve ilaçlar</span><input class="input" name="chronic" value="${esc(p.chronic || '')}" placeholder="Yok"></label></div>
        <div class="err" hidden></div></form>`,
      foot: `<button class="btn btn-quiet" data-close>Vazgeç</button><button class="btn btn-primary" id="pm-ok">Kaydet</button>`,
      onMount(el, close) {
        $('#pm-ok', el).addEventListener('click', () => {
          const f = $('#pm', el), v = A.formData(f), ph = A.normPhone(v.phone);
          if (!v.name || !v.surname) return err(f, 'Ad ve soyad gerekli');
          if (ph.length !== 10) return err(f, 'Geçerli bir cep telefonu yazın');
          const dup = Q.byPhone(ph); if (dup && dup.id !== p.id) return err(f, `Bu numara ${Q.pName(dup)} adına kayıtlı (#${dup.no})`);
          const data = { name: v.name, surname: v.surname, phone: ph, email: v.email, birth: v.birth, gender: v.gender, allergies: v.allergies || 'Yok', chronic: v.chronic || 'Yok' };
          let out;
          if (existing) out = DB.set('patients', p.id, data);
          else out = DB.add('patients', Object.assign({ no: nextNo(), password: '', account: false, google: false, notes: '', since: A.today() }, data));
          toast(existing ? 'Bilgiler kaydedildi' : `${T.patient} kaydı oluşturuldu · #${out.no}`); close(); done && done(out);
        });
      }
    });
  }

  function procModal(pid, existing, done) {
    const pr = existing || {};
    modal({
      title: existing ? `${T.proc} düzenle` : `${T.proc} ekle`,
      body: `<form class="stack" id="prm" novalidate>
        <label class="field"><span>${esc(T.treatment)}</span><select class="select input" name="t">${C.treatments.map(t => `<option value="${t.id}" ${pr.t === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
        ${C.features.teeth ? `<div class="field" id="pr-teeth"><span>Diş <small>şemadan seçin</small></span>${A.odontogram(pid, { pick: true, selected: pr.tooth })}<input type="hidden" name="tooth" value="${pr.tooth || ''}"></div>` : ''}
        <div class="grid-3"><label class="field"><span>${esc(T.provider)}</span><select class="select input" name="prov">${Q.providers().map(u => `<option value="${u.id}" ${pr.prov === u.id ? 'selected' : ''}>${esc(u.name + ' ' + u.surname)}</option>`).join('')}</select></label>
          <label class="field"><span>Seans</span><input class="input num" type="number" min="1" max="60" name="visits" value="${pr.visits || ''}"></label>
          <label class="field"><span>Ücret (₺)</span><input class="input num" type="number" min="0" step="50" name="price" value="${pr.price || ''}"></label></div>
        ${existing ? `<label class="field"><span>Durum</span><select class="select input" name="status">${['planned', 'active', 'done'].map(s => `<option value="${s}" ${pr.status === s ? 'selected' : ''}>${A.STATUS[s][0]}</option>`).join('')}</select></label>` : ''}
        <label class="field"><span>Not <small>isteğe bağlı</small></span><textarea class="input" name="note" rows="2">${esc(pr.note || '')}</textarea></label>
        ${existing ? '' : '<label class="check"><input type="checkbox" name="book" checked><span>Kaydettikten sonra randevu ver</span></label>'}
        <div class="err" hidden></div></form>`,
      foot: `${existing ? `<button class="btn btn-text-neg" id="pr-del" style="margin-right:auto">Sil</button>` : ''}<button class="btn btn-quiet" data-close>Vazgeç</button><button class="btn btn-primary" id="pr-ok">Kaydet</button>`,
      onMount(el, close) {
        const f = $('#prm', el);
        const fillPrice = () => { const t = tr(f.t.value); const vis = t.visitsRange ? t.visitsRange[0] : t.visits; f.visits.value = vis; f.price.value = t.perVisit ? t.price * vis : t.price; const tf = $('#pr-teeth', el); if (tf) tf.hidden = !t.teeth; const ps = Q.providers().find(u => A.canDo(u.id, t.id)); if (ps && !A.canDo(f.prov.value, t.id)) f.prov.value = ps.id; };
        if (!existing) fillPrice(); else { const tf = $('#pr-teeth', el); if (tf) tf.hidden = !tr(pr.t).teeth; }
        f.t.addEventListener('change', fillPrice);
        f.visits.addEventListener('change', () => { const t = tr(f.t.value); if (t.perVisit) f.price.value = t.price * (+f.visits.value || 1); });
        $$('button.odo-t', el).forEach(b => b.addEventListener('click', () => { const n = +b.dataset.tooth; const cur = +f.tooth.value; f.tooth.value = cur === n ? '' : n; $$('button.odo-t', el).forEach(x => x.classList.toggle('is-sel', +x.dataset.tooth === +f.tooth.value)); }));
        on(el, '#pr-del', 'click', async () => { close(); if (await confirmBox(`${tName(pr.t)} ${T.planL || 'plandan'} silinecek. Bu işleme bağlı ileri tarihli randevular da iptal edilir.`, { ok: 'Sil', danger: true })) { DB.all('appts').filter(a => a.procId === pr.id && a.status === 'planned').forEach(a => a.status = 'cancelled'); DB.del('procs', pr.id); toast(`${T.proc} silindi`); done && done(); } });
        $('#pr-ok', el).addEventListener('click', () => {
          const v = A.formData(f); const t = tr(v.t);
          if (t.teeth && !v.tooth && C.features.teeth && !confirm('Diş seçilmedi. Yine de kaydedilsin mi?')) return;
          const data = { t: t.id, tooth: v.tooth ? +v.tooth : null, prov: v.prov, visits: Math.max(1, +v.visits || 1), price: Math.max(0, +v.price || 0), note: v.note || '' };
          if (existing) { data.status = v.status; if (v.status === 'done') { data.done = data.visits; data.doneAt = pr.doneAt || A.today(); } DB.set('procs', pr.id, data); toast('Kaydedildi'); close(); done && done(); return; }
          const np = DB.add('procs', Object.assign({ patientId: pid, done: 0, status: 'planned', created: A.today(), doneAt: null }, data));
          toast(`${T.proc} eklendi`); close(); done && done();
          if (v.book) apptModal({ patientId: pid, procId: np.id, prov: np.prov }, done);
        });
      }
    });
  }

  function payModal(pid, done) {
    const fixed = !!pid;
    modal({
      title: 'Ödeme al',
      body: `<form class="stack" id="pym" novalidate>
        ${fixed ? `<div class="note">${icon('user')}<span><b>${esc(Q.pName(Q.patient(pid)))}</b> · kalan <b class="num">${money(Q.balance(pid).due)}</b></span></div>` : `<label class="field"><span>${esc(T.patient)}</span>${patientPicker()}</label>`}
        <label class="field"><span>${esc(T.proc)}</span><select class="select input" name="proc"></select></label>
        <div class="grid-2"><label class="field"><span>Tutar (₺)</span><input class="input num" type="number" min="1" step="50" name="amount"></label><label class="field"><span>Yöntem</span><select class="select input" name="method">${METHODS.map(x => `<option>${x}</option>`).join('')}</select></label></div>
        <label class="field"><span>Tarih</span><input class="input" type="date" name="date" value="${A.today()}"></label>
        <div class="err" hidden></div></form>`,
      foot: `<button class="btn btn-quiet" data-close>Vazgeç</button><button class="btn btn-primary" id="py-ok">Ödemeyi kaydet</button>`,
      onMount(el, close) {
        const f = $('#pym', el);
        const fill = () => {
          const id = pid; f.proc.innerHTML = '<option value="">Genel ödeme</option>' + (id ? Q.procsOf(id).map(p => `<option value="${p.id}">${esc(procLabel(p))}</option>`).join('') : '');
          if (id) f.amount.value = Q.balance(id).due || '';
        };
        fill();
        if (!fixed) f.patient.addEventListener('change', () => { const p = picked(f.patient.value); pid = p ? p.id : null; fill(); });
        $('#py-ok', el).addEventListener('click', () => {
          const v = A.formData(f);
          if (!pid) return err(f, `${T.patient} seçin`);
          if (!(+v.amount > 0)) return err(f, 'Tutar girin');
          DB.add('pays', { patientId: pid, procId: v.proc || null, amount: Math.round(+v.amount), date: v.date || A.today(), method: v.method, by: ctx.user.id });
          toast(`${money(+v.amount)} tahsil edildi`); close(); done && done();
        });
      }
    });
  }

  function imageModal(pid, done) {
    modal({
      title: C.features.xray ? 'Röntgen ekle' : 'Belge ekle',
      body: `<form class="stack" id="im" novalidate>
        <div class="grid-2"><label class="field"><span>Tür</span><select class="select input" name="kind">${['Panoramik', 'Periapikal', 'Bitewing', 'Ağız içi fotoğraf'].map(x => `<option>${x}</option>`).join('')}</select></label>
        <label class="field"><span>Diş</span><select class="select input" name="tooth"><option value="">—</option>${FDI.map(n => `<option>${n}</option>`).join('')}</select></label></div>
        <label class="field"><span>Tarih</span><input class="input" type="date" name="date" value="${A.today()}"></label>
        <label class="field"><span>Dosya <small>JPG ya da PNG, en fazla 1,5 MB</small></span><input class="input" type="file" name="file" accept="image/*" style="padding-top:7px"><small>Dosya seçmezseniz cihazdan gelen dijital kayıt olarak eklenir</small></label>
        <label class="field"><span>Not</span><input class="input" name="note" placeholder="Örn. 36 kök ucu kontrol"></label>
        <div class="err" hidden></div></form>`,
      foot: `<button class="btn btn-quiet" data-close>Vazgeç</button><button class="btn btn-primary" id="im-ok">Ekle</button>`,
      onMount(el, close) {
        const f = $('#im', el);
        $('#im-ok', el).addEventListener('click', () => {
          const v = A.formData(f); const file = f.file.files[0];
          if ((v.kind === 'Periapikal' || v.kind === 'Bitewing') && !v.tooth && !file) return err(f, 'Periapikal ve bitewing için diş seçin');
          const save = src => { DB.add('images', { patientId: pid, kind: v.kind, date: v.date, tooth: v.tooth ? +v.tooth : null, seed: Math.floor(Math.random() * 99999), note: v.note || '', src: src || null }); toast('Görüntü eklendi'); close(); done && done(); };
          if (!file) return save(null);
          if (file.size > 1.5 * 1024 * 1024) return err(f, 'Dosya 1,5 MB’tan büyük');
          const rd = new FileReader(); rd.onload = () => save(rd.result); rd.readAsDataURL(file);
        });
      }
    });
  }

  function viewImage(img) {
    const p = Q.patient(img.patientId);
    const hl = [...new Set([img.tooth, ...Q.procsOf(p.id).filter(x => x.tooth && x.status !== 'done').map(x => x.tooth)].filter(Boolean))];
    let labels = true;
    modal({
      title: `${img.kind} · ${A.fmtDate(img.date)}`, wide: true,
      body: `<div class="stack"><div class="xr ${imgKind(img.kind)}" id="vx" style="max-height:64vh;${img.kind !== 'Panoramik' && !img.src ? 'max-width:420px;margin:0 auto;width:100%' : ''}">${A.xrayFor(img, { labels, highlight: hl })}</div>
        <div class="between"><div class="small sec">${esc(Q.pName(p))} · #${p.no}${img.tooth ? ' · Diş ' + img.tooth : ''}${img.note ? ' · ' + esc(img.note) : ''}</div>
        ${img.src ? '' : '<label class="check"><input type="checkbox" id="lb" checked><span>Diş numaraları</span></label>'}</div></div>`,
      foot: `<button class="btn btn-quiet" id="dl">${icon('download')}İndir</button><button class="btn btn-primary" data-close>Kapat</button>`,
      onMount(el) {
        on(el, '#lb', 'change', e => { labels = e.target.checked; $('#vx', el).innerHTML = A.xrayFor(img, { labels, highlight: labels ? hl : [] }); });
        $('#dl', el).addEventListener('click', () => {
          const name = `${A.slug(p.name + p.surname)}-${img.kind.toLowerCase()}-${img.date}`;
          if (img.src) { const a = document.createElement('a'); a.href = img.src; a.download = name; a.click(); return; }
          A.downloadFile(name + '.svg', $('#vx svg', el).outerHTML, 'image/svg+xml');
        });
      }
    });
  }

  function scaleModal(pid, done) {
    modal({
      title: 'Ölçek sonucu ekle',
      body: `<form class="stack" id="sm"><label class="field"><span>Tarih</span><input class="input" type="date" name="date" value="${A.today()}"></label>
        <div class="grid-2"><label class="field"><span>PHQ-9 <small>0–27</small></span><input class="input num" type="number" min="0" max="27" name="phq"></label><label class="field"><span>GAD-7 <small>0–21</small></span><input class="input num" type="number" min="0" max="21" name="gad"></label></div><div class="err" hidden></div></form>`,
      foot: `<button class="btn btn-quiet" data-close>Vazgeç</button><button class="btn btn-primary" id="sm-ok">Kaydet</button>`,
      onMount(el, close) {
        $('#sm-ok', el).addEventListener('click', () => {
          const f = $('#sm', el), v = A.formData(f);
          if (v.phq === '' || v.gad === '' || +v.phq > 27 || +v.gad > 21 || +v.phq < 0 || +v.gad < 0) return err(f, 'Puanları aralıkta girin');
          DB.add('scales', { patientId: pid, date: v.date, phq: +v.phq, gad: +v.gad }); toast('Ölçek kaydedildi'); close(); done && done();
        });
      }
    });
  }

  /* ---------------- Panel iskeleti ---------------- */
  function shell(nav) {
    const u = ctx.user;
    document.body.innerHTML = `<div class="shell">
      <aside class="side" id="side">
        <a class="logo" href="index.html">${icon(C.logoIcon || 'tooth', 20)}<span>${esc(C.name)}</span></a>
        <div class="side-who"><span class="avatar">${esc(A.initials(u.name, u.surname))}</span><div><b>${esc((u.title ? u.title + ' ' : '') + u.name + ' ' + u.surname)}</b><span>${esc(ctx.owner ? 'İşletme sahibi' : u.job)}</span></div></div>
        <nav class="nav" id="nav" aria-label="Panel menüsü">${nav.map(n => n.label ? `<a href="#/${n.id}" data-nav="${n.id}">${icon(n.icon)}<span>${esc(n.label)}</span>${n.count != null ? `<span class="cnt">${n.count}</span>` : ''}</a>` : `<div class="nav-l">${esc(n.section)}</div>`).join('')}</nav>
        <div class="side-foot nav">
          <a href="index.html">${icon('home')}<span>Web sitesi</span></a>
          ${ctx.owner ? `<a href="#" id="reset">${icon('settings')}<span>Demo verisini sıfırla</span></a>` : ''}
          <a href="#" id="logout">${icon('logout')}<span>Çıkış yap</span></a>
        </div>
      </aside>
      <div class="main"><header class="topbar"><button class="icon-btn side-toggle" id="st" aria-label="Menüyü aç">${icon('menu', 18)}</button><div id="tb" class="row-flex" style="gap:12px;flex-wrap:nowrap;min-width:0"></div><div class="topbar-act" id="tba"></div></header>
      <main class="content" id="view"></main></div></div>`;
    $('#logout').addEventListener('click', e => { e.preventDefault(); Auth.out(); });
    on(document, '#reset', 'click', async e => { e.preventDefault(); if (await confirmBox('Tüm değişiklikler silinir ve örnek veriler yeniden oluşturulur.', { ok: 'Sıfırla', danger: true })) { DB.reset(); location.href = 'giris.html?rol=hekim'; } });
    $('#st').addEventListener('click', () => $('#side').classList.toggle('open'));
    document.addEventListener('click', e => { const s = $('#side'); if (s && s.classList.contains('open') && !s.contains(e.target) && !e.target.closest('#st')) s.classList.remove('open'); });
  }
  function top(title, actions = '', crumb = '') {
    $('#tb').innerHTML = (crumb ? `<a class="crumb" href="${crumb[0]}">${icon('chev-l')}${esc(crumb[1])}</a><span class="muted">/</span>` : '') + `<h1>${esc(title)}</h1>`;
    $('#tba').innerHTML = actions;
    document.title = `${title} · ${C.name}`;
  }
  function router(views, def) {
    const go = () => {
      const h = location.hash.replace(/^#\/?/, '') || def;
      const [name, arg] = h.split('/');
      const v = views[name] || views[def];
      $$('#nav a').forEach(a => a.toggleAttribute('aria-current', a.dataset.nav === name || (name === 'hasta' && a.dataset.nav === 'hastalar')));
      if ($$('#nav a[aria-current]').length) $$('#nav a[aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
      const el = $('#view'); el.innerHTML = '';
      $('#side').classList.remove('open');
      v(el, arg);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', go);
    go();
    return go;
  }
  const rerender = () => window.dispatchEvent(new HashChangeEvent('hashchange'));

  /* ---------------- Görünümler ---------------- */
  let calDate = A.today();
  function vCalendar(el) {
    top('Takvim', `<button class="btn btn-primary btn-sm" id="add-a">${icon('plus')}Randevu ekle</button>`);
    $('#add-a').addEventListener('click', () => apptModal({ date: calDate >= A.today() ? calDate : A.today() }, rerender));
    const provs = Q.providers();
    const d = A.parse(calDate), o = C.open[d.getDay()];
    const rowh = C.slotMin === 30 ? 32 : 60;
    const open = o || [9, 18];
    const rows = (open[1] - open[0]) * 60 / C.slotMin;
    const appts = DB.all('appts').filter(a => a.date === calDate);
    const cnt = appts.filter(a => a.status !== 'cancelled').length;
    const times = []; for (let m = open[0] * 60; m < open[1] * 60; m += 60) times.push(`<span style="top:${(m - open[0] * 60) / C.slotMin * rowh}px">${A.fromMin(m)}</span>`);
    const nowM = new Date().getHours() * 60 + new Date().getMinutes();
    const nowLine = calDate === A.today() && o && nowM > open[0] * 60 && nowM < open[1] * 60 ? `<div class="now-line" style="top:${(nowM - open[0] * 60) / C.slotMin * rowh}px"></div>` : '';
    el.innerHTML = `
      <div class="between" style="margin-bottom:16px;flex-wrap:wrap">
        <div class="row-flex"><button class="icon-btn" id="prev" aria-label="Önceki gün">${icon('chev-l', 18)}</button><button class="btn btn-quiet btn-sm" id="tod">Bugün</button><button class="icon-btn" id="next" aria-label="Sonraki gün">${icon('chev-r', 18)}</button><h2 style="font-size:17px;margin-left:8px">${esc(A.fmtLong(calDate))}</h2></div>
        <div class="row-flex"><span class="muted small">${cnt} randevu</span><input type="date" class="input" style="width:168px;height:32px" id="dpick" value="${calDate}" aria-label="Tarih seç"></div>
      </div>
      <div class="card" style="overflow:hidden"><div class="cal" style="--cols:${provs.length};--rowh:${rowh}px">
        <div class="cal-head"><div></div>${provs.map(u => `<div><span class="avatar" style="width:24px;height:24px;font-size:11px">${esc(A.initials(u.name, u.surname))}</span>${esc(Q.provName(u.id))}</div>`).join('')}</div>
        <div class="cal-body" style="height:${rows * rowh}px;position:relative">
          <div class="cal-times">${times.join('')}</div>
          ${provs.map(u => {
            const works = o && (!u.workDays || u.workDays.includes(d.getDay()));
            const evs = appts.filter(a => a.prov === u.id).sort((a, b) => a.status === 'cancelled' ? -1 : 1).map(a => {
              const t = tr(a.t), p = Q.patient(a.patientId), pr = a.procId && DB.get('procs', a.procId);
              const y = (A.toMin(a.time) - open[0] * 60) / C.slotMin * rowh, h = (t.slots || 1) * rowh;
              return `<button class="ev ${a.status}" data-a="${a.id}" style="top:${y + 2}px;height:${h - 4}px" title="${esc(a.time + ' ' + Q.pName(p) + ' · ' + t.name)}">${h > 40 ? `<b>${esc(Q.pName(p))}</b><span><span class="mono">${a.time}</span> · ${esc(t.name)}${pr && pr.tooth ? ' · ' + pr.tooth : ''}</span>` : `<b><span class="mono" style="font-weight:400">${a.time}</span> ${esc(Q.pName(p))}</b>`}</button>`;
            }).join('');
            return `<div class="cal-col ${works ? '' : 'closed'}" data-p="${u.id}">${works ? evs : `<div class="cal-closed">${o ? 'Çalışmıyor' : 'Klinik kapalı'}</div>`}</div>`;
          }).join('')}
          ${nowLine}
        </div></div></div>
      <p class="muted xs" style="margin-top:12px">Boş bir alana tıklayarak o saate randevu ekleyebilirsiniz</p>`;
    const setD = ds => { calDate = ds; rerender(); };
    $('#prev').addEventListener('click', () => setD(A.ymd(A.addDays(A.parse(calDate), -1))));
    $('#next').addEventListener('click', () => setD(A.ymd(A.addDays(A.parse(calDate), 1))));
    $('#tod').addEventListener('click', () => setD(A.today()));
    $('#dpick').addEventListener('change', e => e.target.value && setD(e.target.value));
    $$('.ev', el).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); apptDetail(DB.get('appts', b.dataset.a), rerender); }));
    $$('.cal-col:not(.closed)', el).forEach(c => c.addEventListener('click', e => {
      if (e.target.closest('.ev')) return;
      const r = c.getBoundingClientRect(); const i = Math.floor((e.clientY - r.top) / rowh);
      const time = A.fromMin(open[0] * 60 + i * C.slotMin);
      if (calDate < A.today()) return toast('Geçmiş bir güne randevu eklenemez', 'neg');
      apptModal({ prov: c.dataset.p, date: calDate, time }, rerender);
    }));
  }

  const listState = { range: 'upcoming', prov: '', q: '', limit: 60 };
  function vAppts(el) {
    top('Randevular', `<button class="btn btn-primary btn-sm" id="add-a">${icon('plus')}Randevu ekle</button>`);
    $('#add-a').addEventListener('click', () => apptModal({}, rerender));
    const S = listState;
    el.innerHTML = `<div class="toolbar">
        <div class="seg" role="tablist">${[['today', 'Bugün'], ['upcoming', 'Yaklaşan'], ['past', 'Geçmiş'], ['cancelled', 'İptal']].map(([k, l]) => `<button data-r="${k}" aria-selected="${S.range === k}">${l}</button>`).join('')}</div>
        <select class="select input" id="f-prov" style="width:200px;height:40px"><option value="">Tüm ${esc(T.providers.toLocaleLowerCase('tr-TR'))}</option>${Q.providers().map(u => `<option value="${u.id}" ${S.prov === u.id ? 'selected' : ''}>${esc(Q.provName(u.id))}</option>`).join('')}</select>
        <div class="input-ic">${icon('search')}<input class="input" id="f-q" placeholder="${esc(T.patient)} ara" value="${esc(S.q)}"></div>
      </div><div class="card" id="tbl"></div>`;
    const draw = () => {
      const td = A.today(), q = S.q.toLocaleLowerCase('tr-TR');
      let rows = DB.all('appts').filter(a => {
        if (S.prov && a.prov !== S.prov) return false;
        if (S.range === 'today') return a.date === td;
        if (S.range === 'upcoming') return a.status === 'planned' && a.date >= td;
        if (S.range === 'past') return a.date < td && a.status !== 'cancelled' || a.status === 'done';
        return a.status === 'cancelled';
      });
      if (q) rows = rows.filter(a => { const p = Q.patient(a.patientId); return (Q.pName(p) + ' ' + p.phone + ' ' + p.no).toLocaleLowerCase('tr-TR').includes(q); });
      rows.sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
      if (S.range === 'past' || S.range === 'cancelled') rows.reverse();
      const total = rows.length; rows = rows.slice(0, S.limit);
      $('#tbl', el).innerHTML = total ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tarih</th><th>Saat</th><th>${esc(T.patient)}</th><th>${esc(T.treatment)}</th><th class="hide-sm">${esc(T.provider)}</th><th>Durum</th><th class="r"></th></tr></thead><tbody>
        ${rows.map(a => { const p = Q.patient(a.patientId), pr = a.procId && DB.get('procs', a.procId); return `<tr class="click" data-a="${a.id}"><td>${esc(A.relDay(a.date))}</td><td class="mono num">${a.time}</td><td class="strong">${esc(Q.pName(p))}</td><td>${pr && pr.tooth ? toothTag(pr.tooth) + ' ' : ''}${esc(tName(a.t))}</td><td class="hide-sm sec">${esc(Q.provName(a.prov))}</td><td>${tag(a.status)}</td>
          <td class="r" style="white-space:nowrap">${a.status === 'planned' ? `<button class="icon-btn" data-done="${a.id}" title="Tamamlandı" aria-label="Tamamlandı">${icon('check-c')}</button><button class="icon-btn" data-cancel="${a.id}" title="İptal et" aria-label="İptal et">${icon('x-c')}</button>` : ''}</td></tr>`; }).join('')}
        </tbody></table></div>${total > S.limit ? `<div style="padding:12px;text-align:center;border-top:1px solid var(--line)"><button class="btn btn-ghost btn-sm" id="more">${total - S.limit} randevu daha göster</button></div>` : ''}` : `<div class="empty">Bu filtrede randevu yok</div>`;
      $$('tr[data-a]', el).forEach(r => r.addEventListener('click', e => { if (e.target.closest('button')) return; apptDetail(DB.get('appts', r.dataset.a), draw); }));
      $$('[data-done]', el).forEach(b => b.addEventListener('click', () => { const a = DB.get('appts', b.dataset.done); A.completeAppt(a, true, 'Kredi kartı'); toast(`${Q.pName(Q.patient(a.patientId))} · tamamlandı, ödeme alındı`); draw(); }));
      $$('[data-cancel]', el).forEach(b => b.addEventListener('click', async () => { const a = DB.get('appts', b.dataset.cancel); if (await confirmBox(`${Q.pName(Q.patient(a.patientId))} · ${A.fmtDay(a.date)} ${a.time} iptal edilecek.`, { ok: 'İptal et', danger: true })) { DB.set('appts', a.id, { status: 'cancelled', cancelledBy: ctx.user.id }); toast('Randevu iptal edildi'); draw(); } }));
      on(el, '#more', 'click', () => { S.limit += 100; draw(); });
    };
    $$('[data-r]', el).forEach(b => b.addEventListener('click', () => { S.range = b.dataset.r; S.limit = 60; $$('[data-r]', el).forEach(x => x.setAttribute('aria-selected', x === b)); draw(); }));
    $('#f-prov').addEventListener('change', e => { S.prov = e.target.value; draw(); });
    $('#f-q').addEventListener('input', e => { S.q = e.target.value; S.limit = 60; draw(); });
    draw();
  }

  function indexes() {
    const I = {};
    const g = id => I[id] || (I[id] = { last: null, next: null, billed: 0, paid: 0, active: false });
    const td = A.today();
    DB.all('appts').forEach(a => { const x = g(a.patientId); if (a.status === 'done' && (!x.last || a.date > x.last)) x.last = a.date; if (a.status === 'planned' && a.date >= td && (!x.next || a.date + a.time < x.next.date + x.next.time)) x.next = a; });
    DB.all('procs').forEach(p => { const x = g(p.patientId); x.billed += A.billedOf(p); if (p.status !== 'done') x.active = true; });
    DB.all('pays').forEach(p => { g(p.patientId).paid += p.amount; });
    Object.values(I).forEach(x => x.due = Math.max(0, Math.round(x.billed - x.paid)));
    return id => I[id] || g(id);
  }

  const ptState = { q: '', f: 'all', limit: 50 };
  function vPatients(el) {
    top(T.patients, `<button class="btn btn-primary btn-sm" id="add-p">${icon('plus')}Yeni ${esc(T.patientL)}</button>`);
    $('#add-p').addEventListener('click', () => patientModal(null, p => { location.hash = '#/hasta/' + p.id; }));
    const S = ptState, ix = indexes();
    el.innerHTML = `<div class="toolbar">
      <div class="input-ic">${icon('search')}<input class="input" id="q" placeholder="Ad, telefon ya da no" value="${esc(S.q)}"></div>
      <div class="seg">${[['all', 'Tümü'], ['active', 'Devam eden'], ['due', 'Bakiyesi olan'], ['acc', 'Hesabı olan']].map(([k, l]) => `<button data-f="${k}" aria-selected="${S.f === k}">${l}</button>`).join('')}</div>
      <span class="muted small" id="cnt" style="margin-left:auto"></span></div><div class="card" id="tbl"></div>`;
    const draw = () => {
      const q = S.q.toLocaleLowerCase('tr-TR'), qd = A.digits(S.q);
      let rows = DB.all('patients').filter(p => {
        if (q && !((p.name + ' ' + p.surname).toLocaleLowerCase('tr-TR').includes(q) || (qd && (p.phone.includes(A.normPhone(qd)) || String(p.no).includes(qd))))) return false;
        const x = ix(p.id);
        if (S.f === 'active') return x.active || x.next;
        if (S.f === 'due') return x.due > 0;
        if (S.f === 'acc') return p.account;
        return true;
      });
      rows.sort((a, b) => { const A1 = ix(a.id), B1 = ix(b.id); const ka = (A1.next ? A1.next.date : '') || A1.last || a.since, kb = (B1.next ? B1.next.date : '') || B1.last || b.since; return ka < kb ? 1 : -1; });
      $('#cnt', el).textContent = `${rows.length} ${T.patientL}`;
      const total = rows.length; rows = rows.slice(0, S.limit);
      $('#tbl', el).innerHTML = total ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${esc(T.patient)}</th><th>Telefon</th><th class="hide-sm">Son ziyaret</th><th>Sonraki randevu</th><th class="r">Bakiye</th><th class="hide-sm">Giriş</th></tr></thead><tbody>
        ${rows.map(p => { const x = ix(p.id); return `<tr class="click" data-p="${p.id}"><td><div class="row-flex" style="flex-wrap:nowrap"><span class="avatar">${esc(A.initials(p.name, p.surname))}</span><div><div class="strong">${esc(Q.pName(p))}</div><div class="muted xs mono">#${p.no}</div></div></div></td>
          <td class="mono small num">${esc(A.fmtPhone(p.phone))}</td><td class="hide-sm sec">${x.last ? A.fmtDate(x.last) : '—'}</td><td>${x.next ? `${esc(A.relDay(x.next.date))} <span class="mono small">${x.next.time}</span>` : '<span class="muted">—</span>'}</td>
          <td class="r num ${x.due ? 'strong' : 'muted'}">${x.due ? money(x.due) : '—'}</td><td class="hide-sm muted small">${p.google ? 'Google' : p.account ? 'E-posta' : 'Telefon'}</td></tr>`; }).join('')}
        </tbody></table></div>${total > S.limit ? `<div style="padding:12px;text-align:center;border-top:1px solid var(--line)"><button class="btn btn-ghost btn-sm" id="more">${total - S.limit} kayıt daha göster</button></div>` : ''}` : `<div class="empty">Eşleşen ${esc(T.patientL)} yok</div>`;
      $$('tr[data-p]', el).forEach(r => r.addEventListener('click', () => { location.hash = '#/hasta/' + r.dataset.p; }));
      on(el, '#more', 'click', () => { S.limit += 100; draw(); });
    };
    $('#q').addEventListener('input', e => { S.q = e.target.value; S.limit = 50; draw(); });
    $$('[data-f]', el).forEach(b => b.addEventListener('click', () => { S.f = b.dataset.f; $$('[data-f]', el).forEach(x => x.setAttribute('aria-selected', x === b)); draw(); }));
    draw();
    if (!('ontouchstart' in window)) $('#q').focus();
  }

  /* Hasta kartı */
  const cardTab = {};
  function vPatient(el, pid) {
    const p = Q.patient(pid);
    if (!p) { el.innerHTML = `<div class="empty">Kayıt bulunamadı</div>`; return; }
    top(Q.pName(p), `<button class="btn btn-quiet btn-sm hide-sm" id="c-pay">${icon('wallet')}Ödeme al</button><button class="btn btn-quiet btn-sm" id="c-proc">${icon('plus')}${esc(T.proc)}</button><button class="btn btn-primary btn-sm" id="c-appt">${icon('calendar-plus')}Randevu</button>`, ['#/hastalar', T.patients]);
    const redraw = () => vPatient(el, pid);
    $('#c-pay').addEventListener('click', () => payModal(pid, redraw));
    $('#c-proc').addEventListener('click', () => procModal(pid, null, redraw));
    $('#c-appt').addEventListener('click', () => apptModal({ patientId: pid }, redraw));
    const tabs = [['genel', 'Genel'], ['plan', T.plan], ['randevu', 'Randevular']];
    if (C.features.xray) tabs.push(['rontgen', 'Röntgenler']);
    if (C.features.scales && ctx.clinical) tabs.push(['olcek', 'Ölçekler']);
    tabs.push(['odeme', 'Ödemeler'], ['not', C.features.scales ? 'Notlar' : 'Notlar']);
    const tab = cardTab[pid] || 'genel';
    const b = Q.balance(pid), appts = Q.apptsOf(pid), procs = Q.procsOf(pid), imgs = Q.imagesOf(pid);
    const ag = A.age(p.birth);
    el.innerHTML = `<div class="pt-head"><span class="avatar avatar-lg">${esc(A.initials(p.name, p.surname))}</span><div><h2>${esc(Q.pName(p))}</h2>
      <div class="pt-meta"><span class="mono">#${p.no}</span>${ag !== '' ? `<span>${ag} yaş</span>` : ''}<span>${icon('phone', 14)}<span class="mono">${esc(A.fmtPhone(p.phone))}</span></span>${p.email ? `<span>${icon('mail', 14)}${esc(p.email)}</span>` : ''}<span>${esc(A.fmtDate(p.since))}’den beri</span></div></div></div>
      <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${tab === k}">${esc(l)}</button>`).join('')}</div><div id="tab"></div>`;
    $$('[data-tab]', el).forEach(bt => bt.addEventListener('click', () => { cardTab[pid] = bt.dataset.tab; redraw(); }));
    const box = $('#tab', el);
    const next = Q.nextVisit(pid);
    const apptRow = a => { const pr = a.procId && DB.get('procs', a.procId); return `<div class="rowi click" data-a="${a.id}"><span class="rowi-time">${a.time}</span><div class="rowi-main"><b>${esc(A.relDay(a.date))} · ${esc(tName(a.t))}</b><span>${esc(Q.provName(a.prov))}${pr && pr.tooth ? ' · Diş ' + pr.tooth : ''}</span></div>${tag(a.status)}</div>`; };
    const bindAppts = () => $$('[data-a]', box).forEach(r => r.addEventListener('click', () => apptDetail(DB.get('appts', r.dataset.a), redraw)));
    const procTable = () => procs.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr>${C.features.teeth ? '<th>Diş</th>' : ''}<th>${esc(T.proc)}</th><th class="hide-sm">${esc(T.provider)}</th><th>İlerleme</th><th class="r">Ücret</th><th>Durum</th><th></th></tr></thead><tbody>
      ${procs.slice().sort((a, c) => (a.status === 'done') - (c.status === 'done') || (a.created < c.created ? 1 : -1)).map(pr => `<tr>${C.features.teeth ? `<td>${pr.tooth ? toothTag(pr.tooth) : '<span class="muted">—</span>'}</td>` : ''}<td class="strong">${esc(tName(pr.t))}${pr.note ? `<div class="muted xs" style="font-weight:400">${esc(pr.note)}</div>` : ''}</td><td class="hide-sm sec">${esc(Q.provName(pr.prov))}</td>
        <td><div class="prog"><div class="prog-bar"><i style="width:${pr.done / pr.visits * 100}%"></i></div>${pr.done}/${pr.visits}</div></td><td class="r num">${money(pr.price)}</td><td>${tag(pr.status)}</td><td class="r"><button class="icon-btn" data-edit="${pr.id}" aria-label="Düzenle">${icon('edit')}</button></td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">${esc(T.plan)} boş</div>`;
    const bindProcs = () => $$('[data-edit]', box).forEach(bt => bt.addEventListener('click', () => procModal(pid, DB.get('procs', bt.dataset.edit), redraw)));
    const infoCard = `<div class="card"><div class="card-h"><h3>Kişisel bilgiler</h3><button class="btn btn-ghost btn-sm" id="ed-p">${icon('edit')}Düzenle</button></div><div class="card-b"><dl class="kv">
        <dt>Doğum tarihi</dt><dd>${p.birth ? A.fmtDate(p.birth) : '—'}</dd><dt>Cinsiyet</dt><dd>${p.gender === 'K' ? 'Kadın' : p.gender === 'E' ? 'Erkek' : '—'}</dd>
        <dt>Alerji</dt><dd ${p.allergies && p.allergies !== 'Yok' ? 'class="strong" style="color:var(--neg-ink)"' : ''}>${esc(p.allergies || '—')}</dd><dt>Kronik</dt><dd>${esc(p.chronic || '—')}</dd>
        <dt>Panel girişi</dt><dd>${p.google ? 'Google hesabı' : p.account ? 'E-posta ve şifre' : 'Telefon kodu'}</dd></dl></div></div>`;
    const balCard = `<div class="card"><div class="card-h"><h3>Bakiye</h3><button class="btn btn-ghost btn-sm" id="pay2">Ödeme al</button></div><div class="card-b">
        <div class="stat-v num" style="margin:0">${money(b.due)}</div><div class="stat-d">kalan ödeme</div>
        <dl class="kv" style="margin-top:16px;grid-template-columns:1fr auto"><dt>Plan toplamı</dt><dd class="num r">${money(b.total)}</dd><dt>Yapılan işlemler</dt><dd class="num">${money(b.billed)}</dd><dt>Ödenen</dt><dd class="num">${money(b.paid)}</dd></dl></div></div>`;

    if (tab === 'genel') {
      const pan = imgs.find(i => i.kind === 'Panoramik');
      const hl = procs.filter(x => x.tooth && x.status !== 'done').map(x => x.tooth);
      let left = '';
      if (C.features.xray) {
        left = `<div class="card"><div class="card-h"><h3>Son panoramik</h3><span class="muted xs mono">${pan ? A.fmtDate(pan.date) : ''}</span></div><div class="card-b">${pan ? `<button class="shot" style="width:100%" data-img="${pan.id}"><div class="xr">${A.xrayFor(pan, { labels: true, highlight: hl })}</div></button>` : '<div class="empty">Panoramik röntgen yok</div>'}</div></div>
          <div class="card"><div class="card-h"><h3>Diş şeması</h3></div><div class="card-b">${A.odontogram(pid)}</div></div>`;
      } else if (C.features.scales && ctx.clinical) {
        const sc = DB.all('scales').filter(s => s.patientId === pid).sort((a, c) => a.date < c.date ? -1 : 1);
        left = `<div class="card"><div class="card-h"><h3>Ölçek seyri</h3><div class="legend"><span><i class="acc"></i>PHQ-9</span><span><i></i>GAD-7</span></div></div><div class="card-b" id="sc-ch">${sc.length ? '' : '<div class="empty">Henüz ölçek sonucu yok</div>'}</div></div>
          <div class="card"><div class="card-h"><h3>Son seans notları</h3></div><div class="rows">${appts.filter(a => a.status === 'done' && a.note).slice(-3).reverse().map(a => `<div class="rowi" style="align-items:flex-start"><span class="rowi-time small">${esc(A.fmtDate(a.date).slice(0, -5))}</span><div class="rowi-main"><span style="color:var(--text)">${esc(a.note)}</span></div></div>`).join('') || '<div class="empty">Not yok</div>'}</div></div>`;
        setTimeout(() => { const ch = $('#sc-ch'); if (ch && sc.length) A.lineChart(ch, { labels: sc.map(s => A.fmtDate(s.date).slice(0, -5)), series: [{ name: 'PHQ-9', values: sc.map(s => s.phq), accent: true, noArea: true }, { name: 'GAD-7', values: sc.map(s => s.gad) }], fmt: v => v, axis: v => Math.round(v), height: 220, max: 27, bands: [[0, 4, 'Minimal'], [10, 14, 'Orta']] }); });
      } else {
        left = `<div class="card"><div class="card-h"><h3>${esc(T.plan)}</h3></div>${procTable()}</div>`;
      }
      box.innerHTML = `<div class="dash-grid" style="margin-top:0"><div class="stack">${left}</div><div class="stack">
        <div class="card"><div class="card-h"><h3>Sonraki randevu</h3></div>${next ? `<div class="rows">${apptRow(next)}</div>` : `<div class="empty">Planlanmış randevu yok</div>`}</div>
        ${balCard}${infoCard}</div></div>`;
      bindAppts(); bindProcs();
      $$('[data-img]', box).forEach(bt => bt.addEventListener('click', () => viewImage(DB.get('images', bt.dataset.img))));
    }
    if (tab === 'plan') {
      box.innerHTML = `${C.features.teeth ? `<div class="card card-p" style="margin-bottom:16px">${A.odontogram(pid)}</div>` : ''}<div class="card"><div class="card-h"><h3>${esc(T.procs)}</h3><button class="btn btn-quiet btn-sm" id="np">${icon('plus')}${esc(T.proc)} ekle</button></div>${procTable()}</div>`;
      bindProcs(); $('#np', box).addEventListener('click', () => procModal(pid, null, redraw));
    }
    if (tab === 'randevu') {
      const up = appts.filter(a => a.status === 'planned' && a.date >= A.today()), past = appts.filter(a => !up.includes(a)).reverse();
      box.innerHTML = `<div class="stack"><div class="card"><div class="card-h"><h3>Yaklaşan</h3><button class="btn btn-quiet btn-sm" id="na">${icon('plus')}Randevu ekle</button></div><div class="rows">${up.map(apptRow).join('') || '<div class="empty">Yaklaşan randevu yok</div>'}</div></div>
        <div class="card"><div class="card-h"><h3>Geçmiş</h3><span class="muted xs">${past.length} kayıt</span></div><div class="rows">${past.map(apptRow).join('') || '<div class="empty">Geçmiş randevu yok</div>'}</div></div></div>`;
      bindAppts(); $('#na', box).addEventListener('click', () => apptModal({ patientId: pid }, redraw));
    }
    if (tab === 'rontgen') {
      box.innerHTML = `<div class="between" style="margin-bottom:16px"><span class="muted small">${imgs.length} görüntü</span><button class="btn btn-quiet btn-sm" id="ni">${icon('upload')}Röntgen ekle</button></div>
        ${imgs.length ? `<div class="gallery">${imgs.map(i => `<button class="shot" data-img="${i.id}"><div class="xr">${A.xrayFor(i, { labels: false, fit: 'meet' })}</div><div class="shot-m"><span>${esc(i.kind)}${i.tooth ? ' · ' + i.tooth : ''}</span><span class="muted mono xs">${A.fmtDate(i.date)}</span></div></button>`).join('')}</div>` : '<div class="card empty">Görüntü yok</div>'}`;
      $$('[data-img]', box).forEach(bt => bt.addEventListener('click', () => viewImage(DB.get('images', bt.dataset.img))));
      $('#ni', box).addEventListener('click', () => imageModal(pid, redraw));
    }
    if (tab === 'olcek') {
      const sc = DB.all('scales').filter(s => s.patientId === pid).sort((a, c) => a.date < c.date ? -1 : 1);
      box.innerHTML = `<div class="card"><div class="card-h"><h3>PHQ-9 ve GAD-7</h3><div class="row-flex"><div class="legend"><span><i class="acc"></i>PHQ-9 depresyon</span><span><i></i>GAD-7 kaygı</span></div><button class="btn btn-quiet btn-sm" id="ns">${icon('plus')}Sonuç ekle</button></div></div><div class="card-b" id="sc-ch">${sc.length ? '' : '<div class="empty">Henüz sonuç yok</div>'}</div>
        ${sc.length ? `<div class="tbl-wrap" style="border-top:1px solid var(--line)"><table class="tbl"><thead><tr><th>Tarih</th><th class="r">PHQ-9</th><th class="r">GAD-7</th></tr></thead><tbody>${sc.slice().reverse().map(s => `<tr><td>${A.fmtDate(s.date)}</td><td class="r num">${s.phq}</td><td class="r num">${s.gad}</td></tr>`).join('')}</tbody></table></div>` : ''}</div>`;
      if (sc.length) A.lineChart($('#sc-ch', box), { labels: sc.map(s => A.fmtDate(s.date).slice(0, -5)), series: [{ name: 'PHQ-9', values: sc.map(s => s.phq), accent: true, noArea: true }, { name: 'GAD-7', values: sc.map(s => s.gad) }], fmt: v => v, axis: v => Math.round(v), height: 260, max: 27, bands: [[0, 4, 'Minimal'], [10, 14, 'Orta'], [20, 27, 'Ağır']] });
      $('#ns', box).addEventListener('click', () => scaleModal(pid, redraw));
    }
    if (tab === 'odeme') {
      const pays = Q.paysOf(pid);
      box.innerHTML = `<div class="stats" style="grid-template-columns:repeat(3,1fr)"><div class="card stat"><div class="stat-l">Plan toplamı</div><div class="stat-v">${money(b.total)}</div></div><div class="card stat"><div class="stat-l">Ödenen</div><div class="stat-v">${money(b.paid)}</div></div><div class="card stat"><div class="stat-l">Kalan</div><div class="stat-v">${money(b.due)}</div><div class="stat-d">yapılan işlemlere göre</div></div></div>
        <div class="card section"><div class="card-h"><h3>Ödemeler</h3><button class="btn btn-quiet btn-sm" id="npay">${icon('plus')}Ödeme al</button></div>${pays.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tarih</th><th>${esc(T.proc)}</th><th>Yöntem</th><th class="r">Tutar</th></tr></thead><tbody>${pays.map(x => { const pr = x.procId && DB.get('procs', x.procId); return `<tr><td>${A.fmtDate(x.date)}</td><td>${pr ? (pr.tooth ? toothTag(pr.tooth) + ' ' : '') + esc(tName(pr.t)) : '<span class="muted">Genel</span>'}</td><td class="sec">${esc(x.method)}</td><td class="r num strong">${money(x.amount)}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">Ödeme yok</div>'}</div>`;
      $('#npay', box).addEventListener('click', () => payModal(pid, redraw));
    }
    if (tab === 'not') {
      const sess = C.features.scales && ctx.clinical ? appts.filter(a => a.status === 'done').reverse() : [];
      box.innerHTML = `<div class="stack"><div class="card"><div class="card-h"><h3>${esc(T.patient)} notları</h3><span class="muted xs">Yalnızca klinik ekibi görür</span></div><div class="card-b stack-sm"><textarea class="input" id="nt" rows="5" placeholder="Örn. randevu tercihleri, iletişim notları">${esc(p.notes || '')}</textarea><div><button class="btn btn-primary btn-sm" id="nt-s">Kaydet</button></div></div></div>
        ${sess.length ? `<div class="card"><div class="card-h"><h3>Seans notları</h3><span class="muted xs">Yalnızca terapist ve klinik sahibi görür</span></div><div class="rows">${sess.map(a => `<div class="rowi" style="align-items:flex-start"><span class="rowi-time small">${A.fmtDate(a.date).slice(0, -5)}</span><div class="rowi-main"><span style="color:var(--text)">${esc(a.note || '—')}</span><div class="muted xs">${esc(tName(a.t))} · ${esc(Q.provName(a.prov))}</div></div><button class="icon-btn" data-note="${a.id}" aria-label="Notu düzenle">${icon('edit')}</button></div>`).join('')}</div></div>` : ''}</div>`;
      $('#nt-s', box).addEventListener('click', () => { DB.set('patients', pid, { notes: $('#nt', box).value }); toast('Not kaydedildi'); });
      $$('[data-note]', box).forEach(bt => bt.addEventListener('click', () => { const a = DB.get('appts', bt.dataset.note); modal({ title: 'Seans notu', body: `<textarea class="input" id="sn" rows="6">${esc(a.note || '')}</textarea>`, foot: '<button class="btn btn-quiet" data-close>Vazgeç</button><button class="btn btn-primary" id="sn-ok">Kaydet</button>', onMount(m, close) { $('#sn-ok', m).addEventListener('click', () => { DB.set('appts', a.id, { note: $('#sn', m).value }); close(); toast('Not kaydedildi'); redraw(); }); } }); }));
    }
    on(box, '#ed-p', 'click', () => patientModal(p, redraw));
    on(box, '#pay2', 'click', () => payModal(pid, redraw));
  }

  /* ---------------- Hekim: genel bakış ---------------- */
  function monthSeries(n = 12) {
    const out = [];
    const now = new Date();
    for (let k = n - 1; k >= 0; k--) {
      const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
      const key = A.ymd(d).slice(0, 7);
      out.push({ key, label: A.MON3[d.getMonth()], full: `${A.MONTHS[d.getMonth()]} ${d.getFullYear()}`, rev: Q.monthSum('pays', key), exp: Q.monthSum('exps', key) });
    }
    return out;
  }
  function vOverview(el) {
    const now = new Date(), key = A.today().slice(0, 7);
    top(`${A.MONTHS[now.getMonth()]} ${now.getFullYear()}`, `<button class="btn btn-quiet btn-sm hide-sm" id="o-pay">${icon('wallet')}Ödeme al</button><button class="btn btn-primary btn-sm" id="add-a">${icon('plus')}Randevu ekle</button>`);
    $('#add-a').addEventListener('click', () => apptModal({}, rerender));
    $('#o-pay').addEventListener('click', () => payModal(null, rerender));
    // Son 30 gün: ay başında kira ve maaş düşüp gelir henüz birikmediği için takvim ayı yanıltır
    const d30 = A.ymd(A.addDays(now, -29)), d60 = A.ymd(A.addDays(now, -59)), tdy = A.today();
    const sumR = (coll, a, b) => DB.all(coll).filter(x => x.date >= a && x.date <= b).reduce((s, x) => s + x.amount, 0);
    const rev = sumR('pays', d30, tdy), exp = sumR('exps', d30, tdy);
    const prevRev = sumR('pays', d60, A.ymd(A.addDays(now, -30))), prevExp = sumR('exps', d60, A.ymd(A.addDays(now, -30)));
    const net = rev - exp, prevNet = prevRev - prevExp;
    const ix = indexes(); const dueTotal = DB.all('patients').reduce((s, p) => s + ix(p.id).due, 0);
    const dueN = DB.all('patients').filter(p => ix(p.id).due > 0).length;
    const chg = (a, b, good = 'up') => { if (!b) return '<span class="muted">geçen ay veri yok</span>'; const d = A.pct(a, b); const cls = d === 0 ? '' : (d > 0) === (good === 'up') ? 'up' : 'down'; return `<span class="${cls}">${d > 0 ? '+' : ''}${d}%</span> önceki 30 güne göre`; };
    const td = DB.all('appts').filter(a => a.date === A.today() && a.status !== 'cancelled').sort((a, b) => a.time < b.time ? -1 : 1);
    const ms = monthSeries(13).slice(0, 12), lm = ms[11];
    const byT = {};
    DB.all('pays').filter(x => x.date >= d30).forEach(x => { const pr = x.procId && DB.get('procs', x.procId); const k = pr ? tName(pr.t) : 'Genel'; byT[k] = (byT[k] || 0) + x.amount; });
    const rank = Object.entries(byT).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));
    const recent = DB.all('pays').slice().sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 8);
    el.innerHTML = `
      <div class="stats">
        <div class="card stat"><div class="stat-l">Tahsilat, son 30 gün</div><div class="stat-v">${money(rev)}</div><div class="stat-d">${chg(rev, prevRev)}</div></div>
        <div class="card stat"><div class="stat-l">Gider, son 30 gün</div><div class="stat-v">${money(exp)}</div><div class="stat-d">${chg(exp, prevExp, 'down')}</div></div>
        <div class="card stat"><div class="stat-l">Net kâr, son 30 gün</div><div class="stat-v ${net < 0 ? 'down' : ''}">${money(net)}</div><div class="stat-d">${esc(lm.full.split(' ')[0])} net ${money(lm.rev - lm.exp)} · marj %${lm.rev ? Math.round((lm.rev - lm.exp) / lm.rev * 100) : 0}</div></div>
        <div class="card stat"><div class="stat-l">Bekleyen tahsilat</div><div class="stat-v">${money(dueTotal)}</div><div class="stat-d">${dueN} ${esc(T.patientL)}</div></div>
      </div>
      <div class="dash-grid">
        <div class="card"><div class="card-h"><h2>Gelir ve gider, tamamlanan son 12 ay</h2><div class="legend"><span><i class="acc"></i>Tahsilat</span><span><i></i>Gider</span></div></div><div class="card-b" id="ch" style="padding:16px 16px 8px"></div></div>
        <div class="card"><div class="card-h"><h2>Bugün</h2><a class="link-acc small" href="#/takvim">Takvim ${icon('arrow', 14)}</a></div><div class="rows" style="max-height:340px;overflow:auto">${td.map(a => { const p = Q.patient(a.patientId); return `<div class="rowi click" data-a="${a.id}"><span class="rowi-time">${a.time}</span><div class="rowi-main"><b>${esc(Q.pName(p))}</b><span>${esc(tName(a.t))} · ${esc(Q.user(a.prov).name)}</span></div>${tag(a.status)}</div>`; }).join('') || '<div class="empty">Bugün randevu yok</div>'}</div></div>
      </div>
      <div class="dash-grid">
        <div class="card"><div class="card-h"><h2>Son tahsilatlar</h2><a class="link-acc small" href="#/finans">Finans ${icon('arrow', 14)}</a></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tarih</th><th>${esc(T.patient)}</th><th class="hide-sm">${esc(T.proc)}</th><th class="hide-sm">Yöntem</th><th class="r">Tutar</th></tr></thead><tbody>
          ${recent.map(x => { const p = Q.patient(x.patientId), pr = x.procId && DB.get('procs', x.procId); return `<tr class="click" data-p="${p.id}"><td>${esc(A.relDay(x.date))}</td><td class="strong">${esc(Q.pName(p))}</td><td class="hide-sm sec">${pr ? esc(tName(pr.t)) : 'Genel'}</td><td class="hide-sm sec">${esc(x.method)}</td><td class="r num strong">${money(x.amount)}</td></tr>`; }).join('')}</tbody></table></div></div>
        <div class="card"><div class="card-h"><h2>${esc(T.byType || 'Bu ay türlere göre')}</h2></div><div class="card-b">${rank.length ? A.rankList(rank) : '<div class="empty">Bu ay tahsilat yok</div>'}</div></div>
      </div>`;
    A.lineChart($('#ch', el), { labels: ms.map(m => m.label), series: Object.assign([{ name: 'Tahsilat', values: ms.map(m => m.rev), accent: true }, { name: 'Gider', values: ms.map(m => m.exp) }], { fullLabels: ms.map(m => m.full) }), height: 300 });
    $$('[data-a]', el).forEach(r => r.addEventListener('click', () => apptDetail(DB.get('appts', r.dataset.a), rerender)));
    $$('tr[data-p]', el).forEach(r => r.addEventListener('click', () => { location.hash = '#/hasta/' + r.dataset.p; }));
  }

  /* ---------------- Finans ---------------- */
  const finState = { tab: 'ozet', month: A.today().slice(0, 7) };
  function vFinance(el) {
    const S = finState;
    top('Finans', `<button class="btn btn-quiet btn-sm" id="f-exp">${icon('receipt')}Gider ekle</button><button class="btn btn-primary btn-sm" id="f-pay">${icon('wallet')}Ödeme al</button>`);
    $('#f-exp').addEventListener('click', () => expenseModal(rerender));
    $('#f-pay').addEventListener('click', () => payModal(null, rerender));
    const ms = monthSeries(13).reverse();
    el.innerHTML = `<div class="toolbar"><div class="seg">${[['ozet', 'Özet'], ['tahsilat', 'Tahsilatlar'], ['gider', 'Giderler']].map(([k, l]) => `<button data-t="${k}" aria-selected="${S.tab === k}">${l}</button>`).join('')}</div>
      ${S.tab !== 'ozet' ? `<select class="select input" id="mon" style="width:180px;height:40px">${ms.map(m => `<option value="${m.key}" ${S.month === m.key ? 'selected' : ''}>${m.full}</option>`).join('')}</select><button class="btn btn-ghost btn-sm" id="csv" style="margin-left:auto">${icon('download')}CSV indir</button>` : ''}</div><div id="fin"></div>`;
    $$('[data-t]', el).forEach(b => b.addEventListener('click', () => { S.tab = b.dataset.t; rerender(); }));
    on(el, '#mon', 'change', e => { S.month = e.target.value; rerender(); });
    const box = $('#fin', el);
    if (S.tab === 'ozet') {
      const yr = ms.slice(0, 12);
      const R = yr.reduce((s, m) => s + m.rev, 0), E = yr.reduce((s, m) => s + m.exp, 0);
      const cats = {}; DB.all('exps').filter(x => x.date >= yr[11].key).forEach(x => cats[x.cat] = (cats[x.cat] || 0) + x.amount);
      const ix = indexes(); const due = DB.all('patients').reduce((s, p) => s + ix(p.id).due, 0);
      box.innerHTML = `<div class="stats"><div class="card stat"><div class="stat-l">Tahsilat, son 12 ay</div><div class="stat-v">${money(R)}</div><div class="stat-d">Aylık ortalama ${money(R / 12)}</div></div>
        <div class="card stat"><div class="stat-l">Gider, son 12 ay</div><div class="stat-v">${money(E)}</div><div class="stat-d">Aylık ortalama ${money(E / 12)}</div></div>
        <div class="card stat"><div class="stat-l">Net kâr, son 12 ay</div><div class="stat-v">${money(R - E)}</div><div class="stat-d">Kâr marjı %${R ? Math.round((R - E) / R * 100) : 0}</div></div>
        <div class="card stat"><div class="stat-l">Bekleyen tahsilat</div><div class="stat-v">${money(due)}</div><div class="stat-d">Yapılmış ama ödenmemiş işlemler</div></div></div>
        <div class="dash-grid"><div class="card"><div class="card-h"><h2>Aylık kâr ve zarar</h2></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ay</th><th class="r">Tahsilat</th><th class="r">Gider</th><th class="r">Net</th><th class="r hide-sm">Marj</th></tr></thead><tbody>
          ${yr.map(m => `<tr class="click" data-m="${m.key}"><td class="strong">${m.full}</td><td class="r num">${money(m.rev)}</td><td class="r num sec">${money(m.exp)}</td><td class="r num strong ${m.rev - m.exp < 0 ? 'down' : ''}">${money(m.rev - m.exp)}</td><td class="r num hide-sm muted">${m.rev ? '%' + Math.round((m.rev - m.exp) / m.rev * 100) : '—'}</td></tr>`).join('')}</tbody></table></div></div>
        <div class="card"><div class="card-h"><h2>Gider kalemleri, son 12 ay</h2></div><div class="card-b">${A.rankList(Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value })))}</div></div></div>`;
      $$('tr[data-m]', box).forEach(r => r.addEventListener('click', () => { S.tab = 'tahsilat'; S.month = r.dataset.m; rerender(); }));
      return;
    }
    if (S.tab === 'tahsilat') {
      const rows = DB.all('pays').filter(x => x.date.startsWith(S.month)).sort((a, b) => a.date < b.date ? 1 : -1);
      const tot = rows.reduce((s, x) => s + x.amount, 0);
      const byM = {}; rows.forEach(x => byM[x.method] = (byM[x.method] || 0) + x.amount);
      box.innerHTML = `<div class="dash-grid" style="margin-top:0"><div class="card"><div class="card-h"><h2>${rows.length} tahsilat</h2><span class="num strong">${money(tot)}</span></div>${rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tarih</th><th>${esc(T.patient)}</th><th class="hide-sm">${esc(T.proc)}</th><th class="hide-sm">Yöntem</th><th class="r">Tutar</th></tr></thead><tbody>
        ${rows.map(x => { const p = Q.patient(x.patientId), pr = x.procId && DB.get('procs', x.procId); return `<tr class="click" data-p="${p.id}"><td>${A.fmtDate(x.date)}</td><td class="strong">${esc(Q.pName(p))}</td><td class="hide-sm sec">${pr ? (pr.tooth ? toothTag(pr.tooth) + ' ' : '') + esc(tName(pr.t)) : 'Genel'}</td><td class="hide-sm sec">${esc(x.method)}</td><td class="r num strong">${money(x.amount)}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">Bu ay tahsilat yok</div>'}</div>
        <div class="card"><div class="card-h"><h2>Ödeme yöntemleri</h2></div><div class="card-b">${A.rankList(Object.entries(byM).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value })))}</div></div></div>`;
      $$('tr[data-p]', box).forEach(r => r.addEventListener('click', () => { location.hash = '#/hasta/' + r.dataset.p; }));
      $('#csv').addEventListener('click', () => A.downloadFile(`tahsilatlar-${S.month}.csv`, A.csv([['Tarih', T.patient, 'Hasta no', T.proc, 'Yöntem', 'Tutar'], ...rows.map(x => { const p = Q.patient(x.patientId), pr = x.procId && DB.get('procs', x.procId); return [x.date, Q.pName(p), p.no, pr ? tName(pr.t) : 'Genel', x.method, x.amount]; })]), 'text/csv'));
      return;
    }
    const rows = DB.all('exps').filter(x => x.date.startsWith(S.month)).sort((a, b) => a.date < b.date ? 1 : -1);
    const tot = rows.reduce((s, x) => s + x.amount, 0);
    const cats = {}; rows.forEach(x => cats[x.cat] = (cats[x.cat] || 0) + x.amount);
    box.innerHTML = `<div class="dash-grid" style="margin-top:0"><div class="card"><div class="card-h"><h2>${rows.length} gider</h2><span class="num strong">${money(tot)}</span></div>${rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tarih</th><th>Kategori</th><th class="hide-sm">Açıklama</th><th class="r">Tutar</th><th></th></tr></thead><tbody>
      ${rows.map(x => `<tr><td>${A.fmtDate(x.date)}</td><td class="strong">${esc(x.cat)}</td><td class="hide-sm sec">${esc(x.desc || '')}</td><td class="r num strong">${money(x.amount)}</td><td class="r"><button class="icon-btn" data-del="${x.id}" aria-label="Sil">${icon('trash')}</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Bu ay gider yok</div>'}</div>
      <div class="card"><div class="card-h"><h2>Kategoriler</h2></div><div class="card-b">${A.rankList(Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value })))}</div></div></div>`;
    $$('[data-del]', box).forEach(b => b.addEventListener('click', async () => { const x = DB.get('exps', b.dataset.del); if (await confirmBox(`${x.cat} · ${money(x.amount)} gideri silinecek.`, { ok: 'Sil', danger: true })) { DB.del('exps', x.id); toast('Gider silindi'); rerender(); } }));
    $('#csv').addEventListener('click', () => A.downloadFile(`giderler-${S.month}.csv`, A.csv([['Tarih', 'Kategori', 'Açıklama', 'Tutar'], ...rows.map(x => [x.date, x.cat, x.desc, x.amount])]), 'text/csv'));
  }
  function expenseModal(done) {
    modal({
      title: 'Gider ekle',
      body: `<form class="stack" id="em"><div class="grid-2"><label class="field"><span>Tarih</span><input class="input" type="date" name="date" value="${A.today()}"></label><label class="field"><span>Kategori</span><select class="select input" name="cat">${C.expenseCats.map(c => `<option>${c}</option>`).join('')}</select></label></div>
        <label class="field"><span>Açıklama</span><input class="input" name="desc" placeholder="Örn. ${esc((C.materialItems || ['Kırtasiye'])[0])}"></label><label class="field"><span>Tutar (₺)</span><input class="input num" type="number" min="1" name="amount"></label><div class="err" hidden></div></form>`,
      foot: `<button class="btn btn-quiet" data-close>Vazgeç</button><button class="btn btn-primary" id="em-ok">Kaydet</button>`,
      onMount(el, close) { $('#em-ok', el).addEventListener('click', () => { const f = $('#em', el), v = A.formData(f); if (!(+v.amount > 0)) return err(f, 'Tutar girin'); DB.add('exps', { date: v.date, cat: v.cat, desc: v.desc, amount: Math.round(+v.amount) }); toast('Gider eklendi'); close(); done && done(); }); }
    });
  }

  /* ---------------- Personel ---------------- */
  function vStaff(el) {
    top('Personel', `<button class="btn btn-primary btn-sm" id="add-s">${icon('plus')}Personel ekle</button>`);
    $('#add-s').addEventListener('click', () => staffModal(null, rerender));
    const us = DB.all('users');
    const pay = us.filter(u => u.active !== false).reduce((s, u) => s + (u.salary || 0), 0);
    el.innerHTML = `<div class="stats" style="grid-template-columns:repeat(3,1fr)"><div class="card stat"><div class="stat-l">Çalışan</div><div class="stat-v">${us.filter(u => u.active !== false).length}</div><div class="stat-d">${us.filter(u => u.provider && u.active !== false).length} ${esc(T.providerL)}</div></div>
      <div class="card stat"><div class="stat-l">Aylık maaş yükü</div><div class="stat-v">${money(pay)}</div><div class="stat-d">SGK ve vergi hariç</div></div>
      <div class="card stat"><div class="stat-l">Bu ay tamamlanan randevu</div><div class="stat-v">${DB.all('appts').filter(a => a.status === 'done' && a.date.startsWith(A.today().slice(0, 7))).length}</div><div class="stat-d">tüm ${esc(T.providers.toLocaleLowerCase('tr-TR'))}</div></div></div>
      <div class="card section"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ad soyad</th><th>Görev</th><th>E-posta</th><th>Telefon</th><th class="r hide-sm">Maaş</th><th class="hide-sm">Durum</th><th></th></tr></thead><tbody>
      ${us.map(u => `<tr><td><div class="row-flex" style="flex-wrap:nowrap"><span class="avatar">${esc(A.initials(u.name, u.surname))}</span><div><div class="strong">${esc((u.title ? u.title + ' ' : '') + u.name + ' ' + u.surname)}</div><div class="muted xs">${u.since ? A.fmtDate(u.since) + '’den beri' : ''}</div></div></div></td>
        <td class="sec">${esc(u.role === 'owner' ? 'İşletme sahibi · ' + (u.job || '').split('·').pop().trim() : u.job)}</td><td><a class="small" href="mailto:${esc(u.email)}">${esc(u.email)}</a></td><td class="mono small num"><a href="tel:${esc(u.phone)}">${esc(A.fmtPhone(u.phone))}</a></td>
        <td class="r num hide-sm">${u.salary ? money(u.salary) : '<span class="muted">—</span>'}</td><td class="hide-sm">${u.active === false ? '<span class="tag tag-cancel">Pasif</span>' : '<span class="tag tag-ok">Aktif</span>'}</td>
        <td class="r"><button class="icon-btn" data-u="${u.id}" aria-label="Düzenle">${icon('edit')}</button></td></tr>`).join('')}</tbody></table></div></div>`;
    $$('[data-u]', el).forEach(b => b.addEventListener('click', () => staffModal(DB.get('users', b.dataset.u), rerender)));
  }
  function staffModal(u, done) {
    const x = u || { workDays: [1, 2, 3, 4, 5] };
    const self = u && u.id === ctx.user.id;
    modal({
      title: u ? 'Personeli düzenle' : 'Personel ekle',
      body: `<form class="stack" id="sf" novalidate>
        <div class="grid-3"><label class="field"><span>Unvan</span><input class="input" name="title" value="${esc(x.title || '')}" placeholder="İsteğe bağlı"></label><label class="field"><span>Ad</span><input class="input" name="name" value="${esc(x.name || '')}"></label><label class="field"><span>Soyad</span><input class="input" name="surname" value="${esc(x.surname || '')}"></label></div>
        <label class="field"><span>Görev</span><input class="input" name="job" value="${esc(x.job || '')}" placeholder="Örn. ${esc(C.jobExample || 'Diş hekimi asistanı')}"></label>
        <div class="grid-2"><label class="field"><span>E-posta</span><input class="input" type="email" name="email" value="${esc(x.email || '')}"></label><label class="field"><span>Telefon</span><input class="input" type="tel" name="phone" value="${esc(x.phone ? A.fmtPhone(x.phone) : '')}"></label></div>
        <div class="grid-2"><label class="field"><span>Aylık maaş (₺)</span><input class="input num" type="number" min="0" step="500" name="salary" value="${x.salary || ''}"></label><label class="field"><span>${u ? 'Yeni şifre' : 'Giriş şifresi'}</span><input class="input" type="text" name="password" placeholder="${u ? 'Değiştirmek için yazın' : 'En az 6 karakter'}" autocomplete="off"></label></div>
        <label class="check"><input type="checkbox" name="provider" ${x.provider ? 'checked' : ''}><span>${esc(T.provider)}. Takvimde sütunu olur ve randevu alır</span></label>
        <div class="field" id="wd" ${x.provider ? '' : 'hidden'}><span>Çalışma günleri</span><div class="row-flex">${[1, 2, 3, 4, 5, 6].map(d => `<label class="check" style="align-items:center"><input type="checkbox" name="wd${d}" ${(x.workDays || []).includes(d) ? 'checked' : ''}><span>${A.DAY3[d]}</span></label>`).join('')}</div></div>
        ${u && !self ? `<label class="check"><input type="checkbox" name="inactive" ${x.active === false ? 'checked' : ''}><span>Hesabı pasif yap. Panele giremez</span></label>` : ''}
        <div class="err" hidden></div></form>`,
      foot: `${u && !self ? `<button class="btn btn-text-neg" id="sf-del" style="margin-right:auto">Sil</button>` : ''}<button class="btn btn-quiet" data-close>Vazgeç</button><button class="btn btn-primary" id="sf-ok">Kaydet</button>`,
      onMount(el, close) {
        const f = $('#sf', el);
        f.provider.addEventListener('change', () => { $('#wd', el).hidden = !f.provider.checked; });
        on(el, '#sf-del', 'click', async () => { close(); const busy = DB.all('appts').some(a => a.prov === u.id && a.status === 'planned' && a.date >= A.today()); if (await confirmBox(`${u.name} ${u.surname} silinecek.${busy ? ' İleri tarihli randevuları var, önce başka bir ' + T.providerL + 'e aktarın ya da pasif yapın.' : ''}`, { ok: 'Sil', danger: true })) { if (busy) { DB.set('users', u.id, { active: false }); toast('Randevuları olduğu için pasif yapıldı'); } else { DB.del('users', u.id); toast('Personel silindi'); } done && done(); } });
        $('#sf-ok', el).addEventListener('click', () => {
          const v = A.formData(f);
          if (!v.name || !v.surname) return err(f, 'Ad ve soyad gerekli');
          if (!/^\S+@\S+\.\S+$/.test(v.email)) return err(f, 'E-posta adresi geçersiz');
          const dup = Q.staffByEmail(v.email); if (dup && (!u || dup.id !== u.id)) return err(f, 'Bu e-posta başka bir personelde kayıtlı');
          if (!u && (v.password || '').length < 6) return err(f, 'Şifre en az 6 karakter olmalı');
          if (u && v.password && v.password.length < 6) return err(f, 'Şifre en az 6 karakter olmalı');
          const data = { title: v.title, name: v.name, surname: v.surname, job: v.job, email: v.email, phone: A.normPhone(v.phone), salary: +v.salary || 0, provider: !!v.provider, workDays: [1, 2, 3, 4, 5, 6].filter(d => v['wd' + d]) };
          if (v.password) data.password = v.password;
          if (u && !self) data.active = !v.inactive;
          if (u) DB.set('users', u.id, data); else DB.add('users', Object.assign({ role: 'staff', active: true, since: A.today(), bio: '' }, data));
          toast(u ? 'Kaydedildi' : `${v.name} ${v.surname} eklendi`); close(); done && done();
        });
      }
    });
  }

  /* ---------------- Sayfalar ---------------- */
  P.owner = function () {
    const u = Auth.require(['owner']); if (!u) return;
    ctx = { role: 'owner', user: u, owner: true, clinical: true };
    const today = DB.all('appts').filter(a => a.date === A.today() && a.status !== 'cancelled').length;
    shell([
      { id: 'genel', label: 'Genel bakış', icon: 'grid' },
      { id: 'takvim', label: 'Takvim', icon: 'calendar', count: today },
      { id: 'randevular', label: 'Randevular', icon: 'list' },
      { id: 'hastalar', label: T.patients, icon: 'users', count: DB.all('patients').length },
      { section: 'İşletme' },
      { id: 'finans', label: 'Finans', icon: 'wallet' },
      { id: 'personel', label: 'Personel', icon: 'briefcase', count: DB.all('users').filter(x => x.active !== false).length }
    ]);
    router({ genel: vOverview, takvim: vCalendar, randevular: vAppts, hastalar: vPatients, hasta: vPatient, finans: vFinance, personel: vStaff }, 'genel');
  };
  P.staff = function () {
    const u = Auth.require(['staff', 'owner']); if (!u) return;
    if (u.role === 'owner') { location.replace('doktor.html'); return; }
    ctx = { role: 'staff', user: u, owner: false, clinical: !C.features.scales || !!u.provider };
    const today = DB.all('appts').filter(a => a.date === A.today() && a.status !== 'cancelled').length;
    shell([
      { id: 'takvim', label: 'Bugün', icon: 'calendar', count: today },
      { id: 'randevular', label: 'Randevular', icon: 'list' },
      { id: 'hastalar', label: T.patients, icon: 'users', count: DB.all('patients').length }
    ]);
    calDate = A.today();
    router({ takvim: vCalendar, randevular: vAppts, hastalar: vPatients, hasta: vPatient }, 'takvim');
  };

  /* ---------------- Hasta paneli ---------------- */
  P.patient = function () {
    const me = Auth.require(['patient']); if (!me) return;
    ctx = { role: 'patient', user: me, owner: false, clinical: false };
    const pid = me.id;
    const tabs = [['ozet', 'Özet'], ['randevular', 'Randevular'], ['plan', T.plan]];
    if (C.features.xray) tabs.push(['rontgen', 'Röntgenler']);
    tabs.push(['odemeler', 'Ödemeler'], ['bilgiler', 'Bilgilerim']);
    document.body.innerHTML = `<header class="pp-h"><div class="wrap pp-h-in">
        <a class="logo" href="index.html">${icon(C.logoIcon || 'tooth', 20)}<span>${esc(C.name)}</span></a>
        <nav class="pp-tabs" id="nav" aria-label="Panel menüsü">${tabs.map(([k, l]) => `<a href="#/${k}" data-nav="${k}">${esc(l)}</a>`).join('')}</nav>
        <div class="row-flex" style="margin-left:auto;flex-wrap:nowrap"><span class="avatar" title="${esc(Q.pName(me))}">${esc(A.initials(me.name, me.surname))}</span><button class="icon-btn" id="logout" aria-label="Çıkış yap" title="Çıkış yap">${icon('logout', 18)}</button><button class="icon-btn menu-btn" id="pmenu" aria-label="Menü" style="display:none">${icon('menu', 18)}</button></div></div>
        <div class="site-drawer" id="pdrawer" hidden>${tabs.map(([k, l]) => `<a href="#/${k}">${esc(l)}</a>`).join('')}</div></header>
      <main class="wrap pp" id="view"></main>`;
    $('#logout').addEventListener('click', Auth.out.bind(Auth));
    const pm = $('#pmenu'), pd = $('#pdrawer');
    if (window.matchMedia('(max-width: 900px)').matches) pm.style.display = 'inline-grid';
    pm.addEventListener('click', () => { pd.hidden = !pd.hidden; });
    $$('a', pd).forEach(a => a.addEventListener('click', () => { pd.hidden = true; }));

    const views = {};
    const title = (h, act = '') => `<div class="pp-title"><div><h1>${esc(h)}</h1><div class="pt-meta"><span>${esc(Q.pName(me))}</span><span class="mono">#${me.no}</span></div></div>${act}</div>`;
    const bookBtn = `<a class="btn btn-primary" href="randevu.html">${icon('calendar-plus')}Randevu al</a>`;
    const cancel = async a => {
      const hrs = (new Date(a.date + 'T' + a.time) - new Date()) / 36e5;
      const ok = await confirmBox(`${A.fmtLong(a.date)} ${a.time} · ${tName(a.t)} randevunuz iptal edilecek.${hrs < 24 ? ' Randevuya 24 saatten az kaldı, mümkünse kliniği de arayın.' : ''}`, { ok: 'Randevuyu iptal et', danger: true, title: 'Randevu iptali' });
      if (!ok) return;
      DB.set('appts', a.id, { status: 'cancelled', cancelledBy: 'patient' });
      toast('Randevunuz iptal edildi'); rerender();
    };
    const upRow = a => { const pr = a.procId && DB.get('procs', a.procId); return `<div class="rowi"><span class="rowi-time">${a.time}</span><div class="rowi-main"><b>${esc(A.relDay(a.date))} · ${esc(tName(a.t))}${pr && pr.tooth ? ' · Diş ' + pr.tooth : ''}</b><span>${esc(Q.provName(a.prov))}</span></div><button class="icon-btn" data-ics="${a.id}" title="Takvime ekle" aria-label="Takvime ekle">${icon('calendar-plus')}</button><button class="btn btn-ghost btn-sm btn-text-neg" data-cx="${a.id}">İptal et</button></div>`; };
    const bindRows = root => {
      $$('[data-cx]', root).forEach(b => b.addEventListener('click', () => cancel(DB.get('appts', b.dataset.cx))));
      $$('[data-ics]', root).forEach(b => b.addEventListener('click', () => A.downloadFile('randevu.ics', A.ics(DB.get('appts', b.dataset.ics)), 'text/calendar')));
    };
    const planRows = () => { const ps = Q.procsOf(pid).sort((a, b) => (a.status === 'done') - (b.status === 'done')); return ps.length ? ps.map(pr => `<div class="rowi">${C.features.teeth ? `<span style="width:40px;flex:none">${pr.tooth ? toothTag(pr.tooth) : ''}</span>` : ''}<div class="rowi-main"><b>${esc(tName(pr.t))}</b><span>${esc(Q.provName(pr.prov))}</span></div><div class="prog hide-sm"><div class="prog-bar"><i style="width:${pr.done / pr.visits * 100}%"></i></div>${pr.done}/${pr.visits}</div>${tag(pr.status)}</div>`).join('') : `<div class="empty">${esc(T.plan)} henüz oluşturulmadı</div>`; };

    views.ozet = el => {
      const up = Q.upcoming(pid), n = up[0], b = Q.balance(pid), img = Q.imagesOf(pid)[0];
      const pr = n && n.procId && DB.get('procs', n.procId);
      el.innerHTML = title('Özet', bookBtn) + (n ? `
        <div class="card next"><div class="next-date"><small>Sonraki randevu</small><b>${esc(A.relDay(n.date) === 'Bugün' || A.relDay(n.date) === 'Yarın' ? A.relDay(n.date) : A.fmtDay(n.date))}</b><span class="mono">${n.time}</span></div>
          <div><div style="font-weight:500;font-size:17px">${esc(tName(n.t))}${pr && pr.tooth ? ' ' + toothTag(pr.tooth) : ''}</div><div class="sec small" style="margin-top:4px">${esc(Q.provName(n.prov))} · ${esc(tr(n.t).dur)}</div><div class="muted small" style="margin-top:4px">${esc(C.address)}, ${esc(C.district)}</div></div>
          <div class="row-flex"><button class="btn btn-quiet" data-ics="${n.id}">${icon('calendar-plus')}Takvime ekle</button><button class="btn btn-ghost btn-text-neg" data-cx="${n.id}">İptal et</button></div></div>`
        : `<div class="card card-p between"><div><div style="font-weight:500">Planlanmış randevunuz yok</div><div class="sec small">Kontrol için yılda bir muayene önerilir</div></div>${bookBtn}</div>`) +
        `<div class="pp-grid"><div class="card"><div class="card-h"><h2>${esc(T.plan)}</h2><a class="link-acc small" href="#/plan">Tümü ${icon('arrow', 14)}</a></div><div class="rows">${planRows()}</div></div>
          <div class="stack" style="gap:16px">
            <div class="card"><div class="card-h"><h2>Ödeme durumu</h2><a class="link-acc small" href="#/odemeler">Ayrıntı ${icon('arrow', 14)}</a></div><div class="card-b"><div class="stat-v" style="margin:0">${money(b.due)}</div><div class="stat-d">kalan ödeme · plan toplamı ${money(b.total)}</div></div></div>
            ${C.features.xray && img ? `<div class="card"><div class="card-h"><h2>Son röntgen</h2><span class="muted xs mono">${A.fmtDate(img.date)}</span></div><div class="card-b"><button class="shot" style="width:100%" data-img="${img.id}"><div class="xr ${imgKind(img.kind)}" style="${img.kind !== 'Panoramik' ? 'max-height:240px' : ''}">${A.xrayFor(img, { labels: img.kind === 'Panoramik' })}</div><div class="shot-m"><span>${esc(img.kind)}${img.tooth ? ' · Diş ' + img.tooth : ''}</span><span class="link-acc">Büyüt</span></div></button></div></div>` : ''}
          </div></div>` +
        (up.length > 1 ? `<div class="card section"><div class="card-h"><h2>Diğer yaklaşan randevular</h2></div><div class="rows">${up.slice(1).map(upRow).join('')}</div></div>` : '');
      bindRows(el);
      $$('[data-img]', el).forEach(b => b.addEventListener('click', () => viewImage(DB.get('images', b.dataset.img))));
    };
    views.randevular = el => {
      const up = Q.upcoming(pid), past = Q.apptsOf(pid).filter(a => !up.includes(a)).reverse();
      el.innerHTML = title('Randevular', bookBtn) + `<div class="card"><div class="card-h"><h2>Yaklaşan</h2></div><div class="rows">${up.map(upRow).join('') || '<div class="empty">Yaklaşan randevunuz yok</div>'}</div></div>
        <div class="card section"><div class="card-h"><h2>Geçmiş</h2></div><div class="rows">${past.map(a => { const pr = a.procId && DB.get('procs', a.procId); return `<div class="rowi"><span class="rowi-time">${a.time}</span><div class="rowi-main"><b>${esc(A.fmtDate(a.date))} · ${esc(tName(a.t))}${pr && pr.tooth ? ' · Diş ' + pr.tooth : ''}</b><span>${esc(Q.provName(a.prov))}</span></div>${tag(a.status)}</div>`; }).join('') || '<div class="empty">Geçmiş randevu yok</div>'}</div></div>`;
      bindRows(el);
    };
    views.plan = el => {
      const b = Q.balance(pid);
      el.innerHTML = title(T.plan) + (C.features.teeth ? `<div class="card card-p" style="margin-bottom:16px">${A.odontogram(pid)}</div>` : '') + `<div class="card"><div class="card-h"><h2>${esc(T.procs)}</h2><span class="muted small">Toplam <b class="num" style="color:var(--text)">${money(b.total)}</b></span></div><div class="rows">${planRows()}</div></div>
        <p class="muted small" style="margin-top:16px">Planla ilgili sorularınızı bir sonraki randevunuzda ${esc(T.providerL)}inize sorabilirsiniz.</p>`;
    };
    views.rontgen = el => {
      const imgs = Q.imagesOf(pid);
      el.innerHTML = title('Röntgenler') + (imgs.length ? `<div class="gallery">${imgs.map(i => `<button class="shot" data-img="${i.id}"><div class="xr">${A.xrayFor(i, { fit: 'meet' })}</div><div class="shot-m"><span>${esc(i.kind)}${i.tooth ? ' · Diş ' + i.tooth : ''}</span><span class="muted mono xs">${A.fmtDate(i.date)}</span></div></button>`).join('')}</div>` : '<div class="card empty">Henüz röntgeniniz yok. İlk muayenede panoramik röntgen çekilir</div>');
      $$('[data-img]', el).forEach(b => b.addEventListener('click', () => viewImage(DB.get('images', b.dataset.img))));
    };
    views.odemeler = el => {
      const b = Q.balance(pid), pays = Q.paysOf(pid);
      el.innerHTML = title('Ödemeler') + `<div class="stats" style="grid-template-columns:repeat(3,1fr)"><div class="card stat"><div class="stat-l">Plan toplamı</div><div class="stat-v">${money(b.total)}</div></div><div class="card stat"><div class="stat-l">Ödenen</div><div class="stat-v">${money(b.paid)}</div></div><div class="card stat"><div class="stat-l">Kalan</div><div class="stat-v">${money(b.due)}</div><div class="stat-d">yapılan işlemlere göre</div></div></div>
        <div class="card section"><div class="card-h"><h2>Ödeme geçmişi</h2></div>${pays.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tarih</th><th>${esc(T.proc)}</th><th>Yöntem</th><th class="r">Tutar</th></tr></thead><tbody>${pays.map(x => { const pr = x.procId && DB.get('procs', x.procId); return `<tr><td>${A.fmtDate(x.date)}</td><td>${pr ? esc(tName(pr.t)) : 'Genel'}</td><td class="sec">${esc(x.method)}</td><td class="r num strong">${money(x.amount)}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">Ödeme kaydı yok</div>'}</div>
        <p class="muted small" style="margin-top:16px">Ödemeler klinikte nakit, kart ya da havaleyle alınır.</p>`;
    };
    views.bilgiler = el => {
      const p = Q.patient(pid);
      el.innerHTML = title('Bilgilerim') + `<div class="pp-grid" style="margin-top:0"><div class="card"><div class="card-h"><h2>Kişisel bilgiler</h2></div><div class="card-b"><form class="stack" id="me" novalidate>
          <div class="grid-2"><label class="field"><span>Ad</span><input class="input" name="name" value="${esc(p.name)}"></label><label class="field"><span>Soyad</span><input class="input" name="surname" value="${esc(p.surname)}"></label></div>
          <div class="grid-2"><label class="field"><span>Cep telefonu</span><input class="input" name="phone" type="tel" value="${esc(A.fmtPhone(p.phone))}"></label><label class="field"><span>Doğum tarihi</span><input class="input" type="date" name="birth" value="${esc(p.birth || '')}"></label></div>
          <div class="grid-2"><label class="field"><span>Alerji</span><input class="input" name="allergies" value="${esc(p.allergies || '')}"></label><label class="field"><span>Kronik hastalık ve ilaçlar</span><input class="input" name="chronic" value="${esc(p.chronic || '')}"></label></div>
          <div class="err" hidden></div><div><button class="btn btn-primary">Kaydet</button></div></form></div></div>
        <div class="stack" style="gap:16px"><div class="card"><div class="card-h"><h2>Giriş yöntemi</h2></div><div class="card-b stack">
          ${p.account ? `<p class="sec small">${p.google ? 'Google hesabınızla' : 'E-posta ve şifreyle'} giriş yapabilirsiniz. Telefon koduyla giriş de açık.</p><dl class="kv"><dt>E-posta</dt><dd>${esc(p.email)}</dd></dl>`
            : `<p class="sec small">Şu an telefonunuza gelen kodla giriş yapıyorsunuz. İsterseniz e-posta ve şifre de ekleyebilirsiniz.</p>`}
          <form class="stack" id="acc" novalidate>${p.account ? '' : `<label class="field"><span>E-posta</span><input class="input" type="email" name="email" value="${esc(p.email || '')}"></label>`}
            <label class="field"><span>${p.password ? 'Yeni şifre' : 'Şifre'}</span><input class="input" type="password" name="password" minlength="6" autocomplete="new-password" placeholder="En az 6 karakter"></label>
            <div class="err" hidden></div><div><button class="btn btn-quiet">${p.account ? 'Şifreyi değiştir' : 'Hesap oluştur'}</button></div></form></div></div>
          <div class="card"><div class="card-h"><h2>Verileriniz</h2></div><div class="card-b stack-sm"><p class="sec small">KVKK kapsamında kayıtlı tüm bilgilerinizi indirebilirsiniz.</p><div><button class="btn btn-ghost btn-sm" id="exp">${icon('download')}Verilerimi indir</button></div></div></div></div></div>`;
      $('#me', el).addEventListener('submit', e => {
        e.preventDefault(); const v = A.formData(e.target), ph = A.normPhone(v.phone);
        if (!v.name || !v.surname) return err(e.target, 'Ad ve soyad gerekli');
        if (ph.length !== 10) return err(e.target, 'Geçerli bir cep telefonu yazın');
        const dup = Q.byPhone(ph); if (dup && dup.id !== pid) return err(e.target, 'Bu numara başka bir kayıtta kullanılıyor');
        DB.set('patients', pid, { name: v.name, surname: v.surname, phone: ph, birth: v.birth, allergies: v.allergies, chronic: v.chronic }); toast('Bilgileriniz kaydedildi');
      });
      $('#acc', el).addEventListener('submit', e => {
        e.preventDefault(); const v = A.formData(e.target);
        if (!p.account) { if (!/^\S+@\S+\.\S+$/.test(v.email || '')) return err(e.target, 'E-posta adresi geçersiz'); const em = Q.byEmail(v.email); if (em && em.id !== pid) return err(e.target, 'Bu e-posta başka bir hesapta'); }
        if ((v.password || '').length < 6) return err(e.target, 'Şifre en az 6 karakter olmalı');
        DB.set('patients', pid, Object.assign({ password: v.password, account: true }, p.account ? {} : { email: v.email }));
        toast(p.account ? 'Şifreniz değiştirildi' : 'Hesabınız oluşturuldu'); rerender();
      });
      $('#exp', el).addEventListener('click', () => {
        const data = { kisi: Object.assign({}, p, { password: undefined }), randevular: Q.apptsOf(pid), islemler: Q.procsOf(pid), odemeler: Q.paysOf(pid), goruntuler: Q.imagesOf(pid).map(i => Object.assign({}, i, { src: i.src ? '(dosya)' : undefined })) };
        A.downloadFile('verilerim.json', JSON.stringify(data, null, 2), 'application/json');
      });
    };
    const go = () => {
      const h = (location.hash.replace(/^#\/?/, '') || 'ozet').split('/')[0];
      const v = views[h] || views.ozet;
      $$('#nav a').forEach(a => a.dataset.nav === h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
      v($('#view'));
      document.title = `${(tabs.find(t => t[0] === h) || tabs[0])[1]} · ${C.name}`;
    };
    window.addEventListener('hashchange', go); go();
  };

  A.Pages = Object.assign(A.Pages || {}, P);
  document.addEventListener('DOMContentLoaded', () => { const pg = document.body.dataset.page; if (A.Pages[pg]) A.Pages[pg](); });
})();
