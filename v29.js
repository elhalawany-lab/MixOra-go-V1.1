/* MixOra CMD v2.12: Egyptian mix names "strength kg/cm2 / cement kg/m3" (e.g. 300/400).
   One-time, name-only rename of the existing saved mixes. Ids, links to sets/specimens and all other fields stay as they are.
   The old name is kept in the additive field old_name. Flag lives in its own localStorage key, not in the settings. */
(function () {
  const BY_ID = { 'imp-mix-c15-250': '150/250', 'imp-mix-c18-250': '180/250 XL', 'imp-mix-c20-300': '200/300', 'imp-mix-c25-325': '250/325', 'imp-mix-c25-350': '250/350', 'imp-mix-c30-400': '300/400 XL', 'imp-mix-c35-450': '350/450' };
  const BY_NAME = { 'C18': '180/250', 'C18- 250': '180/250', 'C20': '200/270', "C30'": '300/350', 'C35': '350/425', 'C30': '300/400' };
  const KEY = 'mixora-mixnames-v1';
  async function renameMixes() {
    if (localStorage.getItem(KEY)) return;
    const all = await dbAllRaw('mixes');
    for (const m of all) {
      const nn = BY_ID[m.id] || (!m.imported && BY_NAME[m.name]);
      if (!nn || m.name === nn) continue;
      await dbPutRaw('mixes', Object.assign({}, m, { old_name: m.name, name: nn, updated_at: nowIso() }));
    }
    localStorage.setItem(KEY, '1');
  }
  const orig = migrateAdmixToLiters;
  migrateAdmixToLiters = async function () { await orig(); try { await renameMixes(); } catch (e) { console.warn('mix rename', e); } };
})();

/* v2.12.2: the 35838 batching printout saved as its own mix.
   Additive and one-time: a fixed id, inserted only when it is not already there. It never overwrites
   the stored 350/425 mix, it is not linked to any cube results, and it takes no part in calibration. */
(function () {
  const KEY = 'mixora-print-35838-v1', ID = 'print-mix-35838';
  const REC = {
    id: ID, name: '350/425 (مطبوعة 35838)', grade: 35, cement_type: null,
    cement_kg: 425, water_l: 200, water_ext_l: 0, sand_kg: 680,
    gravel1_kg: 600, gravel2_kg: 500, gravel_kg: 1100, admixture_ml: 8.5, wc: 0.47,
    notes: 'من مطبوعة الخلط 35838 (الثلاثية - مشروع بروكسي): كلاس 350/425، كمية 9 م³، AGG1 600 + AGG2 500، رمل 680، ماء 200، ADD1 8.5، أسمنت CIM2 425. نوع الأسمنت مش مكتوب على المطبوعة. مش مربوطة بأي نتايج ولا داخلة في أي معايرة.'
  };
  async function addPrintout() {
    if (localStorage.getItem(KEY)) return;
    const all = await dbAllRaw('mixes');
    if (all.some(m => m.id === ID)) { localStorage.setItem(KEY, '1'); return; }
    await dbPut('mixes', Object.assign({ created_at: nowIso(), updated_at: nowIso() }, REC));
    localStorage.setItem(KEY, '1');
  }
  // v2.12.2: the same printout saved as a pour order. Fields the printout does not carry stay empty.
  const PKEY = 'mixora-pour-35838-v1', PID = 'pour-35838';
  async function addPour() {
    if (localStorage.getItem(PKEY)) return;
    const all = await dbAllRaw('pours');
    if (all.some(p => p.id === PID)) { localStorage.setItem(PKEY, '1'); return; }
    await dbPut('pours', {
      id: PID, created_at: nowIso(), updated_at: nowIso(),
      pour_no: '35838', date: '2026-12-05', mix_id: ID, mix_name: REC.name,
      vol: 45, waste_pct: 0, truck_m3: null, element: 'أعمدة',
      technician: null, time: null, shift: null, shift_overridden: false,
      plant_id: null, plant_name: null, company: 'الثلاثية', site: 'بروكسي',
      notes: 'أمر صبة 45 م³ - أعمدة (من العميل). العميل الثلاثية، المشروع بروكسي. من مطبوعة الخلط 35838 (كلاس 350/425): التذكرة 9 م³، وده كمية التذكرة مش إجمالي الأمر. الإجماليات المطبوعة للتذكرة: AGG1 5400، AGG2 4500، رمل 6120، ماء 1800، ADD1 76.5، أسمنت 3825، المجموع 21721.5. الناقص من المطبوعة: تاريخ الصبة، الوقت، الموقع، الفني، المحطة، سعة العربية، عدد التذاكر.',
      per_m3: { cement: 425, water: 200, sand: 680, admix: 8.5, gravel1: 600, gravel2: 500 }
    });
    localStorage.setItem(PKEY, '1');
  }
  // v2.12.2: the 6 cubes cast for this pour order, ages 7 and 28. No results yet, so they stay out of calibration.
  const SKEY = 'mixora-set-35838-v1', SID = 'set-print-35838';
  async function addSet() {
    if (localStorage.getItem(SKEY)) return;
    const all = await dbAllRaw('sets');
    if (all.some(x => x.id === SID)) { localStorage.setItem(SKEY, '1'); return; }
    await dbPut('sets', {
      id: SID, label: 'الثلاثية - بروكسي (مطبوعة 35838)', mix_id: ID, date: '2026-12-05',
      cast_count: 6, ages: '7,28', spec_shape: 'cube150', spec_factor: 1,
      project: 'بروكسي', pour_time: null, slump_mm: null, temp_c: null, diagnosis_text: '',
      unconfirmed: false, unconfirmed_fields: [],
      notes: '٦ مكعبات لأمر صبة 35838 (أعمدة، الثلاثية - بروكسي)، صب ٥/١٢/٢٠٢٦: ٣ مكعبات ٧ يوم (١٢/١٢) و٣ مكعبات ٢٨ يوم (٢/١/٢٠٢٧). مفيش نتايج لسه، فمش داخلة في أي معايرة.',
      created_at: nowIso(), updated_at: nowIso()
    });
    for (const pl of specimenPlanAges(6, '7,28')) await dbPut('specimens', mkSpec(SID, pl.age_days, pl.n, { shape: 'cube150', factor: 1 }));
    localStorage.setItem(SKEY, '1');
  }
  const orig = seedPlantMixes;
  seedPlantMixes = async function () { await orig(); try { await addPrintout(); await addPour(); await addSet(); } catch (e) { console.warn('printout mix', e); } };
})();

/* v2.12.3: link the approved cube sets to their factory mixes (user decision 6/12/2026).
   300/350 samples -> factory 300/350. The two 26/10 cement trials and كونكورد 19/10 -> factory 300/400.
   الهادي 25/10 -> factory 350/425 (strength 350 written; cement 425 from the reading note, not confirmed).
   350/400 samples and age-0 sets are left alone. One-time and reversible: the previous mix_id of every
   set it touches goes into localStorage "mixora-linklog-v1" before the change. A set is skipped when its
   target mix is not on the device. */
(function () {
  const KEY = 'mixora-links-v1', LOG = 'mixora-linklog-v1';
  const LINKS = [
    { id: 'imp-set-130a0b74', mix: '300/350', note: 'ربط بخلطة 300/350 (المصنع) بموافقة المستخدم — ٦/١٢/٢٠٢٦.' },
    { id: 'imp-set-7dc8427f', mix: '300/350', note: 'ربط بخلطة 300/350 (المصنع) بموافقة المستخدم — ٦/١٢/٢٠٢٦.' },
    { id: 'imp-set-f93537b9', mix: '300/350', note: 'ربط بخلطة 300/350 (المصنع) بموافقة المستخدم — ٦/١٢/٢٠٢٦.' },
    { id: 'imp-set-d724ed08', mix: '300/350', note: 'ربط بخلطة 300/350 (المصنع) بموافقة المستخدم — ٦/١٢/٢٠٢٦.' },
    { id: 'imp-set-08215ad9a', mix: '300/400', note: 'ربط بخلطة 300/400 بقرار المستخدم (٦/١٢/٢٠٢٦): الجهد المكتوب في الورقة ٢٥٠، والتصميم المكتوب تصميم 300/400.' },
    { id: 'imp-set-08215ad9b', mix: '300/400', note: 'ربط بخلطة 300/400 بقرار المستخدم (٦/١٢/٢٠٢٦): الجهد المكتوب في الورقة ٢٥٠، والتصميم المكتوب تصميم 300/400.' },
    { id: 'imp-set-d29792a8', mix: '300/400', note: 'المستخدم صحّح المقاومة لـ٣٠٠ (٦/١٢/٢٠٢٦) — الأصل المقروء من الورقة ٢٥٠ — ومربوطة بخلطة 300/400.' },
    { id: 'imp-set-12204132', mix: '350/425', note: 'ربط بخلطة 350/425 (٦/١٢/٢٠٢٦): الجهد المكتوب ٣٥٠، والأسمنت ٤٢٥ من ملاحظة القراءة ومش متأكد منه.' },
    { id: 'imp-set-3b318e85', mix: '250/325', note: 'ربط بخلطة 250/325 (مقاومة ٢٥٠، أسمنت ٣٢٥) بموافقة المستخدم — ٦/١٢/٢٠٢٦.' }
  ];
  const OLD = { '300/350': ["C30'"], '300/400': ['C30'], '350/425': ['C35'] };
  async function linkSets() {
    if (localStorage.getItem(KEY)) return;
    const [mixes, sets] = await Promise.all([dbAllRaw('mixes'), dbAllRaw('sets')]);
    const byId = new Map(sets.map(s => [s.id, s]));
    const log = [], missing = [];
    for (const L of LINKS) {
      const s = byId.get(L.id);
      if (!s) continue;
      const olds = OLD[L.mix] || [];
      const tgt = mixes.find(m => m.name === L.mix) || mixes.find(m => olds.indexOf(m.old_name) >= 0);
      if (!tgt) { missing.push(L.mix); continue; }
      if (s.mix_id === tgt.id) continue;
      log.push({ set: s.id, label: s.label, from: s.mix_id || null, to: tgt.id, mix: tgt.name });
      await dbPutRaw('sets', Object.assign({}, s, {
        mix_id: tgt.id,
        notes: (s.notes ? s.notes + ' | ' : '') + L.note,
        updated_at: nowIso()
      }));
    }
    if (missing.length) { console.warn('link sets: mix not found', missing); return; }
    try {
      const prev = JSON.parse(localStorage.getItem(LOG) || '[]');
      localStorage.setItem(LOG, JSON.stringify(prev.concat(log)));
    } catch (e) {}
    localStorage.setItem(KEY, '1');
  }
  const orig = seedPlantMixes;
  seedPlantMixes = async function () { await orig(); try { await linkSets(); } catch (e) { console.warn('link sets', e); } };
})();

/* v2.12.3: the age of "نوتة مقاومة 250" (imp-set-3b318e85). The user said 28 days on 6/12/2026,
   which is his approval for that field only. The mix stays as it is (still unknown). One-time and
   reversible: the previous age of every cube it touches goes into localStorage "mixora-agelog-v1". */
(function () {
  const KEY = 'mixora-age-250-v1', LOG = 'mixora-agelog-v1', SID = 'imp-set-3b318e85', AGE = 28;
  async function setAge() {
    if (localStorage.getItem(KEY)) return;
    const specs = await dbAllRaw('specimens');
    const mine = specs.filter(s => s.set_id === SID);
    if (!mine.length) return;
    const log = [];
    for (const sp of mine) {
      if (Number(sp.age_days) === AGE) continue;
      log.push({ specimen: sp.id, set: SID, from: sp.age_days == null ? null : sp.age_days, to: AGE });
      await dbPutRaw('specimens', Object.assign({}, sp, { age_days: AGE, updated_at: nowIso() }));
    }
    const sets = await dbAllRaw('sets');
    const st = sets.find(x => x.id === SID);
    if (st && (st.unconfirmed_fields || []).indexOf('العمر') >= 0) {
      const uf = st.unconfirmed_fields.filter(f => f !== 'العمر');
      log.push({ set: SID, field: 'العمر', from: st.unconfirmed_fields, to: uf });
      await dbPutRaw('sets', Object.assign({}, st, { unconfirmed_fields: uf, unconfirmed: uf.length ? st.unconfirmed : false, updated_at: nowIso() }));
    }
    try {
      const prev = JSON.parse(localStorage.getItem(LOG) || '[]');
      localStorage.setItem(LOG, JSON.stringify(prev.concat(log)));
    } catch (e) {}
    localStorage.setItem(KEY, '1');
  }
  const orig = seedPlantMixes;
  seedPlantMixes = async function () { await orig(); try { await setAge(); } catch (e) { console.warn('age 250', e); } };
})();

/* v2.12.3: the 250/325 mix target goes from 25 MPa to 24.5 MPa, so the "مقاومة ٢٥٠" set reads
   250 kg/cm² (24.5 x 10.197 = 250) and 99% like the paper. User decision 6/12/2026, that field only.
   One-time and reversible: the previous grade goes into localStorage "mixora-gradelog-v1". */
(function () {
  const KEY = 'mixora-grade-250-325-v1', LOG = 'mixora-gradelog-v1', MID = 'imp-mix-c25-325', G = 24.5;
  async function setGrade() {
    if (localStorage.getItem(KEY)) return;
    const mixes = await dbAllRaw('mixes');
    const m = mixes.find(x => x.id === MID);
    if (!m) return;
    if (Number(m.grade) !== G) {
      try {
        const prev = JSON.parse(localStorage.getItem(LOG) || '[]');
        prev.push({ mix: MID, name: m.name, from: m.grade == null ? null : m.grade, to: G });
        localStorage.setItem(LOG, JSON.stringify(prev));
      } catch (e) {}
      await dbPutRaw('mixes', Object.assign({}, m, { grade: G, updated_at: nowIso() }));
    }
    localStorage.setItem(KEY, '1');
  }
  const orig = seedPlantMixes;
  seedPlantMixes = async function () { await orig(); try { await setGrade(); } catch (e) { console.warn('grade 250/325', e); } };
})();

/* v2.12.3: three 28-day set averages the user reported (6/12/2026): 200/270 -> 205 kg/cm²,
   180/250 (factory) -> 188, 200/300 -> 223. He gave averages only, with no individual cube
   readings, so each is stored as ONE specimen line with n = 3 and the average as its value.
   Nothing is invented and nothing else is touched. */
(function () {
  const KEY = 'mixora-avgsets-v1', LOG = 'mixora-avglog-v1';
  const DEFS = [
    { sid: 'set-avg-200-270', mix: '200/270', kg: 205, label: 'متوسط ٢٨ يوم — 200/270 (٣ مكعبات)' },
    { sid: 'set-avg-180-250', mix: '180/250', kg: 188, label: 'متوسط ٢٨ يوم — 180/250 المصنع (٣ مكعبات)' },
    { sid: 'set-avg-200-300', mix: '200/300', kg: 223, label: 'متوسط ٢٨ يوم — 200/300 (٣ مكعبات)' }
  ];
  const NOTE = 'المستخدم بعت المتوسط بس: ٣ مكعبات، عمر ٢٨ يوم — ٦/١٢/٢٠٢٦. مفيش قراءات مكعبات منفصلة، فمسجل سطر واحد بالقيمة المتوسطة وعدد ٣ مكعبات.';
  async function addAvgSets() {
    if (localStorage.getItem(KEY)) return;
    const [mixes, sets] = await Promise.all([dbAllRaw('mixes'), dbAllRaw('sets')]);
    const have = new Set(sets.map(s => s.id));
    const log = [], missing = [];
    for (const d of DEFS) {
      if (have.has(d.sid)) continue;
      const m = mixes.find(x => x.name === d.mix && !x.imported) || mixes.find(x => x.name === d.mix);
      if (!m) { missing.push(d.mix); continue; }
      const mpa = Math.round(d.kg / KGCM2_PER_MPA * 1000) / 1000;
      await dbPut('sets', {
        id: d.sid, label: d.label, date: '', mix_id: m.id, project: '', notes: NOTE,
        diagnosis_text: '', slump_mm: null, temp_c: null, pour_time: null,
        cast_count: 3, ages: '28', spec_shape: 'cube150', spec_factor: 1,
        imported: false, unconfirmed: true, unconfirmed_fields: ['التاريخ'],
        created_at: nowIso(), updated_at: nowIso()
      });
      const sp = mkSpec(d.sid, 28, 3, { shape: 'cube150', factor: 1 });
      sp.strength_mpa = mpa;
      await dbPut('specimens', sp);
      log.push({ set: d.sid, mix: m.name, mix_id: m.id, kg: d.kg, mpa: mpa });
    }
    if (missing.length) { console.warn('avg sets: mix missing', missing); return; }
    localStorage.setItem(LOG, JSON.stringify(log));
    localStorage.setItem(KEY, '1');
  }
  const orig = seedPlantMixes;
  seedPlantMixes = async function () { await orig(); try { await addAvgSets(); } catch (e) { console.warn('avg sets', e); } };
})();

/* v2.12.3: the 350/425 "سقف البدروم E,F" 7-day result is excluded from every calculation.
   The client confirmed (6 Dec 2026) that this set is 28 days only and the 7-day entry was written wrong.
   Nothing is deleted: the set and its cubes keep their values and get excluded=true plus a visible note,
   and both models skip them (they show up as "مستبعد بمذكرة"). One-time, logged, reversible. */
(function () {
  const KEY = 'mixora-excl-7d-v1', LOG = 'mixora-excllog-v1', SID = 'imp-set-12204132';
  const REASON = '⛔ مستبعد من الحساب: العمر مكتوب غلط — العميل أكد إن النتيجة الصح ٢٨ يوم والقراءة المكتوبة ٧ أيام غلط (٦/١٢/٢٠٢٦). البيانات متسجلة زي ما هي للمراجعة.';
  async function excludeSet() {
    if (localStorage.getItem(KEY)) return;
    const sets = await dbAllRaw('sets'), sps = await dbAllRaw('specimens');
    const st = sets.find(s => s.id === SID);
    if (!st) { localStorage.setItem(KEY, '1'); return; }
    const notes = String(st.notes || '');
    await dbPut('sets', Object.assign({}, st, {
      excluded: true, exclude_reason: REASON, updated_at: nowIso(),
      notes: notes.indexOf('مستبعد من الحساب') >= 0 ? notes : (notes ? notes + ' | ' + REASON : REASON)
    }));
    const log = [];
    for (const sp of sps.filter(x => x.set_id === SID)) {
      await dbPut('specimens', Object.assign({}, sp, { excluded: true, updated_at: nowIso() }));
      log.push({ specimen: sp.id, age: sp.age_days, mpa: sp.strength_mpa });
    }
    localStorage.setItem(LOG, JSON.stringify({ set: SID, reason: REASON, specimens: log }));
    localStorage.setItem(KEY, '1');
  }
  const orig = seedPlantMixes;
  seedPlantMixes = async function () { await orig(); try { await excludeSet(); } catch (e) { console.warn('exclude 7d set', e); } };
})();

/* v2.12.3: the two low cubes of "نوتة سقف البدروم E,F" (20.3 and 27.4 MPa) are excluded from the calculation
   on the client's instruction (6 Dec 2026). Values and history stay; they are marked excluded with a note,
   the set's note records it, and every calculation (evaluation, averages, both models) skips them. */
(function () {
  const KEY = 'mixora-excl-cubes-v1', LOG = 'mixora-exclcubeslog-v1', SID = 'imp-set-6023ba79';
  const IDS = ['imp-sp-6023ba79-2', 'imp-sp-6023ba79-8'];
  const REASON = '⛔ مستبعد من الحساب بتعليمات العميل (٦/١٢/٢٠٢٦) — القراءة واطية بشكل شاذ. القيمة متسجلة زي ما هي للمراجعة.';
  const SETNOTE = '⛔ المكعبين ٢ و٨ (20.3 و27.4 MPa) مستبعدين من الحساب بتعليمات العميل ٦/١٢/٢٠٢٦. المتوسط بعد الاستبعاد 35.1 MPa (357 كجم/سم²) من ٧ مكعبات.';
  async function excludeCubes() {
    if (localStorage.getItem(KEY)) return;
    const sets = await dbAllRaw('sets'), sps = await dbAllRaw('specimens');
    const log = [];
    for (const id of IDS) {
      const sp = sps.find(x => x.id === id);
      if (!sp) continue;
      await dbPut('specimens', Object.assign({}, sp, {
        excluded: true, exclude_reason: REASON, updated_at: nowIso(),
        note: String(sp.note || '').indexOf('مستبعد') >= 0 ? sp.note : ((sp.note ? sp.note + ' | ' : '') + REASON)
      }));
      log.push({ specimen: id, n: sp.n, mpa: sp.strength_mpa });
    }
    const st = sets.find(s => s.id === SID);
    if (st) {
      const notes = String(st.notes || '');
      await dbPut('sets', Object.assign({}, st, {
        updated_at: nowIso(),
        notes: notes.indexOf('مستبعدين من الحساب') >= 0 ? notes : (notes ? notes + ' | ' + SETNOTE : SETNOTE)
      }));
    }
    localStorage.setItem(LOG, JSON.stringify({ set: SID, cubes: log, note: SETNOTE }));
    localStorage.setItem(KEY, '1');
  }
  const orig = seedPlantMixes;
  seedPlantMixes = async function () { await orig(); try { await excludeCubes(); } catch (e) { console.warn('exclude low cubes', e); } };
})();

/* v2.12.3: the 250/325 mix water was the Excel design free-water figure (168 L/m3, absorption not counted).
   The client confirmed his real batching figure is 195 L/m3 (his batched mixes sit at 190-200 L), 6 Dec 2026.
   Only the water changes; w/c is recomputed from it. A real batching ticket can replace the figure later. */
(function () {
  const KEY = 'mixora-water-250-325-v1', LOG = 'mixora-water250log-v1', MID = 'imp-mix-c25-325';
  const NEWW = 195;
  const NOTE = 'تحديث ٦/١٢/٢٠٢٦: الماء اتغيّر من ١٦٨ (ماء حر تصميم إكسل، ماء الامتصاص غير محسوب) لـ١٩٥ لتر/م³ — ده رقم الخلط الفعلي عند العميل (خلطاته الحقيقية ١٩٠–٢٠٠ لتر). لو وصلت تذكرة الخلط الفعلية، الرقم الدقيق منها يحل محل ١٩٥.';
  async function fixWater() {
    if (localStorage.getItem(KEY)) return;
    const mixes = await dbAllRaw('mixes');
    const m = mixes.find(x => x.id === MID);
    if (!m) { localStorage.setItem(KEY, '1'); return; }
    const cem = Number(m.cement_kg) || 0;
    const wc = cem > 0 ? Math.round((NEWW / cem) * 10000) / 10000 : m.wc;
    const notes = String(m.notes || '');
    await dbPut('mixes', Object.assign({}, m, {
      water_l: NEWW, wc: wc, updated_at: nowIso(),
      notes: notes.indexOf('الماء اتغيّر') >= 0 ? notes : (notes ? notes + ' | ' + NOTE : NOTE)
    }));
    localStorage.setItem(LOG, JSON.stringify({ mix: MID, from: m.water_l, to: NEWW, wc_from: m.wc, wc_to: wc }));
    localStorage.setItem(KEY, '1');
  }
  const orig = seedPlantMixes;
  seedPlantMixes = async function () { await orig(); try { await fixWater(); } catch (e) { console.warn('250/325 water', e); } };
})();

/* v2.12.3: the 200/300 mix water was also an Excel design figure (181 L/m3). His batched mixes sit at 190-200 L,
   and this mix has 28-day cube results (متوسط ٢٨ يوم — 200/300). 195 L here too, same reasoning as 250/325. */
(function () {
  const KEY = 'mixora-water-200-300-v1', LOG = 'mixora-water200log-v1', MID = 'imp-mix-c20-300';
  const NEWW = 195;
  const NOTE = 'تحديث ٦/١٢/٢٠٢٦: الماء اتغيّر من ١٨١ (ماء حر تصميم إكسل) لـ١٩٥ لتر/م³ — رقم الخلط الفعلي عند العميل (خلطاته الحقيقية ١٩٠–٢٠٠ لتر). لو وصلت تذكرة الخلط الفعلية، الرقم الدقيق منها يحل محل ١٩٥.';
  async function fixWater() {
    if (localStorage.getItem(KEY)) return;
    const mixes = await dbAllRaw('mixes');
    const m = mixes.find(x => x.id === MID);
    if (!m) { localStorage.setItem(KEY, '1'); return; }
    const cem = Number(m.cement_kg) || 0;
    const wc = cem > 0 ? Math.round((NEWW / cem) * 10000) / 10000 : m.wc;
    const notes = String(m.notes || '');
    await dbPut('mixes', Object.assign({}, m, {
      water_l: NEWW, wc: wc, updated_at: nowIso(),
      notes: notes.indexOf('الماء اتغيّر') >= 0 ? notes : (notes ? notes + ' | ' + NOTE : NOTE)
    }));
    localStorage.setItem(LOG, JSON.stringify({ mix: MID, from: m.water_l, to: NEWW, wc_from: m.wc, wc_to: wc }));
    localStorage.setItem(KEY, '1');
  }
  const orig = seedPlantMixes;
  seedPlantMixes = async function () { await orig(); try { await fixWater(); } catch (e) { console.warn('200/300 water', e); } };
})();
