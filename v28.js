/* MixOra CMD (c) 2026 Eng. Mahmoud Elhalawany. v2.12: strength prediction screen (read-only, advisory).
   Model: BOxCrete GP (MIT, Meta) calibrated in the browser on the user's own cube results. Nothing is stored or changed. */
(function () {
  const L = (a, e) => (S.lang === 'en' ? e : a);
  const PSI = 145.0377, KG = 10.1971621;
  let CAL = null; // cached calibrated model

  async function calRows() {
    const [mixes, sets, specs] = await Promise.all([dbAll('mixes'), dbAll('sets'), dbAll('specimens')]);
    const mm = new Map(mixes.map(m => [m.id, m])), sm = new Map(sets.map(s => [s.id, s]));
    const rows = []; let noMix = 0;
    specs.forEach(sp => {
      if (sp.strength_mpa == null || !(sp.age_days > 0)) return;
      const st = sm.get(sp.set_id); if (!st) return;
      const mx = mm.get(st.mix_id); if (!mx) { noMix++; return; }
      rows.push({ mix: mx, age: sp.age_days, temp: tempOf(st), y: sp.strength_mpa });
    });
    return { rows, noMix, mixes };
  }
  function tempOf(st) {
    if (st.temp_c != null) return st.temp_c;
    const m = parseInt((st.date || '').slice(5, 7), 10);
    return (m >= 6 && m <= 9) ? 32 : 27; // season average given by the user (summer 29-35, winter 25-29)
  }
  const raw9 = (mx, temp) => [mx.cement_kg || 0, 0, 0, mx.water_l || 0, mx.admixture_ml || 0, mx.sand_kg || 0, (mx.gravel1_kg || 0) + (mx.gravel2_kg || 0), 2, temp];

  async function buildModel() {
    const { rows, noMix, mixes } = await calRows();
    const P = JSON.parse(JSON.stringify(window.MXGP_DATA));
    rows.forEach(r => {
      const x = raw9(r.mix, r.temp).concat([r.age]);
      P.X_train.push(MXGP.transformInput(x, P)); P.Y_train.push(r.y * PSI / P.y_max);
    });
    P.n_train = P.X_train.length;
    MXGP.initStrengthModel(P);
    CAL = { P, n: rows.length, noMix, mixes };
    return CAL;
  }
  function pred(P, c, age) {
    const r = MXGP.predictStrength(c, age, P), sd = Math.sqrt(r.variance) / PSI, m = r.mean / PSI;
    return { m, sd, lo: Math.max(0, m - 2 * sd), hi: m + 2 * sd };
  }
  const f0 = v => Number(v).toFixed(0), f1 = v => Number(v).toFixed(1);

  async function renderPredict(main) {
    main.innerHTML = '<div class="card"><div class="note">' + L('بنعاير الموديل على بياناتك...', 'Calibrating on your data...') + '</div></div>';
    await new Promise(r => setTimeout(r, 30));
    const cal = CAL || await buildModel();
    const opts = '<option value="">' + L('(إدخال يدوي)', '(manual)') + '</option>' + cal.mixes.map(m => '<option value="' + m.id + '">' + esc(m.name) + '</option>').join('');
    const inp = (id, lbl, v) => '<div><label>' + lbl + '</label><input id="' + id + '" type="text" inputmode="decimal" value="' + v + '"></div>';
    main.innerHTML = '<div class="card"><h2>' + L('توقع المقاومة', 'Strength prediction') + '</h2>'
      + '<div class="msg warn"><b>' + L('استرشادي فقط: مش قبول ولا رفض.', 'Advisory only: not acceptance or rejection.') + '</b> ' + L('الموديل متدرب على خلطات أمريكية بحرارة 4-22°م. المعايرة على نتايجك بس هي اللي بتقرّبه لشغلك. القرار للمكعبات الفعلية.', 'The model was trained on US mixes at 4-22°C. Calibration on your cube results is what brings it closer to your work. Real cubes decide.') + '</div>'
      + '<label>' + L('خلطة محفوظة', 'Saved mix') + '</label><select id="pdMix">' + opts + '</select>'
      + '<div class="grid2">' + inp('pdCem', L('أسمنت (كجم/م³)', 'Cement (kg/m³)'), 400) + inp('pdWat', L('ماء (لتر/م³)', 'Water (L/m³)'), 190) + '</div>'
      + '<div class="grid2">' + inp('pdSand', L('رمل (كجم/م³)', 'Sand (kg/m³)'), 700) + inp('pdAdm', L('مضاف (كجم/م³)', 'Admixture (kg/m³)'), 8) + '</div>'
      + '<div class="grid2">' + inp('pdS1', L('سن 1 (كجم/م³)', 'Stone 1 (kg/m³)'), 600) + inp('pdS2', L('سن 2 (كجم/م³)', 'Stone 2 (kg/m³)'), 500) + '</div>'
      + inp('pdTemp', L('حرارة الصبة °م', 'Pour temperature °C'), 32)
      + '<div class="note">' + L('الموديل بيشوف مجموع السنين (سن 1 + سن 2) كركام كبير واحد، مش كل واحد لوحده.', 'The model sees stone 1 + stone 2 as one combined coarse aggregate, not each separately.') + '</div>'
      + '<button class="btn block" id="pdGo" style="margin-top:8px">' + L('توقع', 'Predict') + '</button></div>'
      + '<div id="pdOut"></div>'
      + '<div class="card"><h3>' + L('قيمة الثقة عند حجم بياناتك', 'What the confidence is worth') + '</h3><div class="note">'
      + L('معايرة على ' + cal.n + ' نتيجة مكعب مربوطة بخلطة', 'Calibrated on ' + cal.n + ' cube results linked to a mix') + (cal.noMix ? L(' (و' + cal.noMix + ' نتيجة تانية مش مربوطة بخلطة فمش مستخدمة: اربطها من شاشة العينة)', ' (' + cal.noMix + ' more results have no mix linked and are not used: link them on the set screen)') : '') + '. '
      + L('المدى ± ٢ انحراف هو ثقة الموديل الداخلية وبيطلع ضيق (حوالي ±٧ كجم/سم²)، بس ده مش الخطأ الحقيقي. الاختبار الفعلي بإخفاء عينة: خطأ حوالي ٧٠ كجم/سم² (٧ MPa) لو الخلطة معروفة للموديل، وحوالي ١٥٠ كجم/سم² (١٥ MPa) لخلطة أو عينة جديدة بالكامل. اعتبر الخطأ ده الحقيقي لحد ما بياناتك تزيد.', 'The ±2 sd range is the model\'s own confidence and comes out narrow (about ±7 kg/cm²), but it is not the real error. Hold-out testing gave about 70 kg/cm² (7 MPa) for a mix the model has seen, and about 150 kg/cm² (15 MPa) for a completely new mix or set. Treat that as the honest error until you have more data.')
      + '</div></div>';
    const fill = () => {
      const m = cal.mixes.find(x => x.id === $('#pdMix').value); if (!m) return;
      $('#pdCem').value = m.cement_kg || 0; $('#pdWat').value = m.water_l || 0; $('#pdSand').value = m.sand_kg || 0;
      $('#pdAdm').value = m.admixture_ml || 0; $('#pdS1').value = m.gravel1_kg != null ? m.gravel1_kg : (m.gravel_kg || 0); $('#pdS2').value = m.gravel2_kg || 0;
    };
    $('#pdMix').onchange = fill;
    $('#pdGo').onclick = () => {
      const g = id => parseFloat(String($('#' + id).value).replace(',', '.'));
      const v = { cem: g('pdCem'), wat: g('pdWat'), sand: g('pdSand'), adm: g('pdAdm'), s1: g('pdS1'), s2: g('pdS2') || 0, t: g('pdTemp') };
      if (![v.cem, v.wat, v.sand, v.adm, v.s1, v.t].every(isFinite) || v.cem <= 0 || v.wat <= 0) { toast(t('badNumber')); return; }
      const c = [v.cem, 0, 0, v.wat, v.adm, v.sand, v.s1 + v.s2, 2, v.t];
      const p7 = pred(cal.P, c, 7), p28 = pred(cal.P, c, 28);
      const warn = [];
      if (v.wat / v.cem > 0.5) warn.push(L('نسبة ماء/أسمنت ' + f1(v.wat / v.cem) + ' أعلى من نطاق تدريب الموديل (٠٫٥)', 'w/c ' + f1(v.wat / v.cem) + ' is above the model training range (0.5)'));
      if (v.t > 22) warn.push(L('الحرارة فوق نطاق تدريب الموديل (٢٢°م): المعايرة على نتايجك هي اللي بتعدّلها', 'Temperature is above the model training range (22°C): your calibration data is what corrects for it'));
      const card = (age, p) => '<div class="card"><h3>' + L('بعد ' + age + ' يوم', 'At ' + age + ' days') + '</h3><div class="kpis"><div class="kpi"><div class="big">' + f0(p.m * KG) + '</div><small>kg/cm²</small></div><div class="kpi"><div class="big">' + f1(p.m) + '</div><small>MPa</small></div></div>'
        + '<div class="note">' + L('مدى الموديل (±٢ انحراف): ', 'Model range (±2 sd): ') + f0(p.lo * KG) + ' - ' + f0(p.hi * KG) + ' kg/cm²<br>' + L('تقدير واقعي للخطأ: ±٧٠ كجم/سم² (خلطة معروفة) أو ±١٥٠ (جديدة)', 'Realistic error: ±70 kg/cm² (known mix) or ±150 (new mix)') + '</div></div>';
      $('#pdOut').innerHTML = card(7, p7) + card(28, p28) + (warn.length ? '<div class="msg warn">' + warn.map(esc).join('<br>') + '</div>' : '');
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
