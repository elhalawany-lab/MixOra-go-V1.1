/* MixOra Go - standalone mobile PWA. Part 1: core, DB, settings, i18n, helpers. */
'use strict';

// ---------- constants ----------
const DB_NAME = 'mixora-go', DB_VER = 4;
const KGCM2_PER_MPA = 10.1971621, KN_PER_TON = 9.80665;
const SYNC_FILE_APP = 'mixora-sync', SYNC_FILE_VER = 1;
const BACKUP_FILE_APP = 'mixora-backup', BACKUP_FILE_VER = 1;
const TABLES = ['mixes', 'sets', 'specimens']; // synced with the desktop app
const LOCAL_TABLES = ['ncrs', 'equipment', 'receiving', 'pours']; // phone-local only, never synced
const ECP_DEFAULTS = { singleTestMinRatio: 0.90, movingAvgCount: 3, movingAvgMinRatio: 0.95, outlierRatio: 0.85, minSpecimens: 2 };
const SET_DEFAULTS = {
  lang: 'ar', theme: 'auto', strengthUnit: 'kgcm2', loadUnit: 'ton',
  brandTitle: 'MixOra Go', brandSub: 'QC', accent: '#4f46e5', accent2: '#06b6d4',
  cubesPerSet: 6, m3PerSet: 80, ecp: ECP_DEFAULTS, lastSyncAt: 0, verification: 'unverified',
  unitsSet: false, backupDays: 0, lastBackupAt: 0, notifOn: false, lastNotifDay: '', ecpUserSet: false, mixerM3: 0.5, sieveBalanceLimit: null
};

// ---------- settings (localStorage) ----------
let S = loadSettings();
function loadSettings() {
  try { const raw = JSON.parse(localStorage.getItem('mixora-go-settings') || '{}');
    const merged = Object.assign({}, SET_DEFAULTS, raw, { ecp: Object.assign({}, ECP_DEFAULTS, raw.ecp || {}) });
    // installs from before the units gate already had units chosen - grandfather them as set
    if (raw.unitsSet == null && (raw.strengthUnit != null || raw.loadUnit != null)) merged.unitsSet = true;
    return merged;
  } catch (e) { return Object.assign({}, SET_DEFAULTS); }
}
function saveSettings() { localStorage.setItem('mixora-go-settings', JSON.stringify(S)); }

// ---------- i18n ----------
const STR = {
  ar: {
    home: 'الرئيسية', sets: 'المكعبات', mixes: 'الخلطات', calc: 'الحاسبة', more: 'المزيد',
    dueToday: 'مستحق الكسر اليوم', upcoming: 'قادم قريبًا', totalSets: 'التواريخ', tested: 'كسر مُدخل', avg28: 'متوسط 28 يوم',
    newSet: 'تاريخ جديد', newMix: 'خلطة جديدة', save: 'حفظ', cancel: 'إلغاء', del: 'حذف', edit: 'تعديل',
    date: 'التاريخ', mix: 'الخلطة', project: 'المشروع', label: 'الكود', count: 'عدد المكعبات', notes: 'ملاحظات',
    strength: 'المقاومة', load: 'الحمل', age: 'العمر', days: 'يوم', kgcm2: 'كجم/سم²', mpa: 'MPa', ton: 'طن', kn: 'kN',
    enterResults: 'إدخال نتائج الكسر', report: 'التقرير', share: 'مشاركة', print: 'طباعة / PDF', back: 'رجوع',
    noData: 'لا توجد بيانات بعد', noDue: 'مفيش مكعبات مستحقة النهارده', noUpcoming: 'مفيش كسر قريب خلال أسبوع', tapNew: 'اضغط جديد للبدء', settings: 'الإعدادات', sync: 'المزامنة مع الكمبيوتر',
    export: 'تصدير ملف مزامنة', import: 'استيراد ملف مزامنة', language: 'اللغة', theme: 'المظهر', dark: 'داكن', light: 'فاتح', auto: 'تلقائي',
    units: 'الوحدات', ecpTitle: 'معايير التقييم (ECP 203)', ecpNote: 'قيم يدخلها المستخدم - غير معتمدة: راجع الكود قبل الاعتماد عليها.',
    conflicts: 'تعارضات المزامنة', keepPhone: 'نسخة الهاتف', keepFile: 'نسخة الملف', importedOk: 'تم الاستيراد', backupSaved: 'تم تنزيل نسخة احتياطية قبل الاستيراد',
    kpis: 'المؤشرات', diagnosis: 'التشخيص', passRate: 'نسبة النجاح', perMix: 'حسب الخلطة',
    diagSpread: 'تشتت كبير بين مكعبات نفس العينة', diagWc: 'نسبة ماء/أسمنت مرتفعة', diagCement: 'محتوى أسمنت منخفض', diagGain: 'زيادة ضعيفة من 7 إلى 28 يوم', diagBelow: 'متوسط 28 يوم أقل من الدرجة المستهدفة', diagNone: 'لا توجد مؤشرات مشكلة واضحة',
    batchVol: 'حجم الصبّة (م³)', materials: 'الخامات المطلوبة', cement: 'أسمنت (كجم)', water: 'ماء (لتر)', sand: 'رمل (كجم)', gravel: 'زلط (كجم)', gravel1: 'سن 1 (كجم)', gravel2: 'سن 2 (كجم)', admix: 'مضاف (مل)',
    neededSets: 'عدد التواريخ المطلوبة', neededCubes: 'عدد المكعبات', target: 'المستهدف',
    result28: 'نتيجة 28 يوم', result7: 'نتيجة 7 أيام', evalTitle: 'تقييم النتائج', unverified: 'غير معتمد',
    fillRequired: 'أكمل الحقول المطلوبة', confirmDelete: 'تأكيد الحذف؟ لا يمكن التراجع.', deleted: 'تم الحذف', saved: 'تم الحفظ',
    fileBad: 'ملف غير صالح أو ليس ملف مزامنة MixOra', copied: 'تم النسخ', shareNo: 'المشاركة غير متاحة على هذا الجهاز',
    area: 'المساحة', dims: 'أبعاد المكعب (مم)', specimenN: 'مكعب رقم', add: 'إضافة', close: 'إغلاق',
    importQ: 'استيراد ملف المزامنة؟ سيتم تنزيل نسخة احتياطية أولًا ثم دمج السجلات بالأحدث.',
    status: 'الحالة', pass: 'ضمن الحدود', fail: 'تحت الحدود', pending: 'لم يُكسر', evalAdvisory: 'تقييم استرشادي غير معتمد',
    singleLow: 'نتيجة منفردة أقل من الحد', avgLow: 'متوسط متحرك أقل من الحد', outlier: 'قيمة شاذة محتملة',
    verified: 'معتمد', verifLabel: 'حالة اعتماد التقييم', evalVerified: 'تقييم معتمد من المستخدم',
    offlineReady: 'جاهز للعمل دون اتصال', search: 'بحث', all: 'الكل', chartAvg: 'متوسط 28 يوم لكل خلطة',
    bkTitle: 'النسخ الاحتياطي الكامل', bkNote: 'ملف واحد فيه كل بياناتك (العينات والخلطات والمعايرة والاستلام والـ NCR والصبّات). بيشتغل على أي جهاز أو رابط. الاستعادة بتدمج ولا بتمسح حاجة بصمت: بتنزّل نسخة قبلها وبتعرض أي تعارض تختار منه.', bkExport: 'نسخة احتياطية كاملة', bkRestore: 'استعادة من نسخة', bkLast: 'آخر نسخة احتياطية', bkNever: 'لم تُؤخذ نسخة بعد', bkEvery: 'ذكّرني بالنسخة كل (أيام، 0 = إيقاف)', bkDueMsg: 'حان وقت النسخة الاحتياطية', bkDueNever: 'لم تأخذ نسخة احتياطية بعد', bkDaysAgo: 'يوم منذ آخر نسخة', bkBackupNow: 'خد نسخة الآن',
    ntTitle: 'التنبيهات', ntNote: 'تنبيه محلي بيظهر لما تفتح التطبيق أو يكون شغال في الخلفية. تنبيه مجدول والتطبيق مقفول أو أوفلاين مش مضمون في تطبيقات الويب (مفيش سيرفر إشعارات ومتصفحات كتير مش بتدعم الجدولة المحلية). لذلك قائمة المستحق بتظهر دايمًا أول الشاشة.', ntEnable: 'تفعيل التنبيهات', ntDisable: 'إيقاف التنبيهات', ntOn: 'التنبيهات مفعّلة', ntDenied: 'المتصفح رفض الإذن. غيّره من إعدادات الموقع', ntUnsupported: 'المتصفح ده لا يدعم التنبيهات', ntDueBody: 'مكعبات مستحقة للكسر', ntBackupBody: 'حان وقت النسخة الاحتياطية',
    dueBanner: 'مستحق للكسر', due7: 'كسر 7 أيام', due28: 'كسر 28 يوم', setsWord: 'عينة',
    schedTitle: 'جدول كسر المكعبات', schedNote: 'كل عينة لسه فيها مكعبات 7 أو 28 يوم ما اتكسرتش، مرتبة بتاريخ الاستحقاق. بيتحدث تلقائيًا لما تدخل نتيجة الكسر.', schedNone: 'مفيش مكعبات منتظرة الكسر', schedOver: 'متأخر', schedToday: 'النهارده', schedIn: 'بعد', schedLeft: 'متبقي',
    aboutVer: 'MixOra Go - نسخة الويب 1.1', brand: 'اسم التطبيق', brandSubT: 'السطر الفرعي', accentT: 'لون التمييز',
    logoTitle: 'شعار الشركة في التقرير', logoUpload: 'رفع الشعار', logoClear: 'إزالة الشعار', logoSaved: 'اتحفظ الشعار على الجهاز', logoBad: 'ملف صورة غير صالح',
    logoNote: 'الشعار بيتحفظ على جهازك بس ومش بيترفع لأي سيرفر، وبيظهر في ترويسة التقرير.',
    insufficient: 'بيانات غير كافية', minSpecimens: 'عدد مكعبات غير كافٍ', noGrade: 'الخلطة من غير درجة مستهدفة', cube: 'مكعب',
    badNumber: 'رقم غير واضح - اتأكد من المكتوب',
    verifyBtn: 'اعتماد التقييم', unverifyBtn: 'إلغاء الاعتماد', unverifyQ: 'إلغاء الاعتماد والرجوع إلى "غير معتمد"؟', verifiedOn: 'بتاريخ',
    verifyGateMsg: 'بالضغط على "اعتماد التقييم" أنت تؤكد أنك راجعت القيم والنتائج بنفسك، وأن الاعتماد قرارك ومسؤوليتك.', verifyNotePh: 'ملاحظة تظهر مع الاعتماد (اختياري)',
    unitsNotSet: 'الوحدات غير محددة', unitsNotSetMsg: 'حدد وحدات القياس من الإعدادات الأول واضغط حفظ. أي قيمة تتكتب قبل كده بتتحفظ زي ما هي مكتوبة من غير أي تحويل أو حساب.',
    storedRaw: 'محفوظة كما كُتبت', applyRawBtn: 'اعتبار القيم المحفوظة بوحدة العرض الحالية',
    limitsApplied: 'الحدود المطبقة (28 يوم)', limitSingle: 'منفرد', limitAvg: 'متوسط', limitOutlier: 'شاذ',
    limitsSrcUser: 'المصدر: قيم أدخلتها بنفسك', limitsSrcDefault: 'المصدر: قيم افتراضية - غير معتمدة',
    passDefault: 'ضمن حدود افتراضية (مبدئي)', passP: 'ضمن الحدود (مبدئي)', failP: 'تحت الحدود (مبدئي)', pending28: 'بانتظار نتيجة 28 يوم', evalPrelim: 'نتيجة مبدئية استرشادية للمتابعة فقط، مش قبول رسمي. التقييم حسب البند 8-8 بالقيم اللي أدخلتها في الحاسبة.', bkCounts: 'عدد السجلات في هذا المتصفح', bkCountsNote: 'قارن الأرقام دي بين الروابط/الأجهزة. التطبيق ما بيمسحش بيانات الموقع أبدًا.',
    mixerCap: 'سعة الخلاطة (م³)', batches: 'عدد الضربات', perBatch: 'خامات الضربة الواحدة',
    moistTitle: 'تصحيح رطوبة الركام', moistSand: 'رطوبة الرمل %', moistG1: 'رطوبة سن 1 %', moistG2: 'رطوبة سن 2 %',
    moistNote: 'الأساس: كميات ماء التصميم والركام في الخلطة على حالة SSD (مشبع جاف السطح). ماء حر = رطوبة % - امتصاص % لكل ركام: لو موجب بيتخصم من ماء الخلاطة، ولو سالب (الركام أنشف من SSD وهيمتص) بيتضاف على ماء الخلاطة. النسب بتتطبق على وزن التصميم. استرشادي - راجع نتايج المعمل قبل الاعتماد.',
    corrected: 'بعد التصحيح', newWater: 'ماء الخلط بعد التصحيح',
    excelExport: 'تصدير Excel', excelOk: 'اتنزل ملف Excel', excelNo: 'مكتبة Excel غير محمّلة',
    ncrTitle: 'عدم المطابقة NCR/CAPA', ncrNew: 'سجل جديد', ncrDesc: 'وصف عدم المطابقة', ncrSev: 'الأهمية', sevMinor: 'بسيطة', sevMajor: 'جسيمة',
    ncrOpen: 'مفتوح', ncrClosed: 'مغلق', ncrRoot: 'السبب الجذري', ncrCorr: 'الإجراء التصحيحي', ncrPrev: 'الإجراء الوقائي',
    ncrCloseQ: 'إغلاق السجل بعد تنفيذ الإجراءات؟', ncrLink: 'مرتبط بتاريخ',
    ncrNote: 'سجل داخلي للمتابعة - مش بديل عن نظام الجودة الرسمي.', ncrNone: 'مفيش سجلات عدم مطابقة',
    calibTitle: 'معايرة الأجهزة', calibNew: 'جهاز جديد', calibName: 'اسم الجهاز', calibLast: 'آخر معايرة', calibEvery: 'تتعاير كل (شهر)',
    calibNext: 'المعايرة القادمة', calibOver: 'مستحقة', calibSoon: 'قريبة', calibOk: 'سارية',
    calibDueMsg: 'في أجهزة معايرتها مستحقة أو قريبة - راجع صفحة "المزيد"',
    sieveTitle: 'التحليل المنخلي ومعامل النعومة', dryMass: 'الوزن الجاف للعينة (جم)', panLbl: 'القاع',
    retained: 'المحجوز (جم)', pctRetained: '% محجوز', cumRetained: '% تراكمي محجوز', sieveMm: 'المنخل (مم)',
    fmLbl: 'معامل النعومة FM', balanceLbl: 'ميزان الكتلة', balanceLimit: 'حد فرق الميزان %',
    limitMissing: 'حد الميزان غير مدخل - يحتاج مراجعة قبل الحكم على الميزان', balanceDiffLbl: 'فرق الميزان %',
    withinBal: 'فرق الميزان ضمن الحد المدخل', overBal: 'فرق الميزان يتجاوز الحد المدخل',
    sieveNote: 'حساب استرشادي: النسب محسوبة على الوزن الجاف المدخل، وFM = مجموع النسب التراكمية ÷ 100.',
    recvTitle: 'سجل استلام الخامات', recvNew: 'استلام جديد', recvMaterial: 'الخامة', recvSupplier: 'المورد', recvSource: 'المصدر / المحجر',
    recvLot: 'رقم التشغيلة / إذن التوريد', stReview: 'تحت المراجعة', stApproved: 'مقبول', stRejected: 'مرفوض',
    approve: 'قبول', reject: 'رفض', recvNone: 'مفيش سجلات استلام خامات',
    pourTitle: 'شيتات الصب', pourNew: 'شيت صب جديد', pourWaste: 'نسبة الهالك %', pourTruck: 'سعة العربية (م³)',
    pourCompany: 'الشركة', pourSite: 'الموقع', pourNo: 'رقم الصبة', pourTotal: 'الإجمالي مع الهالك',
    pourTrucks: 'تقسيم العربيات', pourNone: 'مفيش شيتات صب محفوظة', pourView: 'عرض', truckN: 'عربية',
    pourNote: 'حساب استرشادي: الكميات = كمية المتر × الحجم × (1 + الهالك)، وتقسيم العربيات على سعة العربية المدخلة. راجع أمر التشغيل الرسمي قبل الاعتماد.',
    wsTitle: 'ميزان الماء (أساس SSD)', wsDesign: 'ماء التصميم - أساس SSD (لتر/م³)', wsAggAdj: 'تصحيح الركام (لتر/م³)', wsExt: 'ماء مضاف يُسجَّل منفصل (لتر/م³)',
    wsMixer: 'ماء الخلاطة بعد التصحيح', wsTotal: 'إجمالي الماء الفعّال',
    wsNote: 'ماء التصميم على أساس ركام SSD. تصحيح الركام يجي من كارت تصحيح الرطوبة (رطوبة - امتصاص لكل ركام): موجب ينقص من ماء الخلاطة وسالب يزوّده. الماء المضاف بيتسجل لوحده فوق الحساب: الإجمالي = ماء التصميم + المضاف.',
    wsNoAgg: 'مفيش رطوبة/امتصاص ركام مدخلة: الركام مفترض SSD (تصحيح صفر).', wsNeg: 'تنبيه: ماء الخلاطة بعد التصحيح سالب - راجع المدخلات.',
    moistNeedAbs: 'أدخل الرطوبة والامتصاص معًا (اكتب 0 لو ركام SSD): ',
    moistFree: 'ماء حر صافي (لتر/م³)', moistFreeNote: 'موجب = يُخصم من ماء الخلاطة، سالب = يُضاف',
    convTitle: 'تحويل الوحدات', convKind: 'النوع', convFrom: 'من', convTo: 'إلى', convValue: 'القيمة', convResult: 'النتيجة',
    kindStrength: 'مقاومة', kindLength: 'طول', kindMass: 'كتلة', kindVolume: 'حجم', kindTemp: 'درجة حرارة',
    absSand: 'امتصاص الرمل %', absG1: 'امتصاص سن 1 %', absG2: 'امتصاص سن 2 %',
    ecSingle: 'حد النتيجة المنفردة (نسبة من fcu)', ecCount: 'عدد النتائج في المتوسط المتحرك', ecAvg: 'حد المتوسط المتحرك (نسبة من fcu)', ecOut: 'حد القيمة الشاذة (نسبة من fcu)', ecMin: 'أقل عدد مكعبات',
    c88Title: 'بند 8-8 (ECP 203-2025)', c88Note: 'حسب القيم المدخلة - المرجع: ECP 203-2025، البند 8-8، ص341 من الـ PDF. تقييم استرشادي وغير معتمد إلا باعتمادك أنت.',
    c88Fcu: 'fcu المستهدفة (MPa)', c88Cubes: 'مكعبات نفس الخلطة (قيم مفصولة بمسافة)', c88Batches: 'نتائج الخلطات (متوسط كل خلطة، نفس الدرجة والمورد)',
    c88Avg: 'متوسط النتيجة', c88Dropped: 'مكعبات مستبعدة (فرق أكبر من 20%)', c88Need3: 'لازم 3 مكعبات على الأقل',
    c88BelowFcu: 'نتائج تحت fcu', c88Floor: 'نتائج تحت 90% من fcu', c88Share: 'نسبة النتائج الفاشلة', c88Run: 'المتوسط المتحرك',
    c88ShareOk: 'نسبة الفاشل ضمن 5% (حسب القيم المدخلة)', c88ShareBad: 'نسبة الفاشل أعلى من 5%', c88FloorOk: 'لا نتيجة تحت 90% من fcu', c88FloorBad: 'يوجد نتيجة تحت 90% من fcu',
    c88RunOk: 'المتوسط المتحرك غير أقل من fcu', c88RunBad: 'المتوسط المتحرك أقل من fcu',
    c88Apply: 'تعبئة قيم بند 8-8', c88Applied: 'اتعبت القيم: منفرد 90%، متوسط متحرك 100%، حد أدنى 3 مكعبات (مرجع: بند 8-8). التقييم لسه غير معتمد لحد ما تعتمده.',
    c88Ref: 'مرجع الحدود', c88Samp: 'برنامج أخذ العينات (جدول 8-2-c)', c88SampOut: 'عدد المكعبات', c88D7: 'عند 7 أيام', c88D28: 'عند 28 يوم',
    c88SampNote: '6 مكعبات لأول 50 م³ ثم 6 لكل 100 م³ إضافية أو جزء منها، نصفها 7 أيام ونصفها 28 يوم.'
  },
  en: {
    home: 'Home', sets: 'Cubes', mixes: 'Mixes', calc: 'Calculator', more: 'More',
    dueToday: 'Due for crushing today', upcoming: 'Coming soon', totalSets: 'Sets', tested: 'Results entered', avg28: '28-day average',
    newSet: 'New set', newMix: 'New mix', save: 'Save', cancel: 'Cancel', del: 'Delete', edit: 'Edit',
    date: 'Date', mix: 'Mix', project: 'Project', label: 'Code', count: 'Cubes count', notes: 'Notes',
    strength: 'Strength', load: 'Load', age: 'Age', days: 'days', kgcm2: 'kg/cm²', mpa: 'MPa', ton: 't', kn: 'kN',
    enterResults: 'Enter crushing results', report: 'Report', share: 'Share', print: 'Print / PDF', back: 'Back',
    noData: 'No data yet', noDue: 'Nothing due for crushing today', noUpcoming: 'No crushing due within a week', tapNew: 'Tap New to start', settings: 'Settings', sync: 'Sync with PC',
    export: 'Export sync file', import: 'Import sync file', language: 'Language', theme: 'Theme', dark: 'Dark', light: 'Light', auto: 'Auto',
    units: 'Units', ecpTitle: 'Evaluation criteria (ECP 203)', ecpNote: 'User-entered values - UNVERIFIED: check the code before relying on them.',
    conflicts: 'Sync conflicts', keepPhone: 'Phone copy', keepFile: 'File copy', importedOk: 'Import done', backupSaved: 'Backup downloaded before import',
    kpis: 'KPIs', diagnosis: 'Diagnosis', passRate: 'Pass rate', perMix: 'Per mix',
    diagSpread: 'High spread within the same sample', diagWc: 'High water/cement ratio', diagCement: 'Low cement content', diagGain: 'Weak 7 to 28 day gain', diagBelow: '28-day average below target grade', diagNone: 'No clear problem indicators',
    batchVol: 'Batch volume (m3)', materials: 'Required materials', cement: 'Cement (kg)', water: 'Water (L)', sand: 'Sand (kg)', gravel: 'Gravel (kg)', gravel1: 'Stone 1 (kg)', gravel2: 'Stone 2 (kg)', admix: 'Admixture (ml)',
    neededSets: 'Sets needed', neededCubes: 'Cubes needed', target: 'Target',
    result28: '28-day result', result7: '7-day result', evalTitle: 'Results evaluation', unverified: 'UNVERIFIED',
    fillRequired: 'Fill the required fields', confirmDelete: 'Confirm delete? This cannot be undone.', deleted: 'Deleted', saved: 'Saved',
    fileBad: 'Invalid file or not a MixOra sync file', copied: 'Copied', shareNo: 'Sharing not available on this device',
    area: 'Area', dims: 'Cube dims (mm)', specimenN: 'Cube no.', add: 'Add', close: 'Close',
    importQ: 'Import sync file? A backup downloads first, then records merge newest-wins.',
    status: 'Status', pass: 'Within limits', fail: 'Below limits', pending: 'Not crushed', evalAdvisory: 'Advisory evaluation, unverified',
    singleLow: 'Single result below limit', avgLow: 'Moving average below limit', outlier: 'Possible outlier',
    verified: 'Verified', verifLabel: 'Evaluation status', evalVerified: 'Evaluation verified by the user',
    offlineReady: 'Ready to work offline', search: 'Search', all: 'All', chartAvg: '28-day average per mix',
    bkTitle: 'Full backup', bkNote: 'One file with all your data (sets, mixes, calibration, receiving, NCRs, pours). Works on any device or URL. Restore merges and never overwrites silently: a backup downloads first and any conflict is shown for you to choose.', bkExport: 'Full backup', bkRestore: 'Restore from backup', bkLast: 'Last backup', bkNever: 'No backup taken yet', bkEvery: 'Remind me to back up every (days, 0 = off)', bkDueMsg: 'Backup is due', bkDueNever: 'No backup taken yet', bkDaysAgo: 'days since last backup', bkBackupNow: 'Back up now',
    ntTitle: 'Notifications', ntNote: 'Local alerts appear when you open the app or while it is running in the background. Scheduled alerts while the app is closed or offline are not reliable for web apps (no push server, and many browsers lack local scheduling). So the due list always shows at the top of Home.', ntEnable: 'Enable notifications', ntDisable: 'Turn off notifications', ntOn: 'Notifications on', ntDenied: 'Browser denied permission. Change it in site settings', ntUnsupported: 'This browser does not support notifications', ntDueBody: 'cube sets due for crushing', ntBackupBody: 'Backup is due',
    dueBanner: 'Due for crushing', due7: '7-day break', due28: '28-day break', setsWord: 'set(s)',
    schedTitle: 'Crushing schedule', schedNote: 'Every set with uncrushed 7- or 28-day cubes, ordered by due date. Updates automatically when you enter a crushing result.', schedNone: 'No cubes waiting to be crushed', schedOver: 'Overdue', schedToday: 'Today', schedIn: 'in', schedLeft: 'left',
    aboutVer: 'MixOra Go - web v1.1', brand: 'App name', brandSubT: 'Subtitle', accentT: 'Accent color',
    logoTitle: 'Company logo in report', logoUpload: 'Upload logo', logoClear: 'Remove logo', logoSaved: 'Logo saved on device', logoBad: 'Invalid image file',
    logoNote: 'The logo is stored on your device only, never uploaded anywhere, and shows in the report header.',
    insufficient: 'Insufficient data', minSpecimens: 'Too few specimens', noGrade: 'Mix has no target grade', cube: 'cube',
    badNumber: 'Unclear number - check the entry',
    verifyBtn: 'Verify evaluation', unverifyBtn: 'Remove verification', unverifyQ: 'Remove verification and go back to "UNVERIFIED"?', verifiedOn: 'on',
    verifyGateMsg: 'By tapping "Verify evaluation" you confirm you reviewed the values and results yourself; verification is your decision and responsibility.', verifyNotePh: 'Note shown with verification (optional)',
    unitsNotSet: 'Units not set', unitsNotSetMsg: 'Set the measurement units in Settings and tap Save first. Anything typed before that is stored exactly as typed, with no conversion and no calculation.',
    storedRaw: 'Stored as typed', applyRawBtn: 'Treat stored values as the current display unit',
    limitsApplied: 'Applied limits (28-day)', limitSingle: 'Single', limitAvg: 'Average', limitOutlier: 'Outlier',
    limitsSrcUser: 'Source: values you entered', limitsSrcDefault: 'Source: default values - UNVERIFIED',
    passDefault: 'Within default limits (preliminary)', passP: 'Within limits (preliminary)', failP: 'Below limits (preliminary)', pending28: 'Awaiting 28-day result', evalPrelim: 'Preliminary advisory result for follow-up only, not formal acceptance. Assessment per clause 8-8 uses the values you enter in the Calculator.', bkCounts: 'Records in this browser', bkCountsNote: 'Compare these numbers across URLs/devices. The app never clears site data.',
    mixerCap: 'Mixer capacity (m3)', batches: 'Batches', perBatch: 'Materials per batch',
    moistTitle: 'Aggregate moisture correction', moistSand: 'Sand moisture %', moistG1: 'Stone 1 moisture %', moistG2: 'Stone 2 moisture %',
    moistNote: 'Basis: design quantities and design water are for SSD aggregate (saturated surface dry). Free water = moisture % - absorption % per aggregate: positive is taken out of the mixer water, negative (aggregate drier than SSD, it will absorb) is added to the mixer water. Percentages apply to the design weight. Advisory - check lab results before relying on it.',
    corrected: 'Corrected', newWater: 'Mixing water after correction',
    excelExport: 'Export Excel', excelOk: 'Excel file downloaded', excelNo: 'Excel library not loaded',
    ncrTitle: 'Nonconformance NCR/CAPA', ncrNew: 'New record', ncrDesc: 'Nonconformance description', ncrSev: 'Severity', sevMinor: 'Minor', sevMajor: 'Major',
    ncrOpen: 'Open', ncrClosed: 'Closed', ncrRoot: 'Root cause', ncrCorr: 'Corrective action', ncrPrev: 'Preventive action',
    ncrCloseQ: 'Close the record after actions are done?', ncrLink: 'Linked set',
    ncrNote: 'Internal follow-up log - not a replacement for the formal quality system.', ncrNone: 'No nonconformance records',
    calibTitle: 'Equipment calibration', calibNew: 'New equipment', calibName: 'Equipment name', calibLast: 'Last calibration', calibEvery: 'Every (months)',
    calibNext: 'Next calibration', calibOver: 'Overdue', calibSoon: 'Due soon', calibOk: 'Valid',
    calibDueMsg: 'Some equipment calibration is overdue or due soon - see the More tab',
    sieveTitle: 'Sieve analysis & fineness modulus', dryMass: 'Sample dry mass (g)', panLbl: 'Pan',
    retained: 'Retained (g)', pctRetained: '% retained', cumRetained: 'Cumulative % retained', sieveMm: 'Sieve (mm)',
    fmLbl: 'Fineness modulus FM', balanceLbl: 'Mass balance', balanceLimit: 'Balance diff limit %',
    limitMissing: 'Balance limit not entered - needs review before judging the balance', balanceDiffLbl: 'Balance diff %',
    withinBal: 'Balance diff within the entered limit', overBal: 'Balance diff exceeds the entered limit',
    sieveNote: 'Advisory: percentages are computed on the entered dry mass, and FM = sum of cumulative percentages / 100.',
    recvTitle: 'Material receiving log', recvNew: 'New receiving', recvMaterial: 'Material', recvSupplier: 'Supplier', recvSource: 'Source / quarry',
    recvLot: 'Lot / delivery doc no.', stReview: 'Under review', stApproved: 'Approved', stRejected: 'Rejected',
    approve: 'Approve', reject: 'Reject', recvNone: 'No receiving records',
    pourTitle: 'Pour sheets', pourNew: 'New pour sheet', pourWaste: 'Waste %', pourTruck: 'Truck capacity (m3)',
    pourCompany: 'Company', pourSite: 'Site', pourNo: 'Pour no.', pourTotal: 'Total incl. waste',
    pourTrucks: 'Truck split', pourNone: 'No saved pour sheets', pourView: 'View', truckN: 'Truck',
    pourNote: 'Advisory: quantities = per-m3 x volume x (1 + waste); truck split uses the entered truck capacity. Check the official batch order before relying on it.',
    wsTitle: 'Water balance (SSD basis)', wsDesign: 'Design water - SSD basis (L/m3)', wsAggAdj: 'Aggregate correction (L/m3)', wsExt: 'Added water, logged separately (L/m3)',
    wsMixer: 'Mixer water after correction', wsTotal: 'Total effective water',
    wsNote: 'Design water is on an SSD-aggregate basis. The aggregate correction comes from the moisture card (moisture - absorption per aggregate): positive reduces mixer water, negative increases it. Added water is logged on its own on top: total = design water + added.',
    wsNoAgg: 'No aggregate moisture/absorption entered: aggregate assumed SSD (zero correction).', wsNeg: 'Warning: mixer water after correction is negative - check the inputs.',
    moistNeedAbs: 'Enter moisture and absorption together (type 0 for SSD aggregate): ',
    moistFree: 'Net free water (L/m3)', moistFreeNote: 'positive = taken out of mixer water, negative = added',
    convTitle: 'Unit converter', convKind: 'Quantity', convFrom: 'From', convTo: 'To', convValue: 'Value', convResult: 'Result',
    kindStrength: 'Strength', kindLength: 'Length', kindMass: 'Mass', kindVolume: 'Volume', kindTemp: 'Temperature',
    absSand: 'Sand absorption %', absG1: 'Stone 1 absorption %', absG2: 'Stone 2 absorption %',
    ecSingle: 'Single result limit (ratio of fcu)', ecCount: 'Results in the running average', ecAvg: 'Running average limit (ratio of fcu)', ecOut: 'Outlier limit (ratio of fcu)', ecMin: 'Minimum cubes',
    c88Title: 'Clause 8-8 (ECP 203-2025)', c88Note: 'Per entered values - reference: ECP 203-2025, clause 8-8, PDF p.341. Advisory and unverified unless you verify it.',
    c88Fcu: 'Target fcu (MPa)', c88Cubes: 'Cubes of the same batch (space separated)', c88Batches: 'Batch results (average per batch, same grade and supplier)',
    c88Avg: 'Result average', c88Dropped: 'Discarded cubes (differ by more than 20%)', c88Need3: 'At least 3 cubes needed',
    c88BelowFcu: 'Results below fcu', c88Floor: 'Results below 90% of fcu', c88Share: 'Failing share', c88Run: 'Running average',
    c88ShareOk: 'Failing share within 5% (per entered values)', c88ShareBad: 'Failing share above 5%', c88FloorOk: 'No result below 90% of fcu', c88FloorBad: 'A result is below 90% of fcu',
    c88RunOk: 'Running average not below fcu', c88RunBad: 'Running average below fcu',
    c88Apply: 'Fill clause 8-8 values', c88Applied: 'Filled: single 90%, running average 100%, minimum 3 cubes (ref: clause 8-8). The evaluation stays unverified until you verify it.',
    c88Ref: 'Limits reference', c88Samp: 'Sampling plan (table 8-2-c)', c88SampOut: 'Cubes', c88D7: 'At 7 days', c88D28: 'At 28 days',
    c88SampNote: '6 cubes for the first 50 m3, then 6 per additional 100 m3 or part, half at 7 days and half at 28 days.'
  }
};
function t(k) { return (STR[S.lang] && STR[S.lang][k]) || STR.en[k] || k; }

// ---------- helpers ----------
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function bdiAr(s) { return '<bdi>' + esc(s) + '</bdi>'; }
function bdiLtr(s) { return '<bdi dir="ltr">' + esc(s) + '</bdi>'; }
function uid() { return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function nowIso() { return new Date().toISOString(); }
function todayStr() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function addDays(dateStr, n) { const d = new Date(dateStr + 'T00:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function fmtNum(x, dp) { if (x == null || !isFinite(x)) return '-'; return Number(x).toFixed(dp == null ? 1 : dp); }
function fmtStrength(mpa) { if (mpa == null || !isFinite(mpa)) return '-'; return S.strengthUnit === 'kgcm2' ? fmtNum(mpa * KGCM2_PER_MPA, 0) : fmtNum(mpa, 1); }
function strengthUnitLabel() { return S.strengthUnit === 'kgcm2' ? t('kgcm2') : t('mpa'); }
function verifLabel() { return S.verification === 'verified' ? t('verified') : t('unverified'); }
function verifNote() {
  if (S.verification !== 'verified') return t('evalAdvisory');
  let s = t('evalVerified');
  if (S.verificationAt) s += ' ' + t('verifiedOn') + ' ' + String(S.verificationAt).slice(0, 10);
  if (S.verificationNote) s += ' - ' + S.verificationNote;
  return s;
}
function loadUnitLabel() { return S.loadUnit === 'ton' ? t('ton') : t('kn'); }
function loadToKn(v) { return S.loadUnit === 'ton' ? v * KN_PER_TON : v; }
function knToLoad(kn) { return S.loadUnit === 'ton' ? kn / KN_PER_TON : kn; }
function gradeMpa(mix) { const g = parseFloat(mix && mix.grade); return isFinite(g) ? g : null; }
// Arabic-Indic (٠-٩) and Eastern Arabic (۰-۹) digits + Arabic separators -> ASCII. Refuses to guess when unclear.
function normDigits(s) {
  return String(s == null ? '' : s)
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/٫/g, '.').replace(/[٬\s]/g, '').trim();
}
function parseNumStrict(s) {
  const v = normDigits(s);
  if (v === '') return { ok: false, empty: true, value: null };
  if (!/^-?\d*\.?\d+$/.test(v)) return { ok: false, empty: false, value: null };
  const x = parseFloat(v);
  return isFinite(x) ? { ok: true, empty: false, value: x } : { ok: false, empty: false, value: null };
}
function indexBy(list, key) { const m = new Map(); list.forEach(r => { const k = r[key]; const a = m.get(k); if (a) a.push(r); else m.set(k, [r]); }); return m; }
function dueDateFor(setDate, age) { return addDays(setDate, age); }
function unitsReady() { return S.unitsSet !== false; }
function addMonths(dateStr, m) { const d = new Date(dateStr + 'T00:00:00'); d.setMonth(d.getMonth() + m); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

// ---------- IndexedDB ----------
let _db = null;
function dbOpen() {
  return new Promise((res, rej) => {
    const rq = indexedDB.open(DB_NAME, DB_VER);
    rq.onupgradeneeded = e => {
      const db = e.target.result;
      TABLES.concat(LOCAL_TABLES).forEach(name => { if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' }); });
    };
    rq.onsuccess = e => { _db = e.target.result; res(_db); };
    rq.onerror = () => rej(rq.error);
  });
}
function tx(store, mode, fn) {
  return new Promise((res, rej) => {
    const t2 = _db.transaction(store, mode), os = t2.objectStore(store), out = fn(os);
    t2.oncomplete = () => res(out && out.result !== undefined ? out.result : undefined);
    t2.onerror = () => rej(t2.error);
  });
}
const dbAll = store => new Promise((res, rej) => { const rq = _db.transaction(store).objectStore(store).getAll(); rq.onsuccess = () => res(rq.result || []); rq.onerror = () => rej(rq.error); });
const dbPut = (store, rec) => new Promise((res, rej) => { const t2 = _db.transaction(store, 'readwrite'); t2.objectStore(store).put(rec); t2.oncomplete = () => res(rec); t2.onerror = () => rej(t2.error); });
const dbDel = (store, id) => new Promise((res, rej) => { const t2 = _db.transaction(store, 'readwrite'); t2.objectStore(store).delete(id); t2.oncomplete = () => res(); t2.onerror = () => rej(t2.error); });

// ---------- toast + modal ----------
function toast(msg) {
  const root = $('#toastRoot'); const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg; root.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
function openModal(html) {
  const root = $('#modalRoot');
  root.innerHTML = '<div class="modal-ov"><div class="modal-box">' + html + '</div></div>';
  $('.modal-ov', root).addEventListener('click', e => { if (e.target.classList.contains('modal-ov')) closeModal(); });
  return $('.modal-box', root);
}
function closeModal() { $('#modalRoot').innerHTML = ''; }
function confirmDlg(msg) {
  return new Promise(res => {
    const box = openModal('<h3>' + esc(msg) + '</h3><div class="row-actions"><button class="btn danger" id="cfYes">' + t('del') + '</button><button class="btn sec" id="cfNo">' + t('cancel') + '</button></div>');
    $('#cfYes', box).onclick = () => { closeModal(); res(true); };
    $('#cfNo', box).onclick = () => { closeModal(); res(false); };
  });
}

// ---------- domain: evaluation + diagnosis ----------
function specCode(set, sp) { return set.label + '-' + sp.age_days + 'd-' + sp.n; }
function groupByAge(specs) { const m = {}; specs.forEach(sp => { (m[sp.age_days] = m[sp.age_days] || []).push(sp); }); return m; }
function groupStrengths(list) { return list.map(sp => sp.strength_mpa).filter(v => v != null && isFinite(v)); }
function avg(arr) { return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null; }

function evalSet(specs, mix) {
  const g = gradeMpa(mix), e = S.ecp, findings = [];
  const groups = groupByAge(specs);
  let tested = 0; const total = specs.length;
  Object.keys(groups).forEach(age => { tested += groups[age].filter(sp => sp.strength_mpa != null).length; });
  if (!tested) return { status: 'pending', findings, tested, total };
  if (!mix || !g) { findings.push({ key: 'noGrade', age: '-', note: '' }); return { status: 'insufficient', findings, tested, total }; }
  let failed = false, insuff = false;
  Object.keys(groups).forEach(age => {
    if (parseInt(age) < 28) return; // acceptance is judged on 28-day results only
    const list = groups[age].filter(sp => sp.strength_mpa != null).sort((a, b) => a.n - b.n);
    const vals = list.map(sp => sp.strength_mpa);
    if (!vals.length) return;
    if (vals.length < e.minSpecimens) { findings.push({ key: 'minSpecimens', age, note: vals.length + ' < ' + e.minSpecimens }); insuff = true; }
    list.forEach(sp => {
      const v = sp.strength_mpa;
      if (v < g * e.outlierRatio) { findings.push({ key: 'outlier', age, cubes: [sp.n], note: fmtStrength(v) + ' ' + strengthUnitLabel() }); failed = true; }
      else if (v < g * e.singleTestMinRatio) { findings.push({ key: 'singleLow', age, cubes: [sp.n], note: fmtStrength(v) + ' ' + strengthUnitLabel() }); failed = true; }
    });
    for (let i = 0; i + e.movingAvgCount <= vals.length; i++) {
      const w = vals.slice(i, i + e.movingAvgCount);
      if (avg(w) < g * e.movingAvgMinRatio) { findings.push({ key: 'avgLow', age, cubes: list.slice(i, i + e.movingAvgCount).map(sp => sp.n), note: fmtStrength(avg(w)) + ' ' + strengthUnitLabel() }); failed = true; break; }
    }
  });
  const has28 = Object.keys(groups).some(a => parseInt(a) >= 28 && groups[a].some(sp => sp.strength_mpa != null));
  const status = failed ? 'fail' : insuff ? 'insufficient' : (!has28 || tested < total ? 'pending' : 'pass');
  const limits = g ? { singleMin: g * e.singleTestMinRatio, avgMin: g * e.movingAvgMinRatio, outlierMin: g * e.outlierRatio, avgCount: e.movingAvgCount, userSet: !!S.ecpUserSet } : null;
  return { status, findings, tested, total, limits, has28 };
}

function diagnose(specs, mix) {
  const out = [], groups = groupByAge(specs);
  Object.keys(groups).forEach(age => {
    const vals = groupStrengths(groups[age]);
    if (vals.length >= 2) {
      const a = avg(vals), mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals);
      if (a && (mx - mn) / a > 0.10) out.push('diagSpread');
    }
  });
  if (mix) {
    const wc = parseFloat(mix.wc), cem = parseFloat(mix.cement_kg);
    if (isFinite(wc) && wc > 0.55) out.push('diagWc');
    if (isFinite(cem) && cem > 0 && cem < 250) out.push('diagCement');
    const g = gradeMpa(mix);
    const v7 = groups[7] ? avg(groupStrengths(groups[7])) : null;
    const v28 = groups[28] ? avg(groupStrengths(groups[28])) : null;
    if (v7 && v28 && v28 < v7 * 1.25) out.push('diagGain');
    if (v28 && g && v28 < g) out.push('diagBelow');
  }
  return out;
}

function summarizeFindings(findings) {
  const by = {};
  findings.forEach(f => {
    const k = f.key; by[k] = by[k] || { ages: new Set(), cubes: new Set(), count: 0 };
    if (f.age !== '-') by[k].ages.add(f.age);
    by[k].count++; (f.cubes || []).forEach(c => by[k].cubes.add(c));
  });
  return Object.keys(by).map(k => {
    const b = by[k];
    let s = t(k) + (b.count > 1 ? ' ×' + b.count : '');
    if (b.ages.size) s += ' (' + Array.from(b.ages).map(a => a + 'd').join('، ') + ')';
    if (b.cubes.size) s += ' - ' + t('cube') + ' ' + Array.from(b.cubes).join('، ');
    return s;
  });
}
// pass is only claimed as-is against user-entered limits; with default limits the badge says so (never a bare "compliant")
function statusBadge(ev) {
  if (ev.status === 'pass') return (ev.limits && !ev.limits.userSet) ? '<span class="badge warn">' + t('passDefault') + '</span>' : '<span class="badge ok">' + t('passP') + '</span>';
  if (ev.status === 'fail') return '<span class="badge bad">' + t('failP') + '</span>';
  if (ev.status === 'insufficient') return '<span class="badge mut">' + t('insufficient') + '</span>';
  return '<span class="badge mut">' + ((ev.tested && !ev.has28 && ev.status === 'pending') ? t('pending28') : t('pending')) + '</span>';
}
function limitsLine(ev) {
  if (!ev.limits) return '';
  const L = ev.limits;
  return '<div class="note">' + t('limitsApplied') + ': ' + t('limitSingle') + ' ' + bdiLtr('≥ ' + fmtStrength(L.singleMin)) + ' · ' + t('limitAvg') + '(' + L.avgCount + ') ' + bdiLtr('≥ ' + fmtStrength(L.avgMin)) + ' · ' + t('limitOutlier') + ' ' + bdiLtr('≥ ' + fmtStrength(L.outlierMin)) + ' ' + strengthUnitLabel() + '<br>' + (L.userSet ? t('limitsSrcUser') : t('limitsSrcDefault')) + (S.clauseRef ? ' · ' + bdiLtr(S.clauseRef) : '') + '</div>';
}
function calcBatch(mix, vol, m3, cubes, mixerM3) {
  const rows = [['cement', mix.cement_kg, 'kg'], ['water', mix.water_l, 'L'], ['sand', mix.sand_kg, 'kg']];
  if (mix.gravel1_kg != null || mix.gravel2_kg != null) { rows.push(['gravel1', mix.gravel1_kg, 'kg'], ['gravel2', mix.gravel2_kg, 'kg']); }
  else rows.push(['gravel', mix.gravel_kg, 'kg']);
  rows.push(['admix', mix.admixture_ml, 'ml']);
  const setsN = Math.max(1, Math.ceil(vol / (m3 || 80)));
  // mixer capacity is already in m3: per-batch = per-m3 x capacity. Never divide by 1000 - kg/m3 x m3 = kg.
  const cap = parseFloat(mixerM3);
  const hasCap = isFinite(cap) && cap > 0;
  const batches = hasCap ? Math.max(1, Math.ceil(vol / cap)) : null;
  const batchRows = hasCap ? rows.map(r => [r[0], r[1] != null && isFinite(r[1]) ? r[1] * cap : null, r[2]]) : null;
  return { rows, setsN, cubesN: setsN * (cubes || 6), cap: hasCap ? cap : null, batches, batchRows };
}
// surface-moisture correction per 1 m3: aggregate weight rises by kg*pct%, mixing water drops by the same kg.
function moistureCorrection(mix, m) {
  // Basis: design quantities and design water are for SSD aggregate. Per aggregate: free water % = moisture % - absorption %.
  // Positive free water rides in with the aggregate and is taken OUT of the mixing water; negative (aggregate drier than SSD,
  // it will absorb) is ADDED to the mixing water. Percentages are applied to the SSD design weight (site approximation).
  const parts = [], missing = [];
  const add = (key, kg, mo, ab) => {
    if (kg == null || !isFinite(kg)) return;
    const hasM = mo != null && isFinite(mo), hasA = ab != null && isFinite(ab);
    if (!hasM && !hasA) return;                       // nothing entered for this aggregate: assumed SSD
    if (!(hasM && hasA)) { missing.push(key); return; } // need both, never guess the other one
    const free = mo - ab;
    parts.push({ key, base: kg, moist: mo, abs: ab, free, corrected: kg * (1 + free / 100), waterCut: kg * free / 100 });
  };
  add('sand', mix.sand_kg, m.sand, m.absSand);
  if (mix.gravel1_kg != null || mix.gravel2_kg != null) { add('gravel1', mix.gravel1_kg, m.gravel1, m.absGravel1); add('gravel2', mix.gravel2_kg, m.gravel2, m.absGravel2); }
  else add('gravel', mix.gravel_kg, m.gravel1, m.absGravel1); // legacy single gravel uses the stone-1 inputs
  const totalCut = parts.reduce((a, p) => a + p.waterCut, 0); // L per m3, positive = take out of mixing water
  const water = (mix.water_l != null && isFinite(mix.water_l)) ? { base: mix.water_l, corrected: mix.water_l - totalCut } : null;
  return { parts, water, totalCut, missing };
}
// sieve analysis / fineness modulus. Percentages on the entered dry mass; FM = sum of cumulative % retained / 100.
const SIEVE_SIZES = ['4.75', '2.36', '1.18', '0.60', '0.30', '0.15'];
function sieveAnalysis(dryMass, retained, pan, balanceLimit) {
  const dry = parseFloat(dryMass);
  if (!isFinite(dry) || dry <= 0) return null;
  let cum = 0, sum = 0;
  const rows = SIEVE_SIZES.map(sz => {
    const m = (retained && retained[sz] != null && isFinite(retained[sz])) ? retained[sz] : 0;
    sum += m; cum += m / dry * 100;
    return { sieve: sz, mass: m, pct: m / dry * 100, cumPct: cum };
  });
  const panM = (pan != null && isFinite(pan)) ? pan : 0;
  sum += panM;
  const balance = sum / dry * 100, balanceDiff = Math.abs(100 - balance);
  const fm = rows.reduce((a, r) => a + r.cumPct, 0) / 100;
  const lim = (balanceLimit != null && isFinite(balanceLimit) && balanceLimit > 0) ? balanceLimit : null;
  // no user-entered limit => the balance is reported, never judged
  const balanceState = lim == null ? 'review' : balanceDiff <= lim ? 'within' : 'over';
  return { rows, pan: panM, total: sum, balance, balanceDiff, fm, limit: lim, balanceState };
}
// water split per 1 m3: the mixer batches design water minus absorption; external water is added on site.
function waterSplit(design, aggFree, added) {
  // design water is on an SSD basis. aggFree = net free water on the aggregate in L/m3 (positive = surplus, negative = shortfall).
  // mixer water = design - aggFree. added (site / retemper) water is logged separately and sits on top: total effective = design + added.
  const d = parseFloat(design);
  if (!isFinite(d) || d <= 0) return null;
  const f = (aggFree != null && isFinite(aggFree)) ? Number(aggFree) : 0;
  const w = (added != null && isFinite(added)) ? Number(added) : 0;
  const mixer = d - f;
  return { design: d, aggFree: f, aggAdjust: -f, mixer, added: w, total: mixer + f + w, mixerNegative: mixer < 0 };
}
// pour/batch sheet: per-m3 quantities x volume x (1 + waste%), split over the entered truck capacity.
const POUR_PARTS = [['cement', 'kg'], ['water', 'L'], ['sand', 'kg'], ['gravel1', 'kg'], ['gravel2', 'kg'], ['gravel', 'kg'], ['admix', 'ml']];
function pourSheet(perM3, volM3, wastePct, truckM3) {
  const vol = parseFloat(volM3);
  if (!perM3 || !isFinite(vol) || vol <= 0) return null;
  const w = (wastePct != null && isFinite(wastePct)) ? Number(wastePct) : 0;
  const totalVol = vol * (1 + w / 100);
  const parts = POUR_PARTS.filter(p => perM3[p[0]] != null && isFinite(perM3[p[0]]))
    .map(p => ({ key: p[0], unit: p[1], perM3: Number(perM3[p[0]]), total: Number(perM3[p[0]]) * totalVol }));
  const cap = parseFloat(truckM3);
  let trucks = null;
  if (isFinite(cap) && cap > 0) {
    const n = Math.max(1, Math.ceil(totalVol / cap - 1e-9));
    trucks = [];
    let left = totalVol;
    for (let i = 0; i < n; i++) {
      const tv = i < n - 1 ? cap : left;
      left -= tv;
      const materials = {}; parts.forEach(p => { materials[p.key] = p.perM3 * tv; });
      trucks.push({ n: i + 1, vol: tv, materials });
    }
  }
  return { totalVol, wastePct: w, parts, trucks, truckM3: (isFinite(cap) && cap > 0) ? cap : null };
}
// unit converter: linear kinds convert through a base unit, temperature by formula.
const UNITS = {
  strength: { mpa: 1, kgcm2: 1 / KGCM2_PER_MPA, psi: 0.006894757 },
  length: { mm: 1, cm: 10, m: 1000, 'in': 25.4, ft: 304.8 },
  mass: { kg: 1, t: 1000, lb: 0.45359237 },
  volume: { l: 1, m3: 1000, ft3: 28.3168466, gal: 3.785411784 },
  temp: { c: 'C', f: 'F' }
};
const UNIT_LABELS = { mpa: 'MPa', kgcm2: 'kg/cm²', psi: 'psi', mm: 'mm', cm: 'cm', m: 'm', 'in': 'in', ft: 'ft', kg: 'kg', t: 't', lb: 'lb', l: 'L', m3: 'm³', ft3: 'ft³', gal: 'gal', c: '°C', f: '°F' };
function convertUnit(kind, from, to, value) {
  const v = parseFloat(value);
  if (!isFinite(v)) return null;
  if (kind === 'temp') {
    if (from === to) return v;
    if (from === 'c' && to === 'f') return v * 9 / 5 + 32;
    if (from === 'f' && to === 'c') return (v - 32) * 5 / 9;
    return null;
  }
  const tbl = UNITS[kind];
  if (!tbl || tbl[from] == null || tbl[to] == null) return null;
  return v * tbl[from] / tbl[to];
}
// ECP 203-2025 clause 8-8 helpers (user-entered rules, applied only after the user taps the clause button)
const CLAUSE_REF = 'ECP 203-2025, clause 8-8, PDF p.341';
function parseList(str) {
  const parts = String(str || '').split(/[\s,;\u061b\u060c]+/).map(normDigits).filter(Boolean);
  const vals = parts.map(Number);
  return { vals: vals.filter(isFinite), bad: vals.some(v => !isFinite(v)), empty: parts.length === 0 };
}
// one test result = average of >=3 cubes of the same batch; a cube differing more than discardPct from the mean is discarded, then recomputed
function cubeAverage(vals, discardPct) {
  const v = (vals || []).filter(x => x != null && isFinite(x));
  if (v.length < 3) return { ok: false, n: v.length };
  const mean = avg(v), lim = (discardPct != null ? discardPct : 20) / 100;
  const kept = [], dropped = [];
  v.forEach((x, i) => { if (Math.abs(x - mean) / mean > lim) dropped.push(i + 1); else kept.push(x); });
  return { ok: true, n: v.length, mean, dropped, keptCount: kept.length, average: kept.length ? avg(kept) : null };
}
// batch results of one grade and supplier vs fcu: none below 90% fcu, failing (below fcu) <= failSharePct of all, running average >= fcu
function clause88Check(results, fcu, failSharePct) {
  const v = (results || []).filter(x => x != null && isFinite(x));
  if (!v.length || !isFinite(fcu) || fcu <= 0) return null;
  const share = failSharePct != null ? failSharePct : 5;
  const belowFcu = v.filter(x => x < fcu).length;
  const belowFloor = v.filter(x => x < fcu * 0.90).length;
  const failShare = belowFcu / v.length * 100, runAvg = avg(v);
  return { n: v.length, belowFcu, belowFloor, failShare, shareOk: failShare <= share, floorOk: belowFloor === 0, runAvg, runOk: runAvg >= fcu };
}
// sampling table 8-2-c: 6 cubes for the first 50 m3, then 6 per additional 100 m3 or part; half at 7 days, half at 28
function samplingPlan(m3) {
  const v = parseFloat(m3);
  if (!isFinite(v) || v <= 0) return null;
  const cubes = 6 + (v > 50 ? Math.ceil((v - 50) / 100 - 1e-9) * 6 : 0);
  return { m3: v, cubes, d7: cubes / 2, d28: cubes / 2 };
}
function specimenPlan(count) {
  const plan = []; let n7 = 0, n28 = count;
  if (count >= 4) { n7 = Math.floor(count / 2); n28 = count - n7; }
  for (let i = 1; i <= n7; i++) plan.push({ age_days: 7, n: i });
  for (let i = 1; i <= n28; i++) plan.push({ age_days: 28, n: i });
  return plan;
}

// ---------- data ops ----------
async function createSet(rec) {
  const set = Object.assign({ id: uid(), created_at: nowIso(), updated_at: nowIso() }, rec);
  await dbPut('sets', set);
  for (const p of specimenPlan(parseInt(set.cast_count) || 6)) await dbPut('specimens', mkSpec(set.id, p.age_days, p.n));
  return set;
}
function mkSpec(set_id, age, n) {
  return { id: uid(), set_id, age_days: age, n, dims_mm: 150, area_mm2: 150 * 150, load_kn: null, strength_mpa: null, created_at: nowIso(), updated_at: nowIso() };
}
async function setWithDetails(setId) {
  const [sets, mixes, specs] = await Promise.all([dbAll('sets'), dbAll('mixes'), dbAll('specimens')]);
  const set = sets.find(s => s.id === setId);
  return { set, mix: mixes.find(m => m.id === (set && set.mix_id)), specs: specs.filter(s => s.set_id === setId).sort((a, b) => a.age_days - b.age_days || a.n - b.n) };
}
async function deleteSetDeep(setId) {
  const specs = await dbAll('specimens');
  for (const sp of specs.filter(s => s.set_id === setId)) await dbDel('specimens', sp.id);
  await dbDel('sets', setId);
}

// ---------- KPIs ----------
async function computeKpis() {
  const [sets, mixes, specs] = await Promise.all([dbAll('sets'), dbAll('mixes'), dbAll('specimens')]);
  const tested = specs.filter(s => s.strength_mpa != null).length;
  let pass = 0, evald = 0; const perMix = {};
  const bySet = indexBy(specs, 'set_id'), mixById = new Map(mixes.map(m => [m.id, m]));
  sets.forEach(set => {
    const mix = mixById.get(set.mix_id);
    const sp = bySet.get(set.id) || [];
    const ev = evalSet(sp, mix);
    if (ev.status === 'pass' || ev.status === 'fail') { evald++; if (ev.status === 'pass') pass++; }
    if (mix) {
      const g28 = sp.filter(s => s.age_days === 28 && s.strength_mpa != null).map(s => s.strength_mpa);
      if (g28.length) {
        perMix[mix.id] = perMix[mix.id] || { name: mix.name, vals: [] };
        perMix[mix.id].vals.push(avg(g28));
      }
    }
  });
  const avg28all = []; Object.keys(perMix).forEach(k => { const p = perMix[k]; p.avg = avg(p.vals); if (p.avg != null) avg28all.push(p.avg); });
  return { totalSets: sets.length, totalSpecs: specs.length, tested, passRate: evald ? Math.round(pass * 100 / evald) : null, perMix, avg28: avg(avg28all) };
}
function dueLists(sets, specs) {
  const today = todayStr(), due = [], upcoming = [];
  const testedIds = new Set(specs.filter(s => s.strength_mpa != null).map(s => s.id)), bySet = indexBy(specs, 'set_id');
  sets.forEach(set => {
    [7, 28].forEach(age => {
      const group = (bySet.get(set.id) || []).filter(s => s.age_days === age);
      if (!group.length) return;
      const allTested = group.every(s => testedIds.has(s.id));
      if (allTested) return;
      const d = dueDateFor(set.date, age);
      if (d <= today) due.push({ set, age, due: d, remaining: group.filter(s => !testedIds.has(s.id)).length });
      else if (addDays(today, 7) >= d) upcoming.push({ set, age, due: d, remaining: group.filter(s => !testedIds.has(s.id)).length });
    });
  });
  due.sort((a, b) => a.due < b.due ? -1 : 1); upcoming.sort((a, b) => a.due < b.due ? -1 : 1);
  return { due, upcoming };
}

// full crushing schedule: every set x age (7/28) that still has uncrushed cubes, any horizon
function scheduleRows(sets, specs) {
  const today = todayStr(), rows = [], bySet = indexBy(specs, 'set_id');
  sets.forEach(set => {
    [7, 28].forEach(age => {
      const group = (bySet.get(set.id) || []).filter(s => s.age_days === age);
      if (!group.length) return;
      const open = group.filter(s => s.strength_mpa == null);
      if (!open.length) return;
      const due = dueDateFor(set.date, age);
      const days = Math.round((new Date(due + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000);
      rows.push({ set, age, due, daysLeft: days, state: days < 0 ? 'overdue' : days === 0 ? 'today' : 'later', remaining: open.length, total: group.length, cubes: open.map(x => x.n).sort((a, b) => a - b) });
    });
  });
  rows.sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : a.age - b.age);
  return rows;
}

// ---------- shell + theme/lang ----------
let VIEW = { tab: 'home', param: null };
function applyShell() {
  document.documentElement.lang = S.lang;
  document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.style.setProperty('--accent', S.accent);
  document.documentElement.style.setProperty('--accent2', S.accent2);
  const theme = S.theme === 'auto' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : S.theme;
  document.documentElement.dataset.theme = theme;
  $('#brandName').textContent = S.brandTitle;
  $('#brandSub').textContent = S.brandSub;
  $('#langBtn').textContent = S.lang === 'ar' ? 'EN' : 'ع';
  renderNav();
}
function renderNav() {
  const svg = (p) => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  const tabs = [
    ['home', svg('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>'), t('home')],
    ['sets', svg('<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>'), t('sets')],
    ['mixes', svg('<path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>'), t('mixes')],
    ['calc', svg('<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 7h8"/><path d="M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>'), t('calc')],
    ['more', svg('<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>'), t('more')]
  ];
  $('#bottomnav').innerHTML = tabs.map(x =>
    '<button data-tab="' + x[0] + '" class="' + (VIEW.tab === x[0] || (VIEW.tab === 'setDetail' && x[0] === 'sets') ? 'on' : '') + '"><span class="ico">' + x[1] + '</span><span>' + x[2] + '</span></button>').join('');
  $$('#bottomnav button').forEach(b => b.onclick = () => go(b.dataset.tab));
}
function go(tab, param) { VIEW = { tab, param: param || null }; renderNav(); render(); window.scrollTo(0, 0); }

// ---------- views ----------
async function render() {
  const main = $('#main');
  if (VIEW.tab === 'home') return renderHome(main);
  if (VIEW.tab === 'sets') return renderSets(main);
  if (VIEW.tab === 'setDetail') return renderSetDetail(main, VIEW.param);
  if (VIEW.tab === 'mixes') return renderMixes(main);
  if (VIEW.tab === 'calc') return renderCalc(main);
  if (VIEW.tab === 'schedule') return renderSchedule(main);
  if (typeof EXTRA_VIEWS !== 'undefined' && EXTRA_VIEWS[VIEW.tab]) return EXTRA_VIEWS[VIEW.tab](main);
  if (VIEW.tab === 'more') return renderMore(main);
}

async function renderHome(main) {
  const [sets, specs, eq] = await Promise.all([dbAll('sets'), dbAll('specimens'), dbAll('equipment')]);
  const k = await computeKpis();
  const { due, upcoming } = dueLists(sets, specs);
  let html = '';
  if (due.length) { const ds = dueSummary(due); html += '<div class="card"><div class="msg warn"><b>' + t('dueBanner') + ':</b> ' + (ds.d7 ? ds.d7 + ' × ' + t('due7') : '') + (ds.d7 && ds.d28 ? ' · ' : '') + (ds.d28 ? ds.d28 + ' × ' + t('due28') : '') + '</div></div>'; }
  if (backupDue()) { const dd = backupDaysSince(); html += '<div class="card"><div class="msg warn">' + t('bkDueMsg') + ' (' + (dd == null ? t('bkDueNever') : dd + ' ' + t('bkDaysAgo')) + ')</div><div class="row-actions"><button class="btn small" id="hmBackup">' + t('bkBackupNow') + '</button></div></div>'; }
  const dueEq = eq.filter(e => calibInfo(e).state !== 'ok');
  if (dueEq.length) html += '<div class="card"><div class="msg warn">' + t('calibDueMsg') + ' (' + dueEq.length + ')</div></div>';
  html += '<div class="kpis">'
    + kpi(fmtNum(k.totalSets, 0), t('totalSets')) + kpi(k.tested + '/' + k.totalSpecs, t('tested'))
    + kpi(k.avg28 != null ? fmtStrength(k.avg28) : '-', t('avg28') + (k.avg28 != null ? ' ' + strengthUnitLabel() : '')) + '</div>';
  html += '<div class="card"><h2>' + t('dueToday') + '</h2>';
  if (!due.length) html += '<div class="empty"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--ok)" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5.5-6.5"/></svg><br>' + t('noDue') + '</div>';
  due.slice(0, 30).forEach(d => {
    html += '<div class="list-item tap" data-set="' + d.set.id + '"><div class="li-main"><div class="li-title">' + bdiAr(d.set.label) + ' <span class="badge warn">' + d.age + ' ' + t('days') + '</span></div>'
      + '<div class="li-sub">' + bdiAr(d.set.project || '') + ' · ' + bdiLtr(d.due) + ' · ' + d.remaining + ' ⏳</div></div><span>›</span></div>';
  });
  if (due.length > 30) html += '<div class="note">+' + (due.length - 30) + ' ' + t('schedTitle') + ' ›</div>';
  html += '</div><div class="card"><h2>' + t('upcoming') + '</h2>';
  if (!upcoming.length) html += '<div class="empty">' + t('noUpcoming') + '</div>';
  upcoming.slice(0, 30).forEach(d => {
    html += '<div class="list-item tap" data-set="' + d.set.id + '"><div class="li-main"><div class="li-title">' + bdiAr(d.set.label) + ' <span class="badge info">' + d.age + ' ' + t('days') + '</span></div>'
      + '<div class="li-sub">' + bdiLtr(d.due) + '</div></div><span>›</span></div>';
  });
  html += '</div><button class="btn sec block" id="hmSched" style="margin-bottom:8px">' + t('schedTitle') + '</button><button class="btn block" id="hmNew">' + t('newSet') + '</button>';
  main.innerHTML = html;
  $('#hmNew').onclick = () => setForm();
  $('#hmSched').onclick = () => go('schedule');
  if ($('#hmBackup')) $('#hmBackup').onclick = fullBackupExport;
  $$('.list-item[data-set]', main).forEach(el => el.onclick = () => go('setDetail', el.dataset.set));
}
const XSCH = {};
async function renderSchedule(main) {
  const [sets, specs] = await Promise.all([dbAll('sets'), dbAll('specimens')]);
  const rows = scheduleRows(sets, specs);
  let html = '<div class="row-actions noprint" style="margin:0 0 12px"><button class="btn sec small" id="scBack">‹ ' + t('back') + '</button></div>';
  html += '<div class="card"><h2>' + t('schedTitle') + '</h2><div class="note">' + t('schedNote') + '</div>';
  if (!rows.length) html += '<div class="empty">' + t('schedNone') + '</div>';
  const lim = (XSCH.n = XSCH.n || 100);
  rows.slice(0, lim).forEach(r => {
    const st = r.state === 'overdue' ? '<span class="badge bad">' + t('schedOver') + ' ' + bdiLtr(Math.abs(r.daysLeft)) + ' ' + t('days') + '</span>' : r.state === 'today' ? '<span class="badge warn">' + t('schedToday') + '</span>' : '<span class="badge info">' + t('schedIn') + ' ' + bdiLtr(r.daysLeft) + ' ' + t('days') + '</span>';
    html += '<div class="list-item tap" data-set="' + r.set.id + '"><div class="li-main"><div class="li-title">' + bdiAr(r.set.label) + ' <span class="badge mut">' + r.age + ' ' + t('days') + '</span> ' + st + '</div>'
      + '<div class="li-sub">' + bdiAr(r.set.project || '') + ' · ' + bdiLtr(r.due) + ' · ' + t('schedLeft') + ' ' + bdiLtr(r.remaining + '/' + r.total) + ' (#' + bdiLtr(r.cubes.join(',')) + ')</div></div><span>›</span></div>';
  });
  if (rows.length > lim) html += '<button class="btn sec block" id="scMore">' + t('showMore') + ' (' + (rows.length - lim) + ')</button>';
  html += '</div>';
  main.innerHTML = html;
  $('#scBack').onclick = () => { XSCH.n = 100; go('home'); };
  const sm = $('#scMore'); if (sm) sm.onclick = () => { XSCH.n += 100; renderSchedule(main); };
  $$('.list-item[data-set]', main).forEach(el => el.onclick = () => go('setDetail', el.dataset.set));
}
function kpi(big, small) { return '<div class="kpi"><div class="big">' + big + '</div><small>' + small + '</small></div>'; }

async function renderSets(main) {
  const [sets, mixes, specs] = await Promise.all([dbAll('sets'), dbAll('mixes'), dbAll('specimens')]);
  sets.sort((a, b) => (b.date + (b.created_at || '')).localeCompare(a.date + (a.created_at || '')));
  let html = '<div class="row-actions" style="margin:0 0 12px"><button class="btn" id="stNew">' + t('newSet') + '</button><input id="stQ" placeholder="' + t('search') + '" style="flex:1;margin:0"></div>';
  html += '<div class="note" style="margin-bottom:8px">' + verifNote() + ' ' + t('evalPrelim') + '</div><div id="stList"></div>';
  main.innerHTML = html;
  $('#stNew').onclick = () => setForm();
  const bySet = indexBy(specs, 'set_id'), mixById = new Map(mixes.map(m => [m.id, m]));
  let limit = 60;
  const draw = q => {
    const list = sets.filter(s => !q || (s.label + ' ' + (s.project || '')).toLowerCase().includes(q.toLowerCase()));
    let h = '';
    if (!list.length) h = '<div class="empty"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/></svg><br>' + t('noData') + '<br>' + t('tapNew') + '</div>';
    list.slice(0, limit).forEach(set => {
      const mix = mixById.get(set.mix_id);
      const sp = bySet.get(set.id) || [];
      const ev = evalSet(sp, mix);
      const badge = statusBadge(ev);
      h += '<div class="list-item tap" data-set="' + set.id + '"><div class="li-main"><div class="li-title">' + bdiAr(set.label) + ' ' + badge + '</div>'
        + '<div class="li-sub">' + bdiLtr(set.date) + ' · ' + bdiAr(mix ? mix.name : '-') + ' · ' + bdiAr(set.project || '') + ' · ' + ev.tested + '/' + ev.total + '</div></div><span>›</span></div>';
    });
    if (list.length > limit) h += '<button class="btn sec block" id="stMore">' + t('showMore') + ' (' + (list.length - limit) + ')</button>';
    $('#stList').innerHTML = h;
    $$('#stList .list-item').forEach(el => el.onclick = () => go('setDetail', el.dataset.set));
    const mb = $('#stMore'); if (mb) mb.onclick = () => { limit += 60; draw(q); };
  };
  draw('');
  let qt = 0; $('#stQ').oninput = e => { clearTimeout(qt); const v = e.target.value; qt = setTimeout(() => { limit = 60; draw(v); }, 150); };
}

function setForm(existing) {
  dbAll('mixes').then(mixes => {
    const e = existing || {};
    const opts = '<option value="">-</option>' + mixes.map(m => '<option value="' + m.id + '"' + (e.mix_id === m.id ? ' selected' : '') + '>' + esc(m.name) + '</option>').join('');
    const box = openModal('<h3>' + (existing ? t('edit') : t('newSet')) + '</h3>'
      + '<label>' + t('label') + ' <span class="req">*</span></label><input id="sfLabel" value="' + esc(e.label || '') + '" placeholder="P1-S1">'
      + '<div class="grid2"><div><label>' + t('date') + ' <span class="req">*</span></label><input id="sfDate" type="date" value="' + esc(e.date || todayStr()) + '"></div>'
      + '<div><label>' + t('count') + '</label><input id="sfCount" type="text" inputmode="numeric" value="' + esc(e.cast_count || 6) + '"' + (existing ? ' disabled' : '') + '></div></div>'
      + '<label>' + t('mix') + '</label><select id="sfMix">' + opts + '</select>'
      + '<label>' + t('project') + '</label><input id="sfProj" value="' + esc(e.project || '') + '">'
      + '<label>' + t('notes') + '</label><input id="sfNotes" value="' + esc(e.notes || '') + '">'
      + '<div class="row-actions"><button class="btn" id="sfSave">' + t('save') + '</button><button class="btn sec" id="sfCancel">' + t('cancel') + '</button></div>');
    $('#sfCancel', box).onclick = closeModal;
    $('#sfSave', box).onclick = async () => {
      const label = $('#sfLabel', box).value.trim(), date = $('#sfDate', box).value;
      if (!label || !date) { toast(t('fillRequired')); return; }
      if (existing) {
        Object.assign(existing, { label, date, mix_id: $('#sfMix', box).value || null, project: $('#sfProj', box).value.trim(), notes: $('#sfNotes', box).value.trim(), updated_at: nowIso() });
        await dbPut('sets', existing);
      } else {
        const cr = parseNumStrict($('#sfCount', box).value);
        if (!cr.ok && !cr.empty) { toast(t('badNumber')); return; }
        await createSet({ label, date, mix_id: $('#sfMix', box).value || null, project: $('#sfProj', box).value.trim(), notes: $('#sfNotes', box).value.trim(), cast_count: cr.ok ? Math.max(1, Math.round(cr.value)) : 6 });
      }
      closeModal(); toast(t('saved')); render();
    };
  });
}

// ---------- set detail ----------
async function renderSetDetail(main, setId) {
  const { set, mix, specs } = await setWithDetails(setId);
  if (!set) { go('sets'); return; }
  const ev = evalSet(specs, mix), g = gradeMpa(mix);
  const diags = diagnose(specs, mix);
  const badge = statusBadge(ev);
  let html = '<div class="row-actions noprint" style="margin:0 0 12px"><button class="btn sec small" id="sdBack">‹ ' + t('back') + '</button>'
    + '<button class="btn sec small" id="sdEdit">' + t('edit') + '</button><button class="btn danger small" id="sdDel">' + t('del') + '</button></div>';
  html += '<div class="card"><h2>' + bdiAr(set.label) + ' ' + badge + '</h2><div class="note" style="margin-bottom:6px">' + verifNote() + '</div><div class="note" style="margin-bottom:6px">' + t('evalPrelim') + '</div><div class="note">'
    + bdiLtr(set.date) + ' · ' + bdiAr(mix ? mix.name : '-') + (g ? ' (' + fmtStrength(g) + ' ' + strengthUnitLabel() + ')' : '')
    + (set.project ? ' · ' + bdiAr(set.project) : '') + (set.notes ? '<br>' + bdiAr(set.notes) : '') + '</div></div>';
  html += '<div class="card"><h3>' + t('enterResults') + ' <span class="badge mut">' + ev.tested + '/' + ev.total + '</span></h3><div class="tbl"><table><thead><tr>'
    + '<th>' + t('label') + '</th><th class="n">' + t('load') + ' (' + loadUnitLabel() + ')</th><th class="n">' + t('strength') + ' (' + strengthUnitLabel() + ')</th></tr></thead><tbody>';
  const rawSpecs = specs.filter(sp => sp.load_raw != null && sp.load_kn == null);
  specs.forEach(sp => {
    const code = specCode(set, sp);
    const isRaw = sp.load_raw != null && sp.load_kn == null;
    const loadDisp = sp.load_kn != null ? fmtNum(knToLoad(sp.load_kn), 2) : (isRaw ? sp.load_raw : '');
    html += '<tr><td>' + bdiLtr(code) + '</td>'
      + '<td class="n"><input type="text" inputmode="decimal" data-spec="' + sp.id + '" value="' + esc(loadDisp) + '" placeholder="-" style="width:96px;text-align:center"></td>'
      + '<td class="n">' + (isRaw ? '<span class="badge mut" title="' + t('storedRaw') + '">؟</span>' : '<bdi dir="ltr">' + fmtStrength(sp.strength_mpa) + '</bdi>') + '</td></tr>';
  });
  html += '</tbody></table></div><div class="msg info noprint">' + t('area') + ': 150×150 = 22500 mm² · ' + t('load') + ': ' + loadUnitLabel() + '</div>';
  if (!unitsReady()) html += '<div class="msg warn">' + t('unitsNotSetMsg') + '</div>';
  else if (rawSpecs.length) html += '<div class="msg warn">' + t('storedRaw') + ' (' + rawSpecs.length + ') · <button class="btn sec small" id="sdApplyRaw">' + t('applyRawBtn') + ' (' + loadUnitLabel() + ') </button></div>';
  html += '</div>';
  const groups = groupByAge(specs);
  html += '<div class="card"><h3>' + t('evalTitle') + ' <span class="badge ' + (S.verification === 'verified' ? 'ok' : 'warn') + '">' + verifLabel() + '</span></h3>';
  Object.keys(groups).forEach(age => {
    const vals = groupStrengths(groups[age]);
    if (!vals.length) return;
    html += '<div class="note">' + bdiLtr(age + 'd') + ': ' + t('avg28').split(' ')[0] + ' <bdi dir="ltr">' + fmtStrength(avg(vals)) + ' ' + strengthUnitLabel() + '</bdi> (' + vals.length + ')</div>';
  });
  html += limitsLine(ev);
  if (!ev.findings.length && ev.tested) html += '<div class="msg ok">✓</div>';
  summarizeFindings(ev.findings).forEach(line => { html += '<div class="msg warn">' + esc(line) + '</div>'; });
  html += '<div class="msg ' + (S.verification === 'verified' ? 'ok' : 'warn') + '">' + verifNote() + '</div></div>';
  html += '<div class="card"><h3>' + t('diagnosis') + '</h3>';
  if (!diags.length) html += '<div class="note">' + t('diagNone') + '</div>';
  else html += '<ul class="diag">' + diags.map(d => '<li>' + t(d) + '</li>').join('') + '</ul>';
  html += '</div>';
  html += '<div class="row-actions noprint"><button class="btn" id="sdReport">' + t('report') + '</button></div>';
  main.innerHTML = html;
  $('#sdBack').onclick = () => go('sets');
  $('#sdEdit').onclick = () => setForm(set);
  $('#sdDel').onclick = async () => { if (await confirmDlg(t('confirmDelete'))) { await deleteSetDeep(set.id); toast(t('deleted')); go('sets'); } };
  $('#sdReport').onclick = () => reportView(set, mix, specs, ev, diags);
  $$('input[data-spec]', main).forEach(inp => {
    inp.onchange = async () => {
      const sp = specs.find(x => x.id === inp.dataset.spec);
      if (!unitsReady()) {
        // units gate: store exactly as typed, never convert or calculate until the user sets units
        const v = inp.value.trim();
        sp.load_raw = v || null; sp.load_kn = null; sp.strength_mpa = null; sp.updated_at = nowIso();
        await dbPut('specimens', sp);
        toast(t('unitsNotSet')); renderSetDetail(main, setId); return;
      }
      const r = parseNumStrict(inp.value);
      if (r.empty) { sp.load_kn = null; sp.strength_mpa = null; sp.load_raw = null; }
      else if (!r.ok || r.value <= 0) { toast(t('badNumber')); inp.value = sp.load_kn != null ? fmtNum(knToLoad(sp.load_kn), 2) : (sp.load_raw || ''); return; }
      else { sp.load_kn = loadToKn(r.value); sp.strength_mpa = sp.load_kn * 1000 / (sp.area_mm2 || 22500); sp.load_raw = null; }
      sp.updated_at = nowIso();
      await dbPut('specimens', sp);
      renderSetDetail(main, setId);
    };
  });
  const applyRaw = $('#sdApplyRaw', main);
  if (applyRaw) applyRaw.onclick = async () => {
    let converted = 0, kept = 0;
    for (const sp of specs.filter(x => x.load_raw != null && x.load_kn == null)) {
      const r = parseNumStrict(sp.load_raw);
      if (r.ok && r.value > 0) { sp.load_kn = loadToKn(r.value); sp.strength_mpa = sp.load_kn * 1000 / (sp.area_mm2 || 22500); sp.load_raw = null; converted++; }
      else kept++;
      sp.updated_at = nowIso();
      await dbPut('specimens', sp);
    }
    toast(t('saved') + ' (' + converted + ')' + (kept ? ' · ' + t('badNumber') + ' (' + kept + ')' : ''));
    renderSetDetail(main, setId);
  };
}

// ---------- report ----------
async function reportView(set, mix, specs, ev, diags) {
  const g = gradeMpa(mix);
  const groups = groupByAge(specs);
  let rows = '';
  specs.forEach(sp => {
    rows += '<tr><td>' + esc(specCode(set, sp)) + '</td><td class="n">' + bdiLtr(sp.age_days + '') + '</td>'
      + '<td class="n" data-rl="kn">' + (sp.load_kn != null ? bdiLtr(fmtNum(sp.load_kn, 1)) : (sp.load_raw != null ? esc(sp.load_raw) + ' ؟' : '-')) + '</td>'
      + '<td class="n">' + (sp.strength_mpa != null ? bdiLtr(fmtNum(sp.strength_mpa, 2)) : '-') + '</td>'
      + '<td class="n" data-rl="kgcm2">' + (sp.strength_mpa != null ? bdiLtr(fmtNum(sp.strength_mpa * KGCM2_PER_MPA, 0)) : '-') + '</td></tr>';
  });
  let avgs = '';
  Object.keys(groups).forEach(age => {
    const vals = groupStrengths(groups[age]);
    if (vals.length) avgs += '<tr><td class="n">' + bdiLtr(age + '') + '</td><td class="n">' + bdiLtr(fmtNum(avg(vals), 2)) + '</td><td class="n">' + bdiLtr(fmtNum(avg(vals) * KGCM2_PER_MPA, 0)) + '</td></tr>';
  });
  const evalTxt = (ev.status === 'fail' ? t('failP') + (ev.findings.length ? ': ' : '') : ev.status === 'insufficient' ? t('insufficient') + (ev.findings.length ? ': ' : '') : '')
    + (ev.findings.length ? summarizeFindings(ev.findings).join(' · ') : (ev.tested ? (ev.limits && !ev.limits.userSet ? t('passDefault') : t('passP')) + ' (' + verifLabel() + ')' : t('pending')));
  const diagTxt = diags.length ? diags.map(d => t(d)).join(' · ') : t('diagNone');
  const box = openModal(
    '<div class="report-doc"><div class="rep-head">' + (S.logo ? '<img class="rep-logo" src="' + S.logo + '" alt="">' : '') + '<div class="rep-title">' + esc(S.brandTitle) + '</div>'
    + '<div class="rep-meta">' + t('report') + ' - ' + esc(set.label) + '</div></div>'
    + '<div class="tbl"><table><tbody>'
    + '<tr><th>' + t('date') + '</th><td>' + esc(set.date) + '</td><th>' + t('mix') + '</th><td>' + esc(mix ? mix.name : '-') + '</td></tr>'
    + '<tr><th data-rl="project">' + t('project') + '</th><td data-rl="project">' + esc(set.project || '-') + '</td><th>' + t('target') + '</th><td>' + (g ? bdiLtr(fmtNum(g, 1) + ' MPa / ' + fmtNum(g * KGCM2_PER_MPA, 0) + ' kg/cm²') : '-') + '</td></tr>'
    + (mix ? '<tr data-rl="mix"><th>' + t('cement') + '</th><td>' + esc(mix.cement_kg || '-') + '</td><th>w/c</th><td>' + esc(mix.wc || '-') + '</td></tr>' : '')
    + (mix && (mix.gravel1_kg != null || mix.gravel2_kg != null) ? '<tr data-rl="mix"><th>' + t('gravel1') + '</th><td>' + esc(mix.gravel1_kg ?? '-') + '</td><th>' + t('gravel2') + '</th><td>' + esc(mix.gravel2_kg ?? '-') + '</td></tr>' : (mix && mix.gravel_kg != null ? '<tr data-rl="mix"><th>' + t('gravel') + '</th><td>' + esc(mix.gravel_kg) + '</td><th></th><td></td></tr>' : ''))
    + '</tbody></table></div>'
    + '<div class="tbl"><table><thead><tr><th>' + t('label') + '</th><th class="n">' + t('age') + '</th><th class="n" data-rl="kn">kN</th><th class="n">MPa</th><th class="n" data-rl="kgcm2">kg/cm²</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    + '<div data-rl="avgs"><h3>' + t('avg28').split(' ')[0] + '</h3><div class="tbl"><table><thead><tr><th class="n">' + t('age') + '</th><th class="n">MPa</th><th class="n" data-rl="kgcm2">kg/cm²</th></tr></thead><tbody>' + avgs + '</tbody></table></div></div>'
    + '<div data-rl="eval"><h3>' + t('evalTitle') + '</h3>' + limitsLine(ev) + '<div class="msg warn">' + esc(evalTxt) + '</div><div class="msg ' + (S.verification === 'verified' ? 'ok' : 'warn') + '">' + verifNote() + '</div>'
    + '</div><div data-rl="diag"><h3>' + t('diagnosis') + '</h3><p>' + esc(diagTxt) + '</p></div>'
    + '<div class="rep-sig" data-rl="sig"><div>QC<br><br>________</div><div>Lab<br><br>________</div><div>PM<br><br>________</div></div></div>'
    + '<div class="noprint rl-tog" style="margin-top:12px"><div class="note">' + t('repToggles') + '</div>' + ['project', 'mix', 'kn', 'kgcm2', 'avgs', 'eval', 'diag', 'sig'].map(k => '<label class="rl-opt"><input type="checkbox" data-rlk="' + k + '"' + ((S.repHide || {})[k] ? '' : ' checked') + '>' + t('rt_' + k) + '</label>').join('') + '</div><div class="row-actions noprint" style="margin-top:14px"><button class="btn" id="rpPrint">' + t('print') + '</button><button class="btn sec" id="rpShare">' + t('share') + '</button><button class="btn sec" id="rpClose">' + t('close') + '</button></div>');
  const applyRl = () => { const h = S.repHide || {}; $$('[data-rl]', box).forEach(el => { el.style.display = h[el.dataset.rl] ? 'none' : ''; }); };
  $$('[data-rlk]', box).forEach(cb => cb.onchange = () => { S.repHide = Object.assign({}, S.repHide, { [cb.dataset.rlk]: !cb.checked }); saveSettings(); applyRl(); });
  applyRl();
  $('#rpClose', box).onclick = closeModal;
  $('#rpPrint', box).onclick = () => window.print();
  const summary = S.brandTitle + ' - ' + set.label + ' (' + set.date + ')\n' + (mix ? mix.name + ' ' : '') + evalTxt;
  $('#rpShare', box).onclick = async () => {
    if (navigator.share) { try { await navigator.share({ title: set.label, text: summary }); } catch (e) {} }
    else { try { await navigator.clipboard.writeText(summary); toast(t('copied')); } catch (e) { toast(t('shareNo')); } }
  };
}

// ---------- mixes ----------
async function renderMixes(main) {
  const [mixes, specs, sets] = await Promise.all([dbAll('mixes'), dbAll('specimens'), dbAll('sets')]);
  mixes.sort((a, b) => a.name.localeCompare(b.name));
  let html = '<div class="row-actions" style="margin:0 0 12px"><button class="btn" id="mxNew">' + t('newMix') + '</button></div>';
  if (!mixes.length) html += '<div class="empty"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/></svg><br>' + t('noData') + '<br>' + t('tapNew') + '</div>';
  mixes.forEach(m => {
    const g = gradeMpa(m);
    const setIds = sets.filter(s => s.mix_id === m.id).map(s => s.id);
    const v28 = specs.filter(sp => setIds.includes(sp.set_id) && sp.age_days === 28 && sp.strength_mpa != null).map(sp => sp.strength_mpa);
    html += '<div class="list-item"><div class="li-main"><div class="li-title">' + bdiAr(m.name) + (g ? ' <span class="badge info">' + bdiLtr(fmtNum(g, 1)) + ' MPa</span>' : '') + '</div>'
      + '<div class="li-sub">w/c ' + esc(m.wc || '-') + ' · ' + esc(m.cement_kg || '-') + ' kg'
      + (m.gravel1_kg != null || m.gravel2_kg != null ? ' · سن1 ' + esc(m.gravel1_kg ?? 0) + ' + سن2 ' + esc(m.gravel2_kg ?? 0) : '')
      + (v28.length ? ' · 28d ' + bdiLtr(fmtStrength(avg(v28)) + ' ' + strengthUnitLabel()) + ' (' + v28.length + ')' : '') + '</div>'
      + '<div class="row-actions"><button class="btn sec small" data-edit="' + m.id + '">' + t('edit') + '</button><button class="btn danger small" data-del="' + m.id + '">' + t('del') + '</button></div></div></div>';
  });
  main.innerHTML = html;
  $('#mxNew').onclick = () => mixForm();
  $$('[data-edit]', main).forEach(b => b.onclick = () => mixForm(mixes.find(m => m.id === b.dataset.edit)));
  $$('[data-del]', main).forEach(b => b.onclick = async () => {
    if (await confirmDlg(t('confirmDelete'))) { await dbDel('mixes', b.dataset.del); toast(t('deleted')); render(); }
  });
}
function mixForm(existing) {
  const e = existing || {};
  const box = openModal('<h3>' + (existing ? t('edit') : t('newMix')) + '</h3>'
    + '<label>' + t('mix') + ' <span class="req">*</span></label><input id="mfName" value="' + esc(e.name || '') + '" placeholder="C35-A">'
    + '<div class="grid2"><div><label>' + t('target') + ' (MPa) <span class="req">*</span></label><input id="mfGrade" type="text" inputmode="decimal" value="' + esc(e.grade || '') + '"></div>'
    + '<div><label>w/c</label><input id="mfWc" type="text" inputmode="decimal" value="' + esc(e.wc || '') + '"></div></div>'
    + '<div class="grid2"><div><label>' + t('cement') + '</label><input id="mfCem" type="text" inputmode="decimal" value="' + esc(e.cement_kg || '') + '"></div>'
    + '<div><label>' + t('water') + '</label><input id="mfWat" type="text" inputmode="decimal" value="' + esc(e.water_l || '') + '"></div></div>'
    + '<div class="grid2"><div><label>' + t('sand') + '</label><input id="mfSand" type="text" inputmode="decimal" value="' + esc(e.sand_kg || '') + '"></div>'
    + '<div><label>' + t('gravel1') + '</label><input id="mfGravel1" type="text" inputmode="decimal" value="' + esc(e.gravel1_kg != null ? e.gravel1_kg : (e.gravel_kg || '')) + '"></div></div>'
    + '<div class="grid2"><div><label>' + t('gravel2') + '</label><input id="mfGravel2" type="text" inputmode="decimal" value="' + esc(e.gravel2_kg || '') + '"></div><div></div></div>'
    + '<label>' + t('admix') + '</label><input id="mfAdmix" type="text" inputmode="decimal" value="' + esc(e.admixture_ml || '') + '">'
    + '<label>' + t('notes') + '</label><input id="mfNotes" value="' + esc(e.notes || '') + '">'
    + '<div class="row-actions"><button class="btn" id="mfSave">' + t('save') + '</button><button class="btn sec" id="mfCancel">' + t('cancel') + '</button></div>');
  $('#mfCancel', box).onclick = closeModal;
  $('#mfSave', box).onclick = async () => {
    const name = $('#mfName', box).value.trim(), gradeR = parseNumStrict($('#mfGrade', box).value);
    if (!name || !gradeR.ok) { toast(t('fillRequired')); return; }
    const rec = existing || { id: uid(), created_at: nowIso() };
    const vals = { wc: parseNumStrict($('#mfWc', box).value), cement_kg: parseNumStrict($('#mfCem', box).value), water_l: parseNumStrict($('#mfWat', box).value), sand_kg: parseNumStrict($('#mfSand', box).value), admixture_ml: parseNumStrict($('#mfAdmix', box).value), gravel1_kg: parseNumStrict($('#mfGravel1', box).value), gravel2_kg: parseNumStrict($('#mfGravel2', box).value) };
    if (Object.keys(vals).some(k => !vals[k].ok && !vals[k].empty)) { toast(t('badNumber')); return; }
    Object.keys(vals).forEach(k => { rec[k] = vals[k].ok ? vals[k].value : null; });
    Object.assign(rec, { name, grade: gradeR.value, notes: $('#mfNotes', box).value.trim(), updated_at: nowIso() });
    rec.gravel_kg = (rec.gravel1_kg || 0) + (rec.gravel2_kg || 0) || null; // legacy total, kept for older versions
    await dbPut('mixes', rec); closeModal(); toast(t('saved')); render();
  };
}

// ---------- calculator ----------
async function renderCalc(main) {
  const mixes = await dbAll('mixes');
  mixes.sort((a, b) => a.name.localeCompare(b.name));
  const opts = '<option value="">-</option>' + mixes.map(m => '<option value="' + m.id + '">' + esc(m.name) + '</option>').join('');
  main.innerHTML = '<div class="card"><h2>' + t('calc') + '</h2>'
    + (!unitsReady() ? '<div class="msg warn">' + t('unitsNotSetMsg') + '</div>' : '')
    + '<label>' + t('mix') + ' <span class="req">*</span></label><select id="clMix">' + opts + '</select>'
    + '<div class="grid2"><div><label>' + t('batchVol') + ' <span class="req">*</span></label><input id="clVol" type="text" inputmode="decimal" placeholder="12"></div>'
    + '<div><label>' + t('mixerCap') + '</label><input id="clCap" type="text" inputmode="decimal" value="' + esc(S.mixerM3 || '') + '"></div></div>'
    + '<div id="clOut"></div></div>'
    + '<div class="card"><h2>' + t('moistTitle') + '</h2><div class="msg info">' + t('moistNote') + '</div>'
    + '<div class="grid2"><div><label>' + t('moistSand') + '</label><input id="moS" type="text" inputmode="decimal" placeholder="4"></div>'
    + '<div><label>' + t('absSand') + '</label><input id="moAS" type="text" inputmode="decimal" placeholder="1"></div></div>'
    + '<div class="grid2"><div><label>' + t('moistG1') + '</label><input id="moG1" type="text" inputmode="decimal" placeholder="1"></div>'
    + '<div><label>' + t('absG1') + '</label><input id="moAG1" type="text" inputmode="decimal" placeholder="1"></div></div>'
    + '<div class="grid2"><div><label>' + t('moistG2') + '</label><input id="moG2" type="text" inputmode="decimal" placeholder="1"></div>'
    + '<div><label>' + t('absG2') + '</label><input id="moAG2" type="text" inputmode="decimal" placeholder="1"></div></div>'
    + '<div id="moOut"></div></div>'
    + '<div class="card"><h2>' + t('wsTitle') + '</h2><div class="msg info">' + t('wsNote') + '</div>'
    + '<div class="grid2"><div><label>' + t('wsDesign') + ' <span class="req">*</span></label><input id="wsD" type="text" inputmode="decimal" placeholder="180"></div>'
    + '<div><label>' + t('wsExt') + '</label><input id="wsE" type="text" inputmode="decimal" placeholder="0"></div></div>'
    + '<div id="wsOut"></div></div>'
    + '<div class="card"><h2>' + t('sieveTitle') + '</h2><div class="msg info">' + t('sieveNote') + '</div>'
    + '<div class="grid2"><div><label>' + t('dryMass') + ' <span class="req">*</span></label><input id="svDry" type="text" inputmode="decimal" placeholder="500"></div>'
    + '<div><label>' + t('balanceLimit') + '</label><input id="svLim" type="text" inputmode="decimal" value="' + esc(S.sieveBalanceLimit != null ? S.sieveBalanceLimit : '') + '"></div></div>'
    + '<div class="grid2">' + SIEVE_SIZES.map((sz, i) => '<div><label>' + bdiLtr(sz + ' mm') + '</label><input data-sieve="' + sz + '" type="text" inputmode="decimal" placeholder="0"></div>' + (i % 2 ? '' : '')).join('') + '</div>'
    + '<div class="grid2"><div><label>' + t('panLbl') + '</label><input id="svPan" type="text" inputmode="decimal" placeholder="0"></div><div></div></div>'
    + '<div id="svOut"></div></div>'
    + '<div class="card"><h2>' + t('convTitle') + '</h2>'
    + '<label>' + t('convKind') + '</label><select id="cvKind">'
    + ['strength', 'length', 'mass', 'volume', 'temp'].map(k2 => '<option value="' + k2 + '">' + t('kind' + k2[0].toUpperCase() + k2.slice(1)) + '</option>').join('') + '</select>'
    + '<div class="grid2"><div><label>' + t('convFrom') + '</label><select id="cvFrom"></select></div>'
    + '<div><label>' + t('convTo') + '</label><select id="cvTo"></select></div></div>'
    + '<label>' + t('convValue') + '</label><input id="cvVal" type="text" inputmode="decimal" placeholder="1">'
    + '<div id="cvOut"></div></div>'
    + '<div class="card"><h2>' + t('c88Title') + '</h2><div class="msg info">' + t('c88Note') + '</div>'
    + '<label>' + t('c88Fcu') + '</label><input id="c8F" type="text" inputmode="decimal" placeholder="30">'
    + '<label>' + t('c88Cubes') + '</label><input id="c8C" type="text" inputmode="decimal" placeholder="31 33 29"><div id="c8COut"></div>'
    + '<label>' + t('c88Batches') + '</label><input id="c8B" type="text" inputmode="decimal" placeholder="32 31 33 30"><div id="c8BOut"></div>'
    + '<h3>' + t('c88Samp') + '</h3><div class="note">' + t('c88SampNote') + '</div>'
    + '<label>' + t('batchVol') + '</label><input id="c8V" type="text" inputmode="decimal" placeholder="120"><div id="c8VOut"></div></div>';
  const out = () => {
    const m = mixes.find(x => x.id === $('#clMix').value), vr = parseNumStrict($('#clVol').value), vol = vr.ok ? vr.value : NaN;
    const cr = parseNumStrict($('#clCap').value);
    if (cr.ok && cr.value > 0 && cr.value !== S.mixerM3) { S.mixerM3 = cr.value; saveSettings(); }
    moistOut();
    if (!m || !isFinite(vol) || vol <= 0) { $('#clOut').innerHTML = ''; return; }
    const bt = calcBatch(m, vol, S.m3PerSet, S.cubesPerSet, cr.ok ? cr.value : null);
    let h = '<h3>' + t('materials') + ' · ' + bdiLtr(fmtNum(vol, 2)) + ' m³</h3><div class="tbl"><table><tbody>';
    bt.rows.forEach(r => { h += '<tr><th>' + t(r[0]) + '</th><td class="n">' + (r[1] != null ? bdiLtr(fmtNum(r[1] * vol, 0) + ' ' + r[2]) : '-') + '</td></tr>'; });
    h += '</tbody></table></div>'
      + '<div class="kpis" style="margin-top:10px">' + kpi(bt.setsN, t('neededSets')) + kpi(S.clauseRef ? (samplingPlan(vol) || { cubes: bt.cubesN }).cubes : bt.cubesN, t('neededCubes')) + (bt.batches != null ? kpi(bt.batches, t('batches')) : kpi(bdiLtr(S.m3PerSet + ' m³'), t('all'))) + '</div>';
    if (bt.batchRows) {
      h += '<h3>' + t('perBatch') + ' · ' + bdiLtr(fmtNum(bt.cap, 2)) + ' m³</h3><div class="tbl"><table><tbody>';
      bt.batchRows.forEach(r => { h += '<tr><th>' + t(r[0]) + '</th><td class="n">' + (r[1] != null ? bdiLtr(fmtNum(r[1], 1) + ' ' + r[2]) : '-') + '</td></tr>'; });
      h += '</tbody></table></div>';
    }
    h += '<div class="msg warn">' + t('ecpNote') + '</div>';
    $('#clOut').innerHTML = h;
  };
  let aggFree = null; // net free water on the aggregate, L/m3 (positive = surplus), shared with the water balance card
  const moistOut = () => {
    const m = mixes.find(x => x.id === $('#clMix').value), vr = parseNumStrict($('#clVol').value), vol = (vr.ok && vr.value > 0) ? vr.value : null;
    const g = id => { const r = parseNumStrict($(id).value); return r.ok ? r.value : null; };
    aggFree = null;
    if (!m) { $('#moOut').innerHTML = ''; wsOut(); return; }
    const mc = moistureCorrection(m, { sand: g('#moS'), gravel1: g('#moG1'), gravel2: g('#moG2'), absSand: g('#moAS'), absGravel1: g('#moAG1'), absGravel2: g('#moAG2') });
    let mh = '';
    if (mc.missing.length) mh += '<div class="msg warn">' + t('moistNeedAbs') + mc.missing.map(k => esc(t(k).replace(/\s*\(.+\)/, ''))).join('، ') + '</div>';
    if (mc.parts.length) {
      aggFree = mc.totalCut;
      mh += '<div class="tbl"><table><thead><tr><th></th><th class="n">' + t('all') + ' / m³</th><th class="n">' + t('corrected') + ' / m³</th>' + (vol ? '<th class="n">' + t('corrected') + ' · ' + bdiLtr(fmtNum(vol, 2)) + ' m³</th>' : '') + '</tr></thead><tbody>';
      mc.parts.forEach(p => { mh += '<tr><th>' + t(p.key) + '<br><small>' + bdiLtr(fmtNum(p.moist, 1) + ' - ' + fmtNum(p.abs, 1) + ' = ' + fmtNum(p.free, 1) + '%') + '</small></th><td class="n">' + bdiLtr(fmtNum(p.base, 0)) + '</td><td class="n">' + bdiLtr(fmtNum(p.corrected, 0)) + '</td>' + (vol ? '<td class="n"><b>' + bdiLtr(fmtNum(p.corrected * vol, 0)) + '</b></td>' : '') + '</tr>'; });
      if (mc.water) mh += '<tr><th>' + t('water') + '</th><td class="n">' + bdiLtr(fmtNum(mc.water.base, 0)) + '</td><td class="n">' + bdiLtr(fmtNum(mc.water.corrected, 0)) + '</td>' + (vol ? '<td class="n"><b>' + bdiLtr(fmtNum(mc.water.corrected * vol, 0)) + '</b></td>' : '') + '</tr>';
      mh += '</tbody></table></div><div class="kpis" style="margin-top:10px">' + kpi(bdiLtr((mc.totalCut > 0 ? '+' : '') + fmtNum(mc.totalCut, 1)), t('moistFree')) + '</div><div class="note">' + t('moistFreeNote') + '</div>';
    }
    $('#moOut').innerHTML = mh;
    wsOut();
  };
  $('#clMix').onchange = out; $('#clVol').oninput = out; $('#clCap').oninput = out;
  ['moS', 'moG1', 'moG2', 'moAS', 'moAG1', 'moAG2'].forEach(id => { $('#' + id).oninput = moistOut; });
  const sieveOut = () => {
    const dr = parseNumStrict($('#svDry').value), lr = parseNumStrict($('#svLim').value);
    if (lr.ok && lr.value > 0) { S.sieveBalanceLimit = lr.value; saveSettings(); }
    else if (lr.empty && S.sieveBalanceLimit != null) { S.sieveBalanceLimit = null; saveSettings(); }
    const retained = {};
    let any = false;
    $$('input[data-sieve]').forEach(inp => {
      const r = parseNumStrict(inp.value);
      if (r.ok) { retained[inp.dataset.sieve] = r.value; if (r.value > 0) any = true; }
    });
    const pr = parseNumStrict($('#svPan').value);
    const pan = pr.ok ? pr.value : null;
    if (pan > 0) any = true;
    if (!dr.ok || dr.value <= 0 || !any) { $('#svOut').innerHTML = ''; return; }
    const res = sieveAnalysis(dr.value, retained, pan, lr.ok ? lr.value : null);
    let h = '<div class="tbl"><table><thead><tr><th>' + t('sieveMm') + '</th><th class="n">' + t('retained') + '</th><th class="n">' + t('pctRetained') + '</th><th class="n">' + t('cumRetained') + '</th></tr></thead><tbody>';
    res.rows.forEach(r => { h += '<tr><td>' + bdiLtr(r.sieve) + '</td><td class="n">' + bdiLtr(fmtNum(r.mass, 1)) + '</td><td class="n">' + bdiLtr(fmtNum(r.pct, 1)) + '</td><td class="n">' + bdiLtr(fmtNum(r.cumPct, 1)) + '</td></tr>'; });
    h += '<tr><td>' + t('panLbl') + '</td><td class="n">' + bdiLtr(fmtNum(res.pan, 1)) + '</td><td class="n">' + bdiLtr(fmtNum(res.pan / dr.value * 100, 1)) + '</td><td class="n">-</td></tr>';
    h += '</tbody></table></div>'
      + '<div class="kpis" style="margin-top:10px">' + kpi(bdiLtr(fmtNum(res.fm, 2)), t('fmLbl')) + kpi(bdiLtr(fmtNum(res.balance, 1) + '%'), t('balanceLbl')) + kpi(bdiLtr(fmtNum(res.balanceDiff, 1) + '%'), t('balanceDiffLbl')) + '</div>';
    if (res.balanceState === 'review') h += '<div class="msg warn">' + t('limitMissing') + '</div>';
    else if (res.balanceState === 'within') h += '<div class="msg ok">' + t('withinBal') + ' (' + bdiLtr(fmtNum(res.balanceDiff, 1) + '% ≤ ' + fmtNum(res.limit, 1) + '%') + ')</div>';
    else h += '<div class="msg warn">' + t('overBal') + ' (' + bdiLtr(fmtNum(res.balanceDiff, 1) + '% > ' + fmtNum(res.limit, 1) + '%') + ')</div>';
    $('#svOut').innerHTML = h;
  };
  $('#svDry').oninput = sieveOut; $('#svLim').oninput = sieveOut; $('#svPan').oninput = sieveOut;
  $$('input[data-sieve]').forEach(inp => { inp.oninput = sieveOut; });
  function wsOut() {
    const d = parseNumStrict($('#wsD').value), e = parseNumStrict($('#wsE').value);
    if (!d.ok || d.value <= 0) { $('#wsOut').innerHTML = ''; return; }
    const ws = waterSplit(d.value, aggFree, e.ok ? e.value : null);
    const sgn = v => (v > 0 ? '+' : '') + fmtNum(v, 1);
    $('#wsOut').innerHTML = '<div class="tbl"><table><tbody>'
      + '<tr><th>' + t('wsDesign') + '</th><td class="n">' + bdiLtr(fmtNum(ws.design, 1)) + '</td></tr>'
      + '<tr><th>' + t('wsAggAdj') + '</th><td class="n">' + bdiLtr(sgn(ws.aggAdjust)) + '</td></tr>'
      + '<tr><th>' + t('wsExt') + '</th><td class="n">' + bdiLtr(fmtNum(ws.added, 1)) + '</td></tr>'
      + '</tbody></table></div>'
      + '<div class="kpis" style="margin-top:10px">' + kpi(bdiLtr(fmtNum(ws.mixer, 1)), t('wsMixer')) + kpi(bdiLtr(fmtNum(ws.total, 1)), t('wsTotal')) + '</div>'
      + (aggFree == null ? '<div class="msg info">' + t('wsNoAgg') + '</div>' : '')
      + (ws.mixerNegative ? '<div class="msg warn">' + t('wsNeg') + '</div>' : '');
  }
  $('#wsD').oninput = wsOut; $('#wsE').oninput = wsOut;
  const cvFill = () => {
    const keys = Object.keys(UNITS[$('#cvKind').value]);
    const opts2 = keys.map(u => '<option value="' + u + '">' + bdiLtr(UNIT_LABELS[u]) + '</option>').join('');
    $('#cvFrom').innerHTML = opts2; $('#cvTo').innerHTML = opts2;
    $('#cvTo').selectedIndex = Math.min(1, keys.length - 1);
  };
  const cvOut = () => {
    const vr = parseNumStrict($('#cvVal').value);
    const r = vr.ok ? convertUnit($('#cvKind').value, $('#cvFrom').value, $('#cvTo').value, vr.value) : null;
    if (r == null) { $('#cvOut').innerHTML = ''; return; }
    $('#cvOut').innerHTML = '<div class="kpis" style="margin-top:10px">' + kpi(bdiLtr(fmtNum(r, Math.abs(r) < 10 ? 3 : 2) + ' ' + UNIT_LABELS[$('#cvTo').value]), t('convResult')) + '</div>';
  };
  const c88Out = () => {
    const f = parseNumStrict($('#c8F').value), fcu = f.ok ? f.value : NaN;
    const cl = parseList($('#c8C').value);
    let h = '';
    if (!cl.empty && !cl.bad) {
      const ca = cubeAverage(cl.vals, 20);
      if (!ca.ok) h = '<div class="msg warn">' + t('c88Need3') + '</div>';
      else h = '<div class="kpis" style="margin-top:10px">' + kpi(bdiLtr(fmtNum(ca.average, 1)), t('c88Avg')) + kpi(ca.dropped.length ? bdiLtr(ca.dropped.join(', ')) : '-', t('c88Dropped')) + '</div>';
    } else if (cl.bad) h = '<div class="msg warn">' + t('badNumber') + '</div>';
    $('#c8COut').innerHTML = h;
    const bl = parseList($('#c8B').value);
    const ck = (bl.empty || bl.bad) ? null : clause88Check(bl.vals, fcu, 5);
    let bh = bl.bad ? '<div class="msg warn">' + t('badNumber') + '</div>' : '';
    if (ck) {
      bh += '<div class="kpis" style="margin-top:10px">' + kpi(ck.belowFcu + '/' + ck.n, t('c88BelowFcu')) + kpi(bdiLtr(fmtNum(ck.failShare, 1) + '%'), t('c88Share')) + kpi(bdiLtr(fmtNum(ck.runAvg, 1)), t('c88Run')) + '</div>'
        + '<div class="msg ' + (ck.shareOk ? 'ok' : 'warn') + '">' + t(ck.shareOk ? 'c88ShareOk' : 'c88ShareBad') + '</div>'
        + '<div class="msg ' + (ck.floorOk ? 'ok' : 'warn') + '">' + t(ck.floorOk ? 'c88FloorOk' : 'c88FloorBad') + (ck.floorOk ? '' : ' (' + ck.belowFloor + ')') + '</div>'
        + '<div class="msg ' + (ck.runOk ? 'ok' : 'warn') + '">' + t(ck.runOk ? 'c88RunOk' : 'c88RunBad') + '</div>'
        + '<div class="note">' + esc(verifNote()) + '</div>';
    }
    $('#c8BOut').innerHTML = bh;
    const vr = parseNumStrict($('#c8V').value), sp = vr.ok ? samplingPlan(vr.value) : null;
    $('#c8VOut').innerHTML = sp ? '<div class="kpis" style="margin-top:10px">' + kpi(sp.cubes, t('c88SampOut')) + kpi(sp.d7, t('c88D7')) + kpi(sp.d28, t('c88D28')) + '</div>' : '';
  };
  ['c8F', 'c8C', 'c8B', 'c8V'].forEach(id => { $('#' + id).oninput = c88Out; });
  cvFill();
  $('#cvKind').onchange = () => { cvFill(); cvOut(); };
  $('#cvFrom').onchange = cvOut; $('#cvTo').onchange = cvOut; $('#cvVal').oninput = cvOut;
}

// ---------- more: KPIs, settings, sync ----------
async function renderMore(main) {
  const [k, ncrs, eq, sets, recvs, pours] = await Promise.all([computeKpis(), dbAll('ncrs'), dbAll('equipment'), dbAll('sets'), dbAll('receiving'), dbAll('pours')]);
  let html = '<div class="card"><button class="btn block" id="moTools">' + t('tools') + '</button></div><div class="card"><h2>' + t('kpis') + '</h2><div class="kpis">'
    + kpi(fmtNum(k.totalSets, 0), t('totalSets')) + kpi(k.tested + '/' + k.totalSpecs, t('tested'))
    + kpi(k.passRate != null ? k.passRate + '%' : '-', t('passRate')) + '</div>'
    + '<h3>' + t('chartAvg') + '</h3><canvas class="chart" id="kpiChart" width="600" height="220"></canvas></div>';
  html += '<div class="card"><h2>' + t('sync') + '</h2><div class="note">' + t('importQ') + '</div>'
    + '<div class="row-actions"><button class="btn" id="syExport">' + t('export') + '</button><button class="btn sec" id="syImportBtn">' + t('import') + '</button><button class="btn sec" id="syExcel">' + t('excelExport') + '</button></div>'
    + '<input type="file" id="syFile" accept=".json,application/json" style="display:none"></div>';
  const cnt = {}; for (const n of ALL_TABLES) cnt[n] = (await dbAll(n)).length;
  const cntTxt = ALL_TABLES.map(n => n + ' ' + cnt[n]).join(' · ');
  const lastBk = S.lastBackupAt ? new Date(S.lastBackupAt).toISOString().slice(0, 10) : t('bkNever');
  html += '<div class="card"><h2>' + t('bkTitle') + '</h2><div class="note">' + t('bkNote') + '</div>'
    + '<div class="note"><b>' + t('bkCounts') + ':</b> ' + bdiLtr(cntTxt) + '<br>' + t('bkCountsNote') + '</div>'
    + '<div class="note">' + t('bkLast') + ': ' + bdiLtr(lastBk) + '</div>'
    + '<div class="row-actions"><button class="btn" id="bkExport">' + t('bkExport') + '</button><button class="btn sec" id="bkRestoreBtn">' + t('bkRestore') + '</button></div>'
    + '<input type="file" id="bkFile" accept=".json,application/json" style="display:none">'
    + '<label class="note" style="display:block;margin-top:10px">' + t('bkEvery') + '</label><input type="number" id="bkDays" min="0" max="365" inputmode="numeric" value="' + (Number(S.backupDays) || 0) + '"></div>';
  html += '<div class="card"><h2>' + t('ntTitle') + '</h2><div class="note">' + t('ntNote') + '</div>'
    + (S.notifOn ? '<div class="note"><b>' + t('ntOn') + '</b></div>' : '')
    + '<div class="row-actions"><button class="btn ' + (S.notifOn ? 'sec' : '') + '" id="ntBtn">' + (S.notifOn ? t('ntDisable') : t('ntEnable')) + '</button></div></div>';
  // NCR / CAPA log (phone-local)
  html += '<div class="card"><h2>' + t('ncrTitle') + '</h2><div class="note">' + t('ncrNote') + '</div>';
  if (!ncrs.length) html += '<div class="empty">' + t('ncrNone') + '</div>';
  ncrs.sort((a, b) => (b.date + (b.created_at || '')).localeCompare(a.date + (a.created_at || ''))).forEach(n => {
    const linked = n.set_id ? sets.find(s => s.id === n.set_id) : null;
    html += '<div class="list-item"><div class="li-main"><div class="li-title">' + bdiAr(n.code) + ' <span class="badge ' + (n.status === 'closed' ? 'ok' : (n.severity === 'major' ? 'bad' : 'warn')) + '">' + t(n.status === 'closed' ? 'ncrClosed' : 'ncrOpen') + '</span>'
      + ' <span class="badge mut">' + t(n.severity === 'major' ? 'sevMajor' : 'sevMinor') + '</span></div>'
      + '<div class="li-sub">' + bdiLtr(n.date) + (linked ? ' · ' + bdiAr(linked.label) : '') + (n.description ? '<br>' + bdiAr(n.description) : '') + '</div></div>'
      + '<div class="row-actions">' + (n.status !== 'closed' ? '<button class="btn sec small" data-ncr-close="' + n.id + '">' + t('ncrClosed') + '</button>' : '') + '<button class="btn danger small" data-ncr-del="' + n.id + '">' + t('del') + '</button></div></div>';
  });
  html += '<button class="btn" id="ncrAdd">' + t('ncrNew') + '</button></div>';
  // equipment calibration reminders (phone-local, optional)
  html += '<div class="card"><h2>' + t('calibTitle') + '</h2>';
  eq.forEach(e => {
    const ci = calibInfo(e);
    const b = ci.state === 'over' ? '<span class="badge bad">' + t('calibOver') + '</span>' : ci.state === 'soon' ? '<span class="badge warn">' + t('calibSoon') + '</span>' : '<span class="badge ok">' + t('calibOk') + '</span>';
    html += '<div class="list-item"><div class="li-main"><div class="li-title">' + bdiAr(e.name) + ' ' + b + '</div>'
      + '<div class="li-sub">' + t('calibLast') + ' ' + bdiLtr(e.last_cal || '-') + ' · ' + t('calibNext') + ' ' + bdiLtr(ci.next || '-') + '</div></div>'
      + '<div class="row-actions"><button class="btn sec small" data-cal-edit="' + e.id + '">' + t('edit') + '</button><button class="btn danger small" data-cal-del="' + e.id + '">' + t('del') + '</button></div></div>';
  });
  html += '<button class="btn" id="calAdd">' + t('calibNew') + '</button></div>';
  // material receiving log (phone-local)
  html += '<div class="card"><h2>' + t('recvTitle') + '</h2>';
  if (!recvs.length) html += '<div class="empty">' + t('recvNone') + '</div>';
  recvs.sort((a, b) => (b.date + (b.created_at || '')).localeCompare(a.date + (a.created_at || ''))).forEach(r => {
    const b = r.status === 'approved' ? '<span class="badge ok">' + t('stApproved') + '</span>' : r.status === 'rejected' ? '<span class="badge bad">' + t('stRejected') + '</span>' : '<span class="badge warn">' + t('stReview') + '</span>';
    html += '<div class="list-item"><div class="li-main"><div class="li-title">' + bdiAr(r.material) + ' ' + b + '</div>'
      + '<div class="li-sub">' + bdiLtr(r.date) + ' · ' + bdiAr(r.supplier || '-') + (r.source ? ' · ' + bdiAr(r.source) : '') + (r.lot ? ' · ' + bdiLtr(r.lot) : '') + (r.notes ? '<br>' + bdiAr(r.notes) : '') + '</div></div>'
      + '<div class="row-actions">' + (r.status === 'review' ? '<button class="btn sec small" data-recv-approve="' + r.id + '">' + t('approve') + '</button><button class="btn danger small" data-recv-reject="' + r.id + '">' + t('reject') + '</button>' : '') + '<button class="btn danger small" data-recv-del="' + r.id + '">' + t('del') + '</button></div></div>';
  });
  html += '<button class="btn" id="recvAdd">' + t('recvNew') + '</button></div>';
  // pour / batch sheets (phone-local)
  html += '<div class="card"><h2>' + t('pourTitle') + '</h2><div class="note">' + t('pourNote') + '</div>';
  if (!pours.length) html += '<div class="empty">' + t('pourNone') + '</div>';
  pours.sort((a, b) => (b.date + (b.created_at || '')).localeCompare(a.date + (a.created_at || ''))).forEach(p => {
    html += '<div class="list-item"><div class="li-main"><div class="li-title">' + bdiLtr(p.pour_no) + ' <span class="badge mut">' + bdiAr(p.mix_name || '-') + '</span></div>'
      + '<div class="li-sub">' + bdiLtr(p.date) + ' · ' + bdiLtr(fmtNum(p.vol, 2)) + ' m³' + (p.company ? ' · ' + bdiAr(p.company) : '') + (p.site ? ' · ' + bdiAr(p.site) : '') + '</div></div>'
      + '<div class="row-actions"><button class="btn sec small" data-pour-view="' + p.id + '">' + t('pourView') + '</button><button class="btn danger small" data-pour-del="' + p.id + '">' + t('del') + '</button></div></div>';
  });
  html += '<button class="btn" id="pourAdd">' + t('pourNew') + '</button></div>';
  html += '<div class="card"><h2>' + t('settings') + '</h2>'
    + '<label>' + t('language') + '</label><select id="stLang"><option value="ar"' + (S.lang === 'ar' ? ' selected' : '') + '>العربية</option><option value="en"' + (S.lang === 'en' ? ' selected' : '') + '>English</option></select>'
    + '<label>' + t('theme') + '</label><select id="stTheme"><option value="auto"' + (S.theme === 'auto' ? ' selected' : '') + '>' + t('auto') + '</option><option value="light"' + (S.theme === 'light' ? ' selected' : '') + '>' + t('light') + '</option><option value="dark"' + (S.theme === 'dark' ? ' selected' : '') + '>' + t('dark') + '</option></select>'
    + '<label>' + t('verifLabel') + '</label><div class="row-actions"><span class="badge ' + (S.verification === 'verified' ? 'ok' : 'warn') + '" style="align-self:center">' + verifLabel() + '</span>'
    + '<button class="btn sec small" id="stVerifBtn">' + (S.verification === 'verified' ? t('unverifyBtn') : t('verifyBtn') + '…') + '</button></div>'
    + (S.verification === 'verified' && S.verificationAt ? '<div class="note">' + esc(verifNote()) + '</div>' : '')
    + '<label>' + t('units') + '</label><div class="grid2"><select id="stSU"><option value="kgcm2"' + (S.strengthUnit === 'kgcm2' ? ' selected' : '') + '>' + t('kgcm2') + '</option><option value="mpa"' + (S.strengthUnit === 'mpa' ? ' selected' : '') + '>' + t('mpa') + '</option></select>'
    + '<select id="stLU"><option value="ton"' + (S.loadUnit === 'ton' ? ' selected' : '') + '>' + t('ton') + '</option><option value="kn"' + (S.loadUnit === 'kn' ? ' selected' : '') + '>' + t('kn') + '</option></select></div>'
    + '<h3>' + t('brand') + '</h3><div class="grid2"><div><label>' + t('brand') + '</label><input id="stBrand" value="' + esc(S.brandTitle) + '"></div>'
    + '<div><label>' + t('brandSubT') + '</label><input id="stBrandSub" value="' + esc(S.brandSub) + '"></div></div>'
    + '<label>' + t('accentT') + '</label><input id="stAccent" type="color" value="' + esc(S.accent) + '" style="padding:4px;height:52px">'
    + '<h3>' + t('logoTitle') + '</h3><div class="msg info">' + t('logoNote') + '</div>'
    + (S.logo ? '<div style="text-align:center;background:#fff;border-radius:12px;padding:10px;margin-bottom:8px"><img src="' + S.logo + '" style="max-height:72px;max-width:100%"></div>' : '')
    + '<div class="row-actions"><button class="btn sec small" id="logoBtn">' + t('logoUpload') + '</button>'
    + (S.logo ? '<button class="btn danger small" id="logoClear">' + t('logoClear') + '</button>' : '')
    + '<input type="file" id="logoFile" accept="image/png,image/jpeg" style="display:none"></div>'
    + '<h3>' + t('ecpTitle') + ' <span class="badge warn">' + t('unverified') + '</span></h3><div class="msg warn">' + t('ecpNote') + '</div>'
    + '<div class="row-actions"><button class="btn sec small" id="c88Btn">' + t('c88Apply') + '</button></div>'
    + (S.clauseRef ? '<div class="note">' + t('c88Ref') + ': ' + bdiLtr(S.clauseRef) + '</div>' : '')
    + '<div class="grid2"><div><label>' + t('ecSingle') + '</label><input id="ecS" type="text" inputmode="decimal" value="' + S.ecp.singleTestMinRatio + '"></div>'
    + '<div><label>' + t('ecCount') + '</label><input id="ecC" type="text" inputmode="numeric" value="' + S.ecp.movingAvgCount + '"></div>'
    + '<div><label>' + t('ecAvg') + '</label><input id="ecM" type="text" inputmode="decimal" value="' + S.ecp.movingAvgMinRatio + '"></div>'
    + '<div><label>' + t('ecOut') + '</label><input id="ecO" type="text" inputmode="decimal" value="' + S.ecp.outlierRatio + '"></div>'
    + '<div><label>' + t('ecMin') + '</label><input id="ecN" type="text" inputmode="numeric" value="' + S.ecp.minSpecimens + '"></div>'
    + '<div><label>m3 / set</label><input id="ecM3" type="text" inputmode="numeric" value="' + S.m3PerSet + '"></div></div>'
    + '<div class="row-actions"><button class="btn" id="stSave">' + t('save') + '</button></div>'
    + '<div class="note" style="margin-top:12px">' + t('aboutVer') + '</div></div>';
  main.innerHTML = html;
  drawKpiChart($('#kpiChart'), k.perMix);
  $('#syExport').onclick = syncExport;
  $('#syImportBtn').onclick = () => $('#syFile').click();
  $('#syFile').onchange = e => { if (e.target.files[0]) syncImport(e.target.files[0]); e.target.value = ''; };
  $('#syExcel').onclick = excelExport;
  $('#moTools').onclick = () => go('tools');
  $('#bkExport').onclick = fullBackupExport;
  $('#bkRestoreBtn').onclick = () => $('#bkFile').click();
  $('#bkFile').onchange = e => { if (e.target.files[0]) syncImport(e.target.files[0]); e.target.value = ''; };
  $('#bkDays').onchange = e => { const n = Math.max(0, Math.min(365, parseInt(e.target.value, 10) || 0)); S.backupDays = n; saveSettings(); };
  $('#ntBtn').onclick = toggleNotifications;
  $('#ncrAdd').onclick = () => ncrForm(null, sets, ncrs.length);
  $$('[data-ncr-close]', main).forEach(b => b.onclick = async () => {
    if (await confirmDlg(t('ncrCloseQ'))) { const n = ncrs.find(x => x.id === b.dataset.ncrClose); n.status = 'closed'; n.closed_at = nowIso(); n.updated_at = nowIso(); await dbPut('ncrs', n); toast(t('saved')); render(); }
  });
  $$('[data-ncr-del]', main).forEach(b => b.onclick = async () => {
    if (await confirmDlg(t('confirmDelete'))) { await dbDel('ncrs', b.dataset.ncrDel); toast(t('deleted')); render(); }
  });
  $('#calAdd').onclick = () => calibForm(null);
  $$('[data-cal-edit]', main).forEach(b => b.onclick = () => calibForm(eq.find(x => x.id === b.dataset.calEdit)));
  $$('[data-cal-del]', main).forEach(b => b.onclick = async () => {
    if (await confirmDlg(t('confirmDelete'))) { await dbDel('equipment', b.dataset.calDel); toast(t('deleted')); render(); }
  });
  $('#recvAdd').onclick = () => recvForm(null);
  $('#pourAdd').onclick = () => pourForm(null, pours);
  $$('[data-pour-view]', main).forEach(b => b.onclick = () => pourView(pours.find(x => x.id === b.dataset.pourView)));
  $$('[data-pour-del]', main).forEach(b => b.onclick = async () => {
    if (await confirmDlg(t('confirmDelete'))) { await dbDel('pours', b.dataset.pourDel); toast(t('deleted')); render(); }
  });
  $$('[data-recv-approve]', main).forEach(b => b.onclick = async () => { const r = recvs.find(x => x.id === b.dataset.recvApprove); r.status = 'approved'; r.updated_at = nowIso(); await dbPut('receiving', r); toast(t('saved')); render(); });
  $$('[data-recv-reject]', main).forEach(b => b.onclick = async () => { const r = recvs.find(x => x.id === b.dataset.recvReject); r.status = 'rejected'; r.updated_at = nowIso(); await dbPut('receiving', r); toast(t('saved')); render(); });
  $$('[data-recv-del]', main).forEach(b => b.onclick = async () => {
    if (await confirmDlg(t('confirmDelete'))) { await dbDel('receiving', b.dataset.recvDel); toast(t('deleted')); render(); }
  });
  $('#logoBtn').onclick = () => $('#logoFile').click();
  $('#logoFile').onchange = e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      const MAXH = 240, sc = Math.min(1, MAXH / img.height);
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      S.logo = cv.toDataURL('image/png');
      saveSettings(); toast(t('logoSaved')); render();
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => { toast(t('logoBad')); URL.revokeObjectURL(img.src); };
    img.src = URL.createObjectURL(f);
  };
  const lc = $('#logoClear'); if (lc) lc.onclick = () => { delete S.logo; saveSettings(); render(); };
  $('#stVerifBtn').onclick = () => {
    if (S.verification === 'verified') { confirmDlg(t('unverifyQ')).then(ok => { if (ok) { S.verification = 'unverified'; delete S.verificationAt; delete S.verificationNote; saveSettings(); render(); } }); return; }
    const vb = openModal('<h3>' + t('verifyBtn') + '</h3><div class="msg warn">' + t('verifyGateMsg') + '</div>'
      + '<label>' + t('notes') + '</label><input id="vgNote" placeholder="' + t('verifyNotePh') + '">'
      + '<div class="note">' + t('date') + ': ' + bdiLtr(todayStr()) + '</div>'
      + '<div class="row-actions"><button class="btn" id="vgOk">' + t('verifyBtn') + '</button><button class="btn sec" id="vgNo">' + t('cancel') + '</button></div>');
    $('#vgNo', vb).onclick = closeModal;
    $('#vgOk', vb).onclick = () => { S.verification = 'verified'; S.verificationAt = nowIso(); S.verificationNote = $('#vgNote', vb).value.trim(); saveSettings(); closeModal(); toast(t('saved')); render(); };
  };
  $('#c88Btn').onclick = () => {
    S.ecp = { singleTestMinRatio: 0.90, movingAvgCount: 3, movingAvgMinRatio: 1.0, outlierRatio: S.ecp.outlierRatio, minSpecimens: 3 };
    S.ecpUserSet = true; S.clauseRef = CLAUSE_REF; saveSettings(); toast(t('c88Applied')); render();
  };
  $('#stSave').onclick = () => {
    S.lang = $('#stLang').value; S.theme = $('#stTheme').value;
    S.strengthUnit = $('#stSU').value; S.loadUnit = $('#stLU').value;
    S.brandTitle = $('#stBrand').value.trim() || 'MixOra Go'; S.brandSub = $('#stBrandSub').value.trim();
    S.accent = $('#stAccent').value || '#4f46e5';
    const ecpIn = { singleTestMinRatio: parseNumStrict($('#ecS').value), movingAvgCount: parseNumStrict($('#ecC').value), movingAvgMinRatio: parseNumStrict($('#ecM').value), outlierRatio: parseNumStrict($('#ecO').value), minSpecimens: parseNumStrict($('#ecN').value) };
    const m3r = parseNumStrict($('#ecM3').value);
    if (Object.keys(ecpIn).some(k => !ecpIn[k].ok && !ecpIn[k].empty) || (!m3r.ok && !m3r.empty)) { toast(t('badNumber')); return; }
    S.ecp = {
      singleTestMinRatio: ecpIn.singleTestMinRatio.ok ? ecpIn.singleTestMinRatio.value : ECP_DEFAULTS.singleTestMinRatio,
      movingAvgCount: ecpIn.movingAvgCount.ok ? Math.round(ecpIn.movingAvgCount.value) : ECP_DEFAULTS.movingAvgCount,
      movingAvgMinRatio: ecpIn.movingAvgMinRatio.ok ? ecpIn.movingAvgMinRatio.value : ECP_DEFAULTS.movingAvgMinRatio,
      outlierRatio: ecpIn.outlierRatio.ok ? ecpIn.outlierRatio.value : ECP_DEFAULTS.outlierRatio,
      minSpecimens: ecpIn.minSpecimens.ok ? Math.round(ecpIn.minSpecimens.value) : ECP_DEFAULTS.minSpecimens
    };
    // limits count as user-entered only once they differ from the shipped defaults
    if (JSON.stringify(S.ecp) !== JSON.stringify(ECP_DEFAULTS)) S.ecpUserSet = true;
    S.unitsSet = true; // saving settings confirms the chosen units
    S.m3PerSet = m3r.ok ? Math.round(m3r.value) : SET_DEFAULTS.m3PerSet;
    saveSettings(); applyShell(); toast(t('saved')); render();
  };
}
function drawKpiChart(cv, perMix) {
  if (!cv) return;
  const keys = Object.keys(perMix).filter(k => perMix[k].avg != null);
  const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
  if (!keys.length) return;
  const max = Math.max.apply(null, keys.map(k => perMix[k].avg)) * 1.15 || 1;
  const bw = Math.min(80, (cv.width - 40) / keys.length - 16);
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#4f46e5';
  const ink = getComputedStyle(document.documentElement).getPropertyValue('--mut').trim() || '#888';
  keys.forEach((k, i) => {
    const p = perMix[k], h = (p.avg / max) * (cv.height - 50);
    const x = 24 + i * (bw + 18), y = cv.height - 28 - h;
    ctx.fillStyle = accent; ctx.beginPath();
    const r = Math.min(8, bw / 2);
    ctx.moveTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.arcTo(x + bw, y, x + bw, y + r, r);
    ctx.lineTo(x + bw, cv.height - 28); ctx.lineTo(x, cv.height - 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = ink; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(fmtNum(p.avg, 1), x + bw / 2, y - 6);
    ctx.fillText(p.name.slice(0, 10), x + bw / 2, cv.height - 10);
  });
}

// ---------- NCR / CAPA + calibration + excel ----------
function calibInfo(e) {
  const months = parseInt(e.interval_months);
  const next = (e.last_cal && isFinite(months) && months > 0) ? addMonths(e.last_cal, months) : null;
  const today = todayStr();
  const state = !next ? 'ok' : next < today ? 'over' : (addDays(today, 14) >= next ? 'soon' : 'ok');
  return { next, state };
}
function ncrForm(existing, sets, count) {
  const e = existing || {};
  const code = e.code || ('NCR-' + todayStr().replace(/-/g, '').slice(2) + '-' + String((count || 0) + 1).padStart(2, '0'));
  const opts = '<option value="">-</option>' + (sets || []).map(s => '<option value="' + s.id + '"' + (e.set_id === s.id ? ' selected' : '') + '>' + esc(s.label) + '</option>').join('');
  const box = openModal('<h3>' + t('ncrTitle') + '</h3>'
    + '<div class="note">' + bdiLtr(code) + '</div>'
    + '<label>' + t('date') + ' <span class="req">*</span></label><input id="ncDate" type="date" value="' + esc(e.date || todayStr()) + '">'
    + '<label>' + t('ncrLink') + '</label><select id="ncSet">' + opts + '</select>'
    + '<label>' + t('ncrDesc') + ' <span class="req">*</span></label><input id="ncDesc" value="' + esc(e.description || '') + '">'
    + '<label>' + t('ncrSev') + '</label><select id="ncSev"><option value="minor"' + (e.severity !== 'major' ? ' selected' : '') + '>' + t('sevMinor') + '</option><option value="major"' + (e.severity === 'major' ? ' selected' : '') + '>' + t('sevMajor') + '</option></select>'
    + '<label>' + t('ncrRoot') + '</label><input id="ncRoot" value="' + esc(e.root_cause || '') + '">'
    + '<label>' + t('ncrCorr') + '</label><input id="ncCorr" value="' + esc(e.corrective || '') + '">'
    + '<label>' + t('ncrPrev') + '</label><input id="ncPrev" value="' + esc(e.preventive || '') + '">'
    + '<div class="row-actions"><button class="btn" id="ncSave">' + t('save') + '</button><button class="btn sec" id="ncCancel">' + t('cancel') + '</button></div>');
  $('#ncCancel', box).onclick = closeModal;
  $('#ncSave', box).onclick = async () => {
    const date = $('#ncDate', box).value, description = $('#ncDesc', box).value.trim();
    if (!date || !description) { toast(t('fillRequired')); return; }
    const rec = existing || { id: uid(), code, created_at: nowIso(), status: 'open' };
    Object.assign(rec, { date, description, set_id: $('#ncSet', box).value || null, severity: $('#ncSev', box).value, root_cause: $('#ncRoot', box).value.trim(), corrective: $('#ncCorr', box).value.trim(), preventive: $('#ncPrev', box).value.trim(), updated_at: nowIso() });
    await dbPut('ncrs', rec); closeModal(); toast(t('saved')); render();
  };
}
function calibForm(existing) {
  const e = existing || {};
  const box = openModal('<h3>' + t('calibTitle') + '</h3>'
    + '<label>' + t('calibName') + ' <span class="req">*</span></label><input id="ceName" value="' + esc(e.name || '') + '">'
    + '<div class="grid2"><div><label>' + t('calibLast') + ' <span class="req">*</span></label><input id="ceLast" type="date" value="' + esc(e.last_cal || todayStr()) + '"></div>'
    + '<div><label>' + t('calibEvery') + ' <span class="req">*</span></label><input id="ceInt" type="text" inputmode="numeric" value="' + esc(e.interval_months || 12) + '"></div></div>'
    + '<label>' + t('notes') + '</label><input id="ceNotes" value="' + esc(e.notes || '') + '">'
    + '<div class="row-actions"><button class="btn" id="ceSave">' + t('save') + '</button><button class="btn sec" id="ceCancel">' + t('cancel') + '</button></div>');
  $('#ceCancel', box).onclick = closeModal;
  $('#ceSave', box).onclick = async () => {
    const name = $('#ceName', box).value.trim(), last = $('#ceLast', box).value, intr = parseNumStrict($('#ceInt', box).value);
    if (!name || !last) { toast(t('fillRequired')); return; }
    if (!intr.ok || intr.value <= 0) { toast(t('badNumber')); return; }
    const rec = existing || { id: uid(), created_at: nowIso() };
    Object.assign(rec, { name, last_cal: last, interval_months: Math.round(intr.value), notes: $('#ceNotes', box).value.trim(), updated_at: nowIso() });
    await dbPut('equipment', rec); closeModal(); toast(t('saved')); render();
  };
}
function nextPourNo(pours) {
  let mx = 0;
  (pours || []).forEach(p => { const mm = /^P-(\d+)$/.exec(p.pour_no || ''); if (mm) mx = Math.max(mx, parseInt(mm[1], 10)); });
  return 'P-' + String(mx + 1).padStart(3, '0');
}
async function pourForm(existing, pours) {
  const mixes = await dbAll('mixes');
  mixes.sort((a, b) => a.name.localeCompare(b.name));
  const e = existing || {};
  const opts = '<option value="">-</option>' + mixes.map(m => '<option value="' + m.id + '"' + (e.mix_id === m.id ? ' selected' : '') + '>' + esc(m.name) + '</option>').join('');
  const uniq = key => { const s = {}; (pours || []).forEach(p => { if (p[key]) s[p[key]] = 1; }); return Object.keys(s); };
  const dl = (id, vals) => '<datalist id="' + id + '">' + vals.map(v => '<option value="' + esc(v) + '">').join('') + '</datalist>';
  const box = openModal('<h3>' + t('pourNew') + '</h3>'
    + '<label>' + t('mix') + ' <span class="req">*</span></label><select id="pfMix">' + opts + '</select>'
    + '<div class="grid2"><div><label>' + t('batchVol') + ' <span class="req">*</span></label><input id="pfVol" type="text" inputmode="decimal" value="' + esc(e.vol || '') + '" placeholder="12"></div>'
    + '<div><label>' + t('pourWaste') + '</label><input id="pfWaste" type="text" inputmode="decimal" value="' + esc(e.waste_pct != null ? e.waste_pct : '') + '" placeholder="2"></div></div>'
    + '<div class="grid2"><div><label>' + t('pourTruck') + '</label><input id="pfTruck" type="text" inputmode="decimal" value="' + esc(e.truck_m3 || '') + '" placeholder="6"></div>'
    + '<div><label>' + t('pourNo') + '</label><input id="pfNo" value="' + esc(e.pour_no || nextPourNo(pours)) + '"' + (e.pour_no ? '' : ' readonly') + '></div></div>'
    + '<label>' + t('pourCompany') + '</label><input id="pfComp" list="pfDlComp" value="' + esc(e.company || '') + '">' + dl('pfDlComp', uniq('company'))
    + '<label>' + t('pourSite') + '</label><input id="pfSite" list="pfDlSite" value="' + esc(e.site || '') + '">' + dl('pfDlSite', uniq('site'))
    + '<label>' + t('notes') + '</label><input id="pfNotes" value="' + esc(e.notes || '') + '">'
    + '<div class="row-actions"><button class="btn" id="pfSave">' + t('save') + '</button><button class="btn sec" id="pfCancel">' + t('cancel') + '</button></div>');
  $('#pfCancel', box).onclick = closeModal;
  $('#pfSave', box).onclick = async () => {
    const m = mixes.find(x => x.id === $('#pfMix', box).value);
    const vr = parseNumStrict($('#pfVol', box).value);
    if (!m || !vr.ok || vr.value <= 0) { toast(t('fillRequired')); return; }
    const wr = parseNumStrict($('#pfWaste', box).value), tr = parseNumStrict($('#pfTruck', box).value);
    // snapshot the mix quantities so the sheet stays right even if the mix is edited later
    const perM3 = { cement: m.cement_kg, water: m.water_l, sand: m.sand_kg, admix: m.admixture_ml };
    if (m.gravel1_kg != null || m.gravel2_kg != null) { perM3.gravel1 = m.gravel1_kg; perM3.gravel2 = m.gravel2_kg; }
    else perM3.gravel = m.gravel_kg;
    const rec = existing || { id: uid(), created_at: nowIso() };
    Object.assign(rec, {
      pour_no: ($('#pfNo', box).value.trim() || nextPourNo(pours)),
      date: rec.date || todayStr(), mix_id: m.id, mix_name: m.name,
      vol: vr.value, waste_pct: wr.ok ? wr.value : 0, truck_m3: (tr.ok && tr.value > 0) ? tr.value : null,
      company: $('#pfComp', box).value.trim(), site: $('#pfSite', box).value.trim(), notes: $('#pfNotes', box).value.trim(),
      per_m3: perM3, updated_at: nowIso()
    });
    await dbPut('pours', rec); closeModal(); toast(t('saved')); render();
  };
}
function pourView(p) {
  if (!p) return;
  let h = '<h3>' + bdiLtr(p.pour_no) + ' · ' + bdiAr(p.mix_name || '-') + '</h3>'
    + '<div class="note">' + bdiLtr(p.date) + (p.company ? ' · ' + bdiAr(p.company) : '') + (p.site ? ' · ' + bdiAr(p.site) : '') + (p.notes ? '<br>' + bdiAr(p.notes) : '') + '</div>';
  const ps = pourSheet(p.per_m3 || {}, p.vol, p.waste_pct, p.truck_m3);
  if (ps) {
    h += '<h3>' + t('pourTotal') + ' · ' + bdiLtr(fmtNum(ps.totalVol, 2)) + ' m³</h3><div class="tbl"><table><thead><tr><th></th><th class="n">/ m³</th><th class="n">' + t('pourTotal') + '</th></tr></thead><tbody>';
    ps.parts.forEach(pt => { h += '<tr><th>' + t(pt.key) + '</th><td class="n">' + bdiLtr(fmtNum(pt.perM3, 1)) + '</td><td class="n"><b>' + bdiLtr(fmtNum(pt.total, 0) + ' ' + pt.unit) + '</b></td></tr>'; });
    h += '</tbody></table></div>';
    if (ps.trucks) {
      h += '<h3>' + t('pourTrucks') + ' (' + bdiLtr(fmtNum(ps.truckM3, 1)) + ' m³)</h3><div class="tbl"><table><thead><tr><th>' + t('truckN') + '</th><th class="n">m³</th>'
        + ps.parts.map(pt => '<th class="n">' + esc(t(pt.key).replace(/\s*\(.+\)/, '')) + '</th>').join('') + '</tr></thead><tbody>';
      ps.trucks.forEach(tr2 => {
        h += '<tr><td>' + tr2.n + '</td><td class="n">' + bdiLtr(fmtNum(tr2.vol, 2)) + '</td>'
          + ps.parts.map(pt => '<td class="n">' + bdiLtr(fmtNum(tr2.materials[pt.key], 0)) + '</td>').join('') + '</tr>';
      });
      h += '</tbody></table></div>';
    }
  }
  const box = openModal(h + '<div class="row-actions"><button class="btn sec" id="pvClose">' + t('close') + '</button></div>');
  $('#pvClose', box).onclick = closeModal;
}
function recvForm(existing) {
  const e = existing || {};
  const box = openModal('<h3>' + t('recvTitle') + '</h3>'
    + '<label>' + t('recvMaterial') + ' <span class="req">*</span></label><input id="rcMat" value="' + esc(e.material || '') + '" placeholder="' + t('cement').replace(/\s*\(.+\)/, '') + '">'
    + '<div class="grid2"><div><label>' + t('date') + ' <span class="req">*</span></label><input id="rcDate" type="date" value="' + esc(e.date || todayStr()) + '"></div>'
    + '<div><label>' + t('recvLot') + '</label><input id="rcLot" value="' + esc(e.lot || '') + '"></div></div>'
    + '<label>' + t('recvSupplier') + '</label><input id="rcSup" value="' + esc(e.supplier || '') + '">'
    + '<label>' + t('recvSource') + '</label><input id="rcSrc" value="' + esc(e.source || '') + '">'
    + '<label>' + t('notes') + '</label><input id="rcNotes" value="' + esc(e.notes || '') + '">'
    + '<div class="row-actions"><button class="btn" id="rcSave">' + t('save') + '</button><button class="btn sec" id="rcCancel">' + t('cancel') + '</button></div>');
  $('#rcCancel', box).onclick = closeModal;
  $('#rcSave', box).onclick = async () => {
    const material = $('#rcMat', box).value.trim(), date = $('#rcDate', box).value;
    if (!material || !date) { toast(t('fillRequired')); return; }
    const rec = existing || { id: uid(), created_at: nowIso(), status: 'review' };
    Object.assign(rec, { material, date, lot: $('#rcLot', box).value.trim(), supplier: $('#rcSup', box).value.trim(), source: $('#rcSrc', box).value.trim(), notes: $('#rcNotes', box).value.trim(), updated_at: nowIso() });
    await dbPut('receiving', rec); closeModal(); toast(t('saved')); render();
  };
}
async function excelExport() {
  if (typeof XLSX === 'undefined') { toast(t('excelNo')); return; }
  const [sets, mixes, specs, ncrs, eq] = await Promise.all([dbAll('sets'), dbAll('mixes'), dbAll('specimens'), dbAll('ncrs'), dbAll('equipment')]);
  const wb = XLSX.utils.book_new();
  const setRows = [[t('label'), t('date'), t('project'), t('mix'), t('target') + ' (MPa)', t('count'), t('tested'), t('status')]];
  sets.forEach(set => {
    const mix = mixes.find(m => m.id === set.mix_id);
    const sp = specs.filter(s => s.set_id === set.id);
    const ev = evalSet(sp, mix);
    setRows.push([set.label, set.date, set.project || '', mix ? mix.name : '', gradeMpa(mix) || '', sp.length, ev.tested,
      ev.status === 'pass' ? (ev.limits && !ev.limits.userSet ? t('passDefault') : t('passP')) : ev.status === 'fail' ? t('failP') : t(ev.status)]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(setRows), t('sets'));
  const spRows = [[t('label'), t('date'), t('mix'), t('age'), t('specimenN'), 'kN', t('ton'), 'MPa', t('kgcm2'), t('storedRaw')]];
  sets.forEach(set => {
    const mix = mixes.find(m => m.id === set.mix_id);
    specs.filter(s => s.set_id === set.id).forEach(sp => {
      spRows.push([specCode(set, sp), set.date, mix ? mix.name : '', sp.age_days, sp.n,
        sp.load_kn != null ? Number(fmtNum(sp.load_kn, 2)) : '', sp.load_kn != null ? Number(fmtNum(sp.load_kn / KN_PER_TON, 3)) : '',
        sp.strength_mpa != null ? Number(fmtNum(sp.strength_mpa, 3)) : '', sp.strength_mpa != null ? Number(fmtNum(sp.strength_mpa * KGCM2_PER_MPA, 1)) : '',
        sp.load_raw != null && sp.load_kn == null ? String(sp.load_raw) : '']);
    });
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(spRows), t('enterResults'));
  const mixRows = [[t('mix'), t('target') + ' (MPa)', 'w/c', t('cement'), t('water'), t('sand'), t('gravel1'), t('gravel2'), t('admix'), t('notes')]];
  mixes.forEach(m => mixRows.push([m.name, gradeMpa(m) || '', m.wc || '', m.cement_kg || '', m.water_l || '', m.sand_kg || '', m.gravel1_kg != null ? m.gravel1_kg : (m.gravel_kg || ''), m.gravel2_kg || '', m.admixture_ml || '', m.notes || '']));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(mixRows), t('mixes'));
  if (ncrs.length) {
    const nRows = [[t('label'), t('date'), t('ncrDesc'), t('ncrSev'), t('status'), t('ncrRoot'), t('ncrCorr'), t('ncrPrev')]];
    ncrs.forEach(n => nRows.push([n.code, n.date, n.description || '', t(n.severity === 'major' ? 'sevMajor' : 'sevMinor'), t(n.status === 'closed' ? 'ncrClosed' : 'ncrOpen'), n.root_cause || '', n.corrective || '', n.preventive || '']));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(nRows), 'NCR');
  }
  const recvAll = await dbAll('receiving');
  if (recvAll.length) {
    const rRows = [[t('recvMaterial'), t('date'), t('recvSupplier'), t('recvSource'), t('recvLot'), t('status'), t('notes')]];
    recvAll.forEach(r => rRows.push([r.material, r.date, r.supplier || '', r.source || '', r.lot || '', t(r.status === 'approved' ? 'stApproved' : r.status === 'rejected' ? 'stRejected' : 'stReview'), r.notes || '']));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rRows), t('recvTitle'));
  }
  if (eq.length) {
    const eRows = [[t('calibName'), t('calibLast'), t('calibEvery'), t('calibNext'), t('status'), t('notes')]];
    eq.forEach(e => { const ci = calibInfo(e); eRows.push([e.name, e.last_cal || '', e.interval_months || '', ci.next || '', t(ci.state === 'over' ? 'calibOver' : ci.state === 'soon' ? 'calibSoon' : 'calibOk'), e.notes || '']); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(eRows), t('calibTitle'));
  }
  XLSX.writeFile(wb, 'mixora-' + todayStr() + '.xlsx');
  toast(t('excelOk'));
}


// ---------- full backup / restore + notifications (v0.8) ----------
const ALL_TABLES = TABLES.concat(LOCAL_TABLES);
async function fullBackupPayload(note) {
  const tables = {};
  for (const name of ALL_TABLES) tables[name] = await dbAll(name);
  const p = { app: BACKUP_FILE_APP, version: BACKUP_FILE_VER, exported_at: nowIso(), tables };
  if (note) p.note = note;
  return p;
}
async function fullBackupExport() {
  downloadJson(await fullBackupPayload(), 'mixora-full-backup-' + todayStr() + '.json');
  S.lastBackupAt = Date.now(); saveSettings(); toast(t('saved')); render();
}
function backupDaysSince() { return S.lastBackupAt ? Math.floor((Date.now() - S.lastBackupAt) / 86400000) : null; }
function backupDue() {
  const n = Number(S.backupDays) || 0;
  if (n <= 0) return false;
  const d = backupDaysSince();
  return d == null || d >= n;
}
function dueSummary(due) {
  const r = { d7: 0, d28: 0 };
  due.forEach(x => { if (x.age === 7) r.d7++; else r.d28++; });
  return r;
}
async function notifyIfDue() {
  if (!S.notifOn || !('Notification' in window) || Notification.permission !== 'granted') return;
  if (S.lastNotifDay === todayStr()) return;
  const [sets, specs] = await Promise.all([dbAll('sets'), dbAll('specimens')]);
  const { due } = dueLists(sets, specs);
  const parts = [];
  if (due.length) parts.push(due.length + ' ' + t('ntDueBody'));
  if (backupDue()) parts.push(t('ntBackupBody'));
  if (!parts.length) return;
  S.lastNotifDay = todayStr(); saveSettings();
  const opts = { body: parts.join(' · '), icon: 'icon-192.png', tag: 'mixora-due' };
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg && reg.showNotification) await reg.showNotification('MixOra Go', opts); else new Notification('MixOra Go', opts);
  } catch (e) {}
}
async function toggleNotifications() {
  if (S.notifOn) { S.notifOn = false; saveSettings(); render(); return; }
  if (!('Notification' in window)) { toast(t('ntUnsupported')); return; }
  let perm = Notification.permission;
  if (perm === 'default') perm = await Notification.requestPermission();
  if (perm !== 'granted') { toast(t('ntDenied')); return; }
  S.notifOn = true; S.lastNotifDay = ''; saveSettings(); render(); notifyIfDue();
}

// ---------- sync engine ----------
async function syncExport() {
  const tables = {};
  for (const name of TABLES) tables[name] = await dbAll(name);
  const payload = { app: SYNC_FILE_APP, version: SYNC_FILE_VER, exported_at: nowIso(), tables };
  downloadJson(payload, 'mixora-sync-' + todayStr() + '.json');
  toast(t('saved'));
}
function downloadJson(obj, fname) {
  const blob = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = fname;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function sameContent(a, b) {
  const strip = r => { const c = Object.assign({}, r); delete c.updated_at; return JSON.stringify(Object.keys(c).sort().map(k => [k, c[k]])); };
  return strip(a) === strip(b);
}
async function syncImport(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch (e) { toast(t('fileBad')); return; }
  if (!data || (data.app !== SYNC_FILE_APP && data.app !== BACKUP_FILE_APP) || !data.tables) { toast(t('fileBad')); return; }
  const isFull = data.app === BACKUP_FILE_APP, TBL = isFull ? ALL_TABLES : TABLES;
  // 1) backup first
  const backup = {};
  for (const name of ALL_TABLES) backup[name] = await dbAll(name);
  downloadJson({ app: BACKUP_FILE_APP, version: BACKUP_FILE_VER, exported_at: nowIso(), note: 'auto-backup-before-import', tables: backup }, 'mixora-backup-before-import-' + todayStr() + '.json');
  // 2) merge: newer updated_at wins; both changed since lastSyncAt + different content => conflict
  const conflicts = []; let added = 0, updated = 0, skipped = 0;
  for (const name of TBL) {
    const localRows = await dbAll(name), localMap = {};
    localRows.forEach(r => localMap[r.id] = r);
    for (const inc of (data.tables[name] || [])) {
      if (!inc || !inc.id) continue;
      const loc = localMap[inc.id];
      if (!loc) { await dbPut(name, inc); added++; continue; }
      const lt = Date.parse(loc.updated_at || 0) || 0, it = Date.parse(inc.updated_at || 0) || 0;
      if (sameContent(loc, inc)) { skipped++; continue; }
      if (lt > S.lastSyncAt && it > S.lastSyncAt) { conflicts.push({ table: name, local: loc, incoming: inc }); continue; }
      if (it > lt) { await dbPut(name, inc); updated++; } else skipped++;
    }
  }
  if (conflicts.length) return showConflicts(conflicts, { added, updated, skipped });
  S.lastSyncAt = Date.now(); saveSettings();
  toast(t('importedOk') + ' (+' + added + ' ↑' + updated + ')'); toast(t('backupSaved')); render();
}
function showConflicts(conflicts, stats) {
  let html = '<h3>' + t('conflicts') + ' (' + conflicts.length + ')</h3><div class="note">' + t('importQ') + '</div>';
  conflicts.forEach((c, i) => {
    const lab = c.local.label || c.local.name || c.local.id;
    html += '<div class="conf-row"><div><b>' + bdiAr(lab) + '</b><br><span class="note">' + t('keepPhone') + ' ' + bdiLtr((c.local.updated_at || '').slice(0, 16)) + ' · ' + t('keepFile') + ' ' + bdiLtr((c.incoming.updated_at || '').slice(0, 16)) + '</span></div>'
      + '<div class="row-actions"><button class="btn sec small" data-pick="local" data-i="' + i + '">' + t('keepPhone') + '</button><button class="btn small" data-pick="incoming" data-i="' + i + '">' + t('keepFile') + '</button></div></div>';
  });
  html += '<div class="row-actions"><button class="btn" id="cfApply">' + t('save') + '</button></div>';
  const box = openModal(html);
  conflicts.forEach(c => c.pick = 'local');
  $$('[data-pick]', box).forEach(b => b.onclick = () => {
    const i = +b.dataset.i; conflicts[i].pick = b.dataset.pick;
    $$('[data-i="' + i + '"]', box).forEach(x => x.className = x.dataset.pick === b.dataset.pick ? (x.dataset.pick === 'incoming' ? 'btn small' : 'btn sec small') : 'btn sec small');
    b.className = b.dataset.pick === 'incoming' ? 'btn small' : 'btn small';
    $$('[data-i="' + i + '"]', box).forEach(x => { x.style.outline = x.dataset.pick === conflicts[i].pick ? '2px solid var(--accent)' : 'none'; });
  });
  $('#cfApply', box).onclick = async () => {
    for (const c of conflicts) if (c.pick === 'incoming') await dbPut(c.table, c.incoming);
    S.lastSyncAt = Date.now(); saveSettings();
    closeModal(); toast(t('importedOk') + ' (+' + stats.added + ' ↑' + (stats.updated + conflicts.length) + ')'); render();
  };
}

// ---------- boot ----------
async function boot() {
  await dbOpen();
  applyShell();
  $('#themeBtn').onclick = () => { S.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; saveSettings(); applyShell(); };
  $('#langBtn').onclick = () => { S.lang = S.lang === 'ar' ? 'en' : 'ar'; saveSettings(); applyShell(); render(); };
  if ('serviceWorker' in navigator) { try { await navigator.serviceWorker.register('sw.js'); } catch (e) {} }
  await render();
  notifyIfDue();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') notifyIfDue(); });
}
document.addEventListener('DOMContentLoaded', boot);
