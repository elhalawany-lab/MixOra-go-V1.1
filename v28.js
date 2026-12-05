/* MixOra CMD (c) 2026 Eng. Mahmoud Elhalawany. v2.12.1: strength prediction screen (read-only, advisory).
   Model: BOxCrete GP (MIT, Meta) calibrated in the browser on the user's own cube results. Nothing is stored or changed.
   Fails closed: results with unknown or unsupported inputs are left out of calibration and counted on screen. */
(function () {
  const L = (a, e) => (S.lang === 'en' ? e : a);
  const PSI = 145.0377, KG = 10.1971621;
  const DEF = { temp: 22, dens: 1.10 };
  let CAL = null, CALKEY = '';

  const num = v => (v != null && v !== '' && isFinite(Number(v))) ? Number(v) : null;
  // Why a saved mix cannot be fed to the model (null = usable)
  function mixProblem(mx) {
    if (!mx) return 'nomix';
    if (num(mx.cement_kg) == null || num(mx.water_l) == null || num(mx.sand_kg) == null || num(mx.admixture_ml) == null) return 'missing';
    if (num(mx.gravel1_kg) == null && num(mx.gravel_kg) == null) return 'missing';
    if (num(mx.water_ext_l) > 0) return 'extwater';
    if (num(mx.admixture2_l) > 0) return 'adm2';
    return null;
  }
  const stones = mx => (num(mx.gravel1_kg) != null || num(mx.gravel2_kg) != null) ? (num(mx.gravel1_kg) || 0) + (num(mx.gravel2_kg) || 0) : num(mx.gravel_kg);
  // model input: cement, flyash, slag, water, HRWR(kg/m3), fine, coarse, source, curing temp
  const raw9 = (mx, temp, dens) => [mx.cement_kg, 0, 0, mx.water_l, mx.admixture_ml * dens, mx.sand_kg, stones(mx), 2, temp];

  async function calRows() {
    const [mixes, sets, specs] = await Promise.all([dbAll('mixes'), dbAll('sets'), dbAll('specimens')]);
    const mm = new Map(mixes.map(m => [m.id, m])), sm = new Map(sets.map(s => [s.id, s]));
    const rows = [], skip = { nomix: 0, shape: 0, extwater: 0, adm2: 0, missing: 0 };
    specs.forEach(sp => {
      if (sp.strength_mpa == null || !(sp.age_days > 0)) return;
      const st = sm.get(sp.set_id); if (!st) return;
      if ((sp.shape || 'cube150') !== 'cube150' || (sp.factor != null && Number(sp.factor) !== 1)) { skip.shape++; return; }
      const mx = mm.get(st.mix_id), pr = mixProblem(mx);
      if (pr) { skip[pr]++; return; }
      rows.push({ mix: mx, age: sp.age_days, y: sp.strength_mpa });
    });
    return { rows, skip, mixes };
  }

  function fit(rows, temp, dens) {
    const P = JSON.parse(JSON.stringify(window.MXGP_DATA));
    rows.forEach(r => { const x = raw9(r.mix, temp, dens).concat([r.age]); P.X_train.push(MXGP.transformInput(x, P)); P.Y_train.push(r.y * PSI / P.y_max); });
    P.n_train = P.X_train.length; MXGP.initStrengthModel(P); return P;
  }
  const one = (P, c, age) => { const r = MXGP.predictStrength(c, age, P); return r.mean / PSI; };

  async function buildModel(temp, dens) {
    const key = temp + '|' + dens; if (CAL && CALKEY === key) return CAL;
    const { rows, skip, mixes } = await calRows();
    // observed error when a whole mix is held out (the only test that treats a mix as new)
    const ids = [...new Set(rows.map(r => r.mix.id))]; let hold = null;
    if (ids.length >= 3) {
      const errs = [];
      ids.forEach(id => { const P = fit(rows.filter(r => r.mix.id !== id), temp, dens); rows.filter(r => r.mix.id === id).forEach(r => errs.push(one(P, raw9(r.mix, temp, dens), r.age) - r.y)); });
      hold = { rmse: Math.sqrt(errs.reduce((s, v) => s + v * v, 0) / errs.length), n: errs.length, mixes: ids.length };
    }
    const P = fit(rows, temp, dens);
    CAL = { P, n: rows.length, mixesUsed: ids.length, skip, mixes, hold }; CALKEY = key;
    return CAL;
  }
  const f0 = v => Number(v).toFixed(0), f1 = v => Number(v).toFixed(1);
  const why = {
    nomix: L('مش مربوطة بخلطة', 'no mix linked'), shape: L('شكل غير مكعب 150 أو معامل تصحيح', 'not a 150 mm cube or has a correction factor'),
    extwater: L('الخلطة فيها ماء خارجي', 'mix has external water'), adm2: L('الخلطة فيها مضاف تاني', 'mix has a second admixture'), missing: L('بيانات خلطة ناقصة', 'incomplete mix data')
  };

  async function renderPredict(main) {
    main.innerHTML = '<div class="card"><div class="note">' + L('بنعاير الموديل على بياناتك...', 'Calibrating on your data...') + '</div></div>';
    await new Promise(r => setTimeout(r, 30));
    let temp = DEF.temp, dens = DEF.dens;
    let cal = await buildModel(temp, dens);
    const inp = (id, lbl, v) => '<div><label>' + lbl + '</label><input id="' + id + '" type="text" inputmode="decimal" value="' + v + '"></div>';
    const opts = () => '<option value="">' + L('(إدخال يدوي)', '(manual)') + '</option>' + cal.mixes.map(m => '<option value="' + m.id + '">' + esc(m.name) + '</option>').join('');
    main.innerHTML = '<div class="card"><h2>' + L('توقع المقاومة', 'Strength prediction') + '</h2>'
      + '<div class="msg warn"><b>' + L('استرشادي فقط: مش قبول ولا رفض، ومش مضمون.', 'Advisory only: not acceptance or rejection, no guarantee.') + '</b> ' + L('الموديل متدرب على خلطات أمريكية، والقرار للمكعبات الفعلية.', 'The model was trained on US mixes. Real cubes decide.') + '</div>'
      + '<label>' + L('خلطة محفوظة', 'Saved mix') + '</label><select id="pdMix">' + opts() + '</select>'
      + '<div id="pdFlag"></div>'
      + '<div class="grid2">' + inp('pdCem', L('أسمنت (كجم/م³)', 'Cement (kg/m³)'), '') + inp('pdWat', L('ماء الخلط الحر (لتر/م³)', 'Free mixing water (L/m³)'), '') + '</div>'
      + '<div class="grid2">' + inp('pdSand', L('رمل (كجم/م³)', 'Sand (kg/m³)'), '') + inp('pdAdm', L('مضاف (لتر/م³)', 'Admixture (L/m³)'), '') + '</div>'
      + '<div class="grid2">' + inp('pdS1', L('سن 1 (كجم/م³)', 'Stone 1 (kg/m³)'), '') + inp('pdS2', L('سن 2 (كجم/م³)', 'Stone 2 (kg/m³)'), '') + '</div>'
      + '<div class="note">' + L('الموديل بيشوف سن 1 + سن 2 كركام كبير واحد. مفيش ماء خارجي في الحساب. كل الخانات مطلوبة.', 'The model sees stone 1 + stone 2 as one coarse aggregate. External water is not included. All fields are required.') + '</div>'
      + '<h3 style="margin-top:12px">' + L('افتراضات (غيّرها لو عارفها)', 'Assumptions (change if you know them)') + '</h3>'
      + '<div class="grid2">' + inp('pdTemp', L('حرارة المعالجة °م', 'Curing temperature °C'), temp) + inp('pdDens', L('كثافة المضاف (جم/مل)', 'Admixture density (g/mL)'), dens) + '</div>'
      + '<div class="note">' + L('الموديل بيستخدم حرارة المعالجة (حرارة حوض أو مكان حفظ المكعبات)، مش حرارة الصب. القيمة الافتراضية ' + DEF.temp + '°م هي الأكثر شيوعًا في بيانات تدريبه، ومش حرارة مسجلة عندك. الكثافة ' + DEF.dens + ' افتراض من توثيق الموديل لمنتجات البولي كربوكسيلات، مش كثافة منتجك.', 'The model uses curing temperature (tank or storage temperature of the cubes), not pour temperature. The default ' + DEF.temp + '°C is the most common in its training data, not a temperature recorded by you. Density ' + DEF.dens + ' is the model documentation default for polycarboxylate products, not your product.') + '</div>'
      + '<button class="btn block" id="pdGo" style="margin-top:8px">' + L('توقع', 'Predict') + '</button></div>'
      + '<div id="pdOut"></div>'
      + '<div class="card" id="pdCalCard"></div>';
    const calCard = () => {
      const k = cal.skip, sk = Object.keys(k).filter(x => k[x] > 0).map(x => k[x] + ' ' + why[x]).join(L('، ', ', '));
      let h = '<h3>' + L('إيه اللي اتعاير عليه', 'What it was calibrated on') + '</h3><div class="note">'
        + L('معايرة على ' + cal.n + ' نتيجة مكعب من ' + cal.mixesUsed + ' خلطة (مكعب 150 فقط، بحرارة معالجة ' + temp + '°م مفترضة لكل النتايج).', 'Calibrated on ' + cal.n + ' cube results from ' + cal.mixesUsed + ' mixes (150 mm cubes only, assumed curing temperature ' + temp + '°C for all results).')
        + (sk ? '<br>' + L('مستبعد: ', 'Left out: ') + sk + '.' : '') + '<br>';
      if (cal.hold) h += L('الخطأ الملاحظ لما خلطة كاملة بتتشال من المعايرة وتتوقع: RMSE ' + f1(cal.hold.rmse) + ' MPa (' + f0(cal.hold.rmse * KG) + ' كجم/سم²) على ' + cal.hold.n + ' نتيجة من ' + cal.hold.mixes + ' خلطات. ده خطأ شوهد على بياناتك بس، مش مدى مضمون.', 'Observed error when a whole mix is removed from calibration and predicted: RMSE ' + f1(cal.hold.rmse) + ' MPa (' + f0(cal.hold.rmse * KG) + ' kg/cm²) on ' + cal.hold.n + ' results from ' + cal.hold.mixes + ' mixes. This is an error seen on your data only, not a guaranteed range.');
      else h += L('عدد الخلطات المعايَر عليها أقل من 3، فمفيش اختبار خطأ بيتعرض.', 'Fewer than 3 calibration mixes, so no error test is shown.');
      return h + '</div>';
    };
    $('#pdCalCard').innerHTML = calCard();
    let flagged = false;
    const clearFlag = () => { flagged = false; $('#pdFlag').innerHTML = ''; $('#pdGo').disabled = false; };
    ['pdCem', 'pdWat', 'pdSand', 'pdAdm', 'pdS1', 'pdS2'].forEach(id => { $('#' + id).oninput = () => { if (flagged) clearFlag(); }; });
    $('#pdMix').onchange = () => {
      const m = cal.mixes.find(x => x.id === $('#pdMix').value); if (!m) { clearFlag(); return; }
      $('#pdCem').value = m.cement_kg != null ? m.cement_kg : ''; $('#pdWat').value = m.water_l != null ? m.water_l : ''; $('#pdSand').value = m.sand_kg != null ? m.sand_kg : '';
      $('#pdAdm').value = m.admixture_ml != null ? m.admixture_ml : ''; $('#pdS1').value = m.gravel1_kg != null ? m.gravel1_kg : (m.gravel_kg != null ? m.gravel_kg : ''); $('#pdS2').value = m.gravel2_kg != null ? m.gravel2_kg : '';
      const pr = mixProblem(m);
      if (pr && pr !== 'nomix') { flagged = true; $('#pdGo').disabled = true; $('#pdFlag').innerHTML = '<div class="msg warn">' + L('الخلطة دي مش مدعومة في التوقع: ', 'This mix is not supported: ') + why[pr] + (pr === 'extwater' ? ' (' + m.water_ext_l + ' ' + L('لتر', 'L') + ')' : '') + L('. عدّل أي خانة يدويًا لو عايز تكمل بمسؤوليتك.', '. Edit any field by hand to continue at your own responsibility.') + '</div>'; }
      else clearFlag();
    };
    $('#pdGo').onclick = async () => {
      const g = id => { const s = String($('#' + id).value).trim().replace(',', '.'); return s === '' ? NaN : Number(s); };
      const v = { cem: g('pdCem'), wat: g('pdWat'), sand: g('pdSand'), adm: g('pdAdm'), s1: g('pdS1'), s2: g('pdS2'), t: g('pdTemp'), d: g('pdDens') };
      const miss = Object.keys(v).filter(k => !isFinite(v[k]) || v[k] < 0 || ((k === 'cem' || k === 'wat' || k === 'd') && v[k] <= 0));
      if (miss.length) { $('#pdOut').innerHTML = '<div class="msg warn">' + L('في خانات ناقصة أو غير مفهومة: مفيش توقع من غير ما كل الخانات تتملى.', 'Some fields are empty or unclear: no prediction until every field is filled.') + '</div>'; return; }
      if (v.t !== temp || v.d !== dens) { temp = v.t; dens = v.d; $('#pdOut').innerHTML = '<div class="card"><div class="note">' + L('بنعيد المعايرة...', 'Recalibrating...') + '</div></div>'; await new Promise(r => setTimeout(r, 30)); cal = await buildModel(temp, dens); $('#pdCalCard').innerHTML = calCard(); }
      const c = [v.cem, 0, 0, v.wat, v.adm * dens, v.sand, v.s1 + v.s2, 2, temp];
      const p7 = one(cal.P, c, 7), p28 = one(cal.P, c, 28);
      const warn = [];
      if (v.wat / v.cem > 0.5) warn.push(L('نسبة ماء/أسمنت ' + f1(v.wat / v.cem) + ' أعلى من نطاق تدريب الموديل (٠٫٥)', 'w/c ' + f1(v.wat / v.cem) + ' is above the model training range (0.5)'));
      const card = (age, p) => '<div class="card"><h3>' + L('بعد ' + age + ' يوم', 'At ' + age + ' days') + '</h3><div class="kpis"><div class="kpi"><div class="big">' + f0(p * KG) + '</div><small>kg/cm²</small></div><div class="kpi"><div class="big">' + f1(p) + '</div><small>MPa</small></div></div></div>';
      $('#pdOut').innerHTML = card(7, p7) + card(28, p28)
        + '<div class="note" style="margin:0 4px 8px">' + L('حرارة المعالجة المستخدمة: ' + temp + '°م (افتراض). الخطأ الملاحظ على بياناتك مكتوب تحت في "إيه اللي اتعاير عليه".', 'Curing temperature used: ' + temp + '°C (assumed). The observed error on your data is shown below under "What it was calibrated on".') + '</div>'
        + (warn.length ? '<div class="msg warn">' + warn.map(esc).join('<br>') + '</div>' : '');
    };
  }
  EXTRA_VIEWS.predict = renderPredict;
  const origMixes = renderMixes;
  renderMixes = async function (main) {
    await origMixes(main);
    if (document.getElementById('mxPredict')) return;
    const b = document.createElement('div'); b.className = 'row-actions'; b.style.margin = '0 0 12px';
    b.innerHTML = '<button class="btn block sec" id="mxPredict">' + L('توقع المقاومة (٧ و٢٨ يوم)', 'Strength prediction (7 and 28 days)') + '</button>';
    main.insertBefore(b, main.firstElementChild);
    document.getElementById('mxPredict').onclick = () => { CAL = null; go('predict'); };
  };
})();
