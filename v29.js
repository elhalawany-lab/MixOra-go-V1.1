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
