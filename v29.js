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
