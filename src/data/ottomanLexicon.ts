import type { OttomanDictionaryEntry } from "../types/research";

interface SeedLexiconItem {
  keys: string[];
  ottomanScript: string;
  latinReading: string;
  origin: string;
  root?: string;
  partOfSpeech: string;
  definitions: string[];
  relatedTerms: Array<{ ottoman: string; latin: string; gloss: string }>;
  usageExample?: string;
  historicalNote?: string;
}

const SEED_LEXICON: SeedLexiconItem[] = [
  {
    keys: ["دولت", "devlet", "دولتی", "devleti"],
    ottomanScript: "دولت",
    latinReading: "devlet",
    origin: "Arapça",
    root: "d-v-l (دول)",
    partOfSpeech: "İsim",
    definitions: [
      "Siyasi egemenliğe ve teşkilata sahip büyük ülke ve yönetim düzeni; hükûmet.",
      "Baht, ikbal, talih, mutluluk ve yücelik (klasik metinlerde 'devlet ü ikbal').",
      "Tarihsel kullanımda elden ele dönen nöbet, güç ve saltanat sırası.",
    ],
    relatedTerms: [
      { ottoman: "دولت عليه", latin: "Devlet-i Aliyye", gloss: "Yüce Devlet (Osmanlı Devleti)" },
      { ottoman: "سلطنت", latin: "saltanat", gloss: "Padişahlık, egemenlik" },
      { ottoman: "مملكت", latin: "memleket", gloss: "Ülke, yönetilen topraklar" },
    ],
    usageExample: "Devlet-i Aliyye-i Osmâniyye'nin nizâm-ı kadîmi.",
    historicalNote:
      "Osmanlı resmi belgelerinde devletin resmi adı çoğunlukla 'Devlet-i Aliyye' veya 'Devlet-i Aliyye-i Osmâniyye' biçiminde geçer.",
  },
  {
    keys: ["عليه", "aliyye", "aliye", "عالیه"],
    ottomanScript: "عليه",
    latinReading: "aliyye",
    origin: "Arapça",
    root: "a-l-v (علو)",
    partOfSpeech: "Sıfat (Müennes)",
    definitions: [
      "Yüce, yüksek, ulu, şerefli (Arapça tamlamalarda müennes isimlerin sıfatı olarak kullanılır).",
      "Osmanlı diplomatikasında yüksek devlet makamlarını ve kurumlarını niteleyen resmi sıfat.",
    ],
    relatedTerms: [
      { ottoman: "عالى", latin: "âlî", gloss: "Yüce, yüksek (müzekker şekli)" },
      { ottoman: "باب عالى", latin: "Bâb-ı Âlî", gloss: "Sadrazamlık / hükûmet kapısı" },
    ],
    usageExample: "Devlet-i Aliyye, Mekteb-i Harbiye-i Aliyye.",
    historicalNote:
      "Tamlamada 'devlet' kelimesi Arapça dilbilgisi bakımından müennes sayıldığı için 'âlî' yerine 'aliyye' sıfatıyla eşleşir.",
  },
  {
    keys: ["عثمانيه", "عثمانلى", "عثمانلی", "osmaniye", "osmaniyye", "osmanli", "osmanlı"],
    ottomanScript: "عثمانيه",
    latinReading: "Osmâniyye",
    origin: "Arapça nisbet sıfatı",
    root: "Osmân (عثمان) + -iyye",
    partOfSpeech: "Sıfat",
    definitions: [
      "Osman Gazi'ye ve onun kurduğu hanedana/devlete mensup olan, Osmanlı'ya ait.",
      "Osmanlı Devleti'nin resmi kurum, kanun, sikke ve unvanlarında kullanılan aidiyet sıfatı.",
    ],
    relatedTerms: [
      { ottoman: "آل عثمان", latin: "Âl-i Osmân", gloss: "Osmanlı hanedanı" },
      { ottoman: "عثمانلى", latin: "Osmânlı", gloss: "Osmanlı tebaası ve kültürü" },
    ],
    usageExample: "Memâlik-i Mahrûse-i Osmâniyye.",
  },
  {
    keys: ["عدالت", "adalet", "adâlet"],
    ottomanScript: "عدالت",
    latinReading: "adâlet",
    origin: "Arapça",
    root: "a-d-l (عدل)",
    partOfSpeech: "İsim",
    definitions: [
      "Hak ve hukuka uygunluk, hakkı gözetme, herkese hak ettiğini verme ilkesi.",
      "Zulüm ve haksızlıktan uzak durma; İslam siyaset düşüncesinde devletin temel direği.",
      "Yargı işlerinin yürütülmesi ve kanunların eşit biçimde uygulanması.",
    ],
    relatedTerms: [
      { ottoman: "عدالتنامه", latin: "adâletnâme", gloss: "Haksızlıkları yasaklayan padişah fermanı" },
      { ottoman: "حق", latin: "hak", gloss: "Doğruluk, adalet ve hukuk" },
      { ottoman: "انصاف", latin: "insâf", gloss: "Vicdanlı ve ölçülü davranma" },
    ],
    usageExample: "Adâlet mülkün temelidir (el-adlü esâsü'l-mülk).",
    historicalNote:
      "Klasik İslam-Osmanlı siyasetnamelerinde 'Daire-i Adâlet' kuramının merkez kavramıdır.",
  },
  {
    keys: ["ملك", "ملكڭ", "mülk", "mülkün", "mülk-i"],
    ottomanScript: "ملك",
    latinReading: "mülk",
    origin: "Arapça",
    root: "m-l-k (ملك)",
    partOfSpeech: "İsim",
    definitions: [
      "Devlet, ülke, hükümranlık alanı ve siyasi egemenlik ('Adalet mülkün temelidir' sözündeki anlam).",
      "Bir kimsenin hukuken tam sahipliği altında bulunan taşınmaz mal, arazi veya mülkiyet.",
    ],
    relatedTerms: [
      { ottoman: "ممالك", latin: "memâlik", gloss: "Ülkeler, eyaletler (memleketin çoğulu)" },
      { ottoman: "ملكيت", latin: "mülkiyet", gloss: "Sahiplik hakkı" },
    ],
    usageExample: "Mülk-i İslâm; mülk-i mevrûs (miras kalan mülk).",
  },
  {
    keys: ["علم", "علوم", "ilim", "ilm", "ulum", "ulûm"],
    ottomanScript: "علم",
    latinReading: "ilm (ilim)",
    origin: "Arapça",
    root: "a-l-m (علم)",
    partOfSpeech: "İsim",
    definitions: [
      "Kesin ve düzenli bilgi; bir konuyu hakikatiyle bilme.",
      "Medrese geleneğinde naklî (tefsir, hadis, fıkıh) ve aklî (mantık, heyet, hendese) disiplinlerin bütünü.",
    ],
    relatedTerms: [
      { ottoman: "علما", latin: "ulemâ", gloss: "Âlimler, ilmiye sınıfı" },
      { ottoman: "معرفت", latin: "ma'rifet", gloss: "Derin kavrayış, irfan ve ustalık" },
      { ottoman: "علميه", latin: "ilmiyye", gloss: "Osmanlı eğitim, yargı ve din teşkilatı" },
    ],
    usageExample: "Taleb-i ilm; ulûm-ı akliyye ve nakliyye.",
  },
  {
    keys: ["حكمت", "hikmet"],
    ottomanScript: "حكمت",
    latinReading: "hikmet",
    origin: "Arapça",
    root: "h-k-m (حكم)",
    partOfSpeech: "İsim",
    definitions: [
      "Bilgelik; eşyanın hakikatini ve varoluş sebebini kavrama gücü.",
      "Klasik İslam düşüncesinde felsefe ve tabiî bilimler (hikmet-i tabîiyye, hikmet-i ilâhiyye).",
      "Bir olayın veya hükmün ardındaki gizli sebep ve derin gaye.",
    ],
    relatedTerms: [
      { ottoman: "حكيم", latin: "hakîm", gloss: "Bilge, filozof; hekim" },
      { ottoman: "بيت الحكمه", latin: "Beytü'l-Hikme", gloss: "Bağdat'taki Abbâsî ilim ve tercüme merkezi" },
    ],
  },
  {
    keys: ["كتبخانه", "kütüphane", "kütübhane", "kütübhâne"],
    ottomanScript: "كتبخانه",
    latinReading: "kütübhâne",
    origin: "Arapça–Farsça bileşik",
    root: "kütüb (كتب: kitaplar) + hâne (خانه: ev)",
    partOfSpeech: "İsim",
    definitions: [
      "Kitapların korunduğu, tasnif edildiği ve okuyucuların istifadesine sunulduğu yapı; kütüphane.",
      "Osmanlı vakıf geleneğinde müstakil veya külliye bünyesinde kurulan yazma eser hazinesi.",
    ],
    relatedTerms: [
      { ottoman: "حافظ كتب", latin: "hâfız-ı kütüb", gloss: "Kütüphane müdürü / sorumlusu" },
      { ottoman: "كتاب", latin: "kitâb", gloss: "Yazılı eser, mecmua" },
    ],
    historicalNote:
      "Osmanlıcada 'kütübhâne' sözcüğü Arapça 'kitâb' kelimesinin kırık çoğulu 'kütüb' ile Farsça 'hâne' ekinin birleşiminden oluşur.",
  },
  {
    keys: ["مدرسه", "مدرسهٔ", "مدرسه‌لری", "medrese", "medreseleri"],
    ottomanScript: "مدرسه",
    latinReading: "medrese",
    origin: "Arapça",
    root: "d-r-s (درس)",
    partOfSpeech: "İsim",
    definitions: [
      "Klasik İslam ve Osmanlı dünyasında yükseköğretim kurumu; ders okutulan yer.",
      "Vakıf gelirleriyle desteklenen, müderrislerin nezaretinde ilim tahsil edilen külliye birimi.",
    ],
    relatedTerms: [
      { ottoman: "مدرس", latin: "müderris", gloss: "Medrese hocası, profesör" },
      { ottoman: "طلبه", latin: "talebe", gloss: "Öğrenci, ilim talibi" },
      { ottoman: "اجازتنامه", latin: "icâzetnâme", gloss: "Medrese mezuniyet ve ders verme belgesi" },
    ],
    usageExample: "Sahn-ı Semân Medresesi, Süleymaniye Medreseleri.",
  },
  {
    keys: ["همايون", "همايونده", "hümayun", "hümâyûn"],
    ottomanScript: "همايون",
    latinReading: "hümâyûn",
    origin: "Farsça",
    root: "hümâ (هما)",
    partOfSpeech: "Sıfat",
    definitions: [
      "Padişaha ait, hükümdarla ilgili, saltanat makamına mahsus.",
      "Mübarek, uğurlu, kutlu (mitolojik devlet kuşu 'hümâ'dan türetilmiştir).",
    ],
    relatedTerms: [
      { ottoman: "ديوان همايون", latin: "Dîvân-ı Hümâyûn", gloss: "Osmanlı devletinin en yüksek yönetim kurulu" },
      { ottoman: "خط همايون", latin: "Hatt-ı Hümâyûn", gloss: "Padişahın bizzat kaleme aldığı veya onayladığı emir" },
    ],
    usageExample: "Bâb-ı Hümâyûn, Dîvân-ı Hümâyûn, Medrese-i Hümâyûn.",
  },
  {
    keys: ["باعث", "bais", "bâis"],
    ottomanScript: "باعث",
    latinReading: "bâis",
    origin: "Arapça",
    root: "b-a-s (بعث)",
    partOfSpeech: "İsim / Sıfat",
    definitions: [
      "Sebep, vesile, yol açan, gerektiren.",
      "Osmanlı arşiv belgelerinin giriş formülünde 'yazılmasına sebep olan husus' anlamında kalıp sözcük.",
    ],
    relatedTerms: [
      { ottoman: "تحرير", latin: "tahrîr", gloss: "Yazma, kaleme alma, kayıt" },
      { ottoman: "حروف", latin: "hurûf", gloss: "Harfler, yazılan satırlar" },
    ],
    usageExample: "Bâis-i tahrîr-i hurûf oldur ki... (Bu satırların yazılmasının sebebi şudur ki...)",
    historicalNote:
      "Osmanlı diplomatikasında hüccet, temessük ve senetlerin en yaygın başlangıç kalıplarındandır.",
  },
  {
    keys: ["تحرير", "tahrir", "tahrîr"],
    ottomanScript: "تحرير",
    latinReading: "tahrîr",
    origin: "Arapça",
    root: "h-r-r (حرر)",
    partOfSpeech: "İsim (Mastar)",
    definitions: [
      "Yazma, kaleme alma, metin hâline getirme.",
      "Osmanlı maliye teşkilatında nüfus, arazi ve vergi kaynaklarını deftere geçirme sayımı.",
    ],
    relatedTerms: [
      { ottoman: "تحرير دفترى", latin: "tahrîr defteri", gloss: "Osmanlı arazi ve vergi sayım defteri" },
      { ottoman: "محرر", latin: "muharrir", gloss: "Yazar, katip, tahrir görevlisi" },
    ],
  },
  {
    keys: ["حروف", "huruf", "hurûf"],
    ottomanScript: "حروف",
    latinReading: "hurûf",
    origin: "Arapça",
    root: "h-r-f (حرف)",
    partOfSpeech: "İsim (Çoğul)",
    definitions: [
      "Harfler ('harf' kelimesinin kırık çoğulu).",
      "Resmi belgelerde 'yazı, satırlar, bu belgenin içeriği' anlamında mecazî kullanım.",
    ],
    relatedTerms: [
      { ottoman: "حروفات", latin: "hurûfât", gloss: "Harfler; atama kayıtlarının tutulduğu defter türü" },
      { ottoman: "خط", latin: "hat", gloss: "Yazı, güzel yazı sanatı" },
    ],
  },
  {
    keys: ["معرفت", "marifet", "ma'rifet"],
    ottomanScript: "معرفت",
    latinReading: "ma'rifet",
    origin: "Arapça",
    root: "a-r-f (عرف)",
    partOfSpeech: "İsim",
    definitions: [
      "Bilgi, kültür, ilim ve irfan; derin kavrayış.",
      "Ustalık, hüner, maharet.",
      "Arşiv dilinde 'aracılığıyla, eliyle, nezaretiyle' (ma'rifetiyle).",
    ],
    relatedTerms: [
      { ottoman: "عارف", latin: "ârif", gloss: "İrfan sahibi, derin anlayışlı" },
      { ottoman: "معارف", latin: "maârif", gloss: "Eğitim ve öğretim işleri" },
    ],
  },
  {
    keys: ["طلبه", "طلبهٔ", "talebe"],
    ottomanScript: "طلبه",
    latinReading: "talebe",
    origin: "Arapça",
    root: "t-l-b (طلب)",
    partOfSpeech: "İsim (Çoğul / Tekil)",
    definitions: [
      "İlim isteyenler, öğrenciler ('tâlib' kelimesinin çoğulu olup Türkçede tekil olarak da kullanılır).",
      "Medrese öğrencisi (talebe-i ulûm).",
    ],
    relatedTerms: [
      { ottoman: "طالب", latin: "tâlib", gloss: "İsteyen, öğrenci" },
      { ottoman: "دانشمند", latin: "dânişmend", gloss: "İleri düzey medrese öğrencisi" },
    ],
    usageExample: "Talebe-i ulûm (ilim öğrencileri).",
  },
  {
    keys: ["وظيفه", "وظيفه‌لرى", "vazife", "vazifeleri", "vazîfe"],
    ottomanScript: "وظيفه",
    latinReading: "vazîfe",
    origin: "Arapça",
    root: "v-z-f (وظف)",
    partOfSpeech: "İsim",
    definitions: [
      "Görev, yükümlülük, yapılması gereken iş.",
      "Osmanlı vakıf ve ilmiye kayıtlarında müderris, talebe veya vakıf görevlilerine bağlanan düzenli maaş / yevmiye.",
    ],
    relatedTerms: [
      { ottoman: "مواجب", latin: "mevâcib", gloss: "Üç ayda bir ödenen asker/memur maaşı" },
      { ottoman: "ادا", latin: "edâ", gloss: "Ödeme, yerine getirme" },
    ],
    historicalNote:
      "Vakfiyelerde 'vazifeleri vaktinde edâ oluna' ifadesi, görevlilerin ve öğrencilerin burs/maaşlarının aksatılmadan ödenmesini emreder.",
  },
  {
    keys: ["ادا", "eda", "edâ"],
    ottomanScript: "ادا",
    latinReading: "edâ",
    origin: "Arapça",
    root: "e-d-y (أدي)",
    partOfSpeech: "İsim",
    definitions: [
      "Bir borcu, maaşı veya yükümlülüğü tam olarak ödeme ve yerine getirme.",
      "İbadeti vaktinde kılma/yerine getirme (fıkıh terimi).",
      "Üslup, tavır, ifade tarzı (edebiyat ve musikide).",
    ],
    relatedTerms: [
      { ottoman: "ايفا", latin: "îfâ", gloss: "Yerine getirme, icra etme" },
      { ottoman: "تسليم", latin: "teslîm", gloss: "Verme, devretme" },
    ],
  },
  {
    keys: ["كائن", "kain", "kâin"],
    ottomanScript: "كائن",
    latinReading: "kâin",
    origin: "Arapça",
    root: "k-v-n (كون)",
    partOfSpeech: "Sıfat (İsm-i Fâil)",
    definitions: [
      "Bulunan, yer alan, mevcut olan.",
      "Osmanlı tapu, vakfiye ve fermanlarında bir yapının veya yerin konumunu belirtmek için kullanılır ('İstanbul'da kâin').",
    ],
    relatedTerms: [
      { ottoman: "واقع", latin: "vâki'", gloss: "Olan, bulunan, meydana gelen" },
      { ottoman: "كائنات", latin: "kâinât", gloss: "Varlık âlemi, evren" },
    ],
  },
  {
    keys: ["تاريخ", "tarih", "târîh"],
    ottomanScript: "تاريخ",
    latinReading: "târîh",
    origin: "Arapça",
    root: "e-r-h (أرخ)",
    partOfSpeech: "İsim",
    definitions: [
      "Bir olayın zamanını tayin etme; gün, ay ve yıl kaydı.",
      "Geçmiş olayları sebepleri ve kronolojisiyle inceleyen ilim dalı; vakayinâme.",
      "Divan edebiyatında ebced hesabıyla yıl düşürme sanatı (târîh düşürme).",
    ],
    relatedTerms: [
      { ottoman: "مؤرخ", latin: "müverrih", gloss: "Tarihçi, tarih yazarı" },
      { ottoman: "وقايعنامه", latin: "vekâyi'nâme", gloss: "Yıllık olaylar kroniği" },
    ],
  },
  {
    keys: ["فرمان", "ferman", "fermân"],
    ottomanScript: "فرمان",
    latinReading: "fermân",
    origin: "Farsça",
    root: "fermûden (فرمودن: buyurmak)",
    partOfSpeech: "İsim",
    definitions: [
      "Osmanlı padişahının tuğrasını taşıyan, kesin hüküm niteliğindeki yazılı emir.",
      "Buyruk, emir, hüküm.",
    ],
    relatedTerms: [
      { ottoman: "برات", latin: "berât", gloss: "Görev, imtiyaz veya nişan tevcih belgesi" },
      { ottoman: "طغرا", latin: "tuğrâ", gloss: "Padişahın imza niteliğindeki resmi nişanı" },
    ],
  },
  {
    keys: ["وقفيه", "وقف", "vakfiye", "vakıf", "vakf"],
    ottomanScript: "وقفيه",
    latinReading: "vakfiyye",
    origin: "Arapça",
    root: "v-k-f (وقف)",
    partOfSpeech: "İsim",
    definitions: [
      "Bir vakfın kuruluş şartlarını, gelir kaynaklarını, harcama kalemlerini ve yönetim esaslarını belirleyen kadı onaylı resmi senet.",
      "Vakıf tüzüğü ve hukukî kuruluş belgesi.",
    ],
    relatedTerms: [
      { ottoman: "متولى", latin: "mütevellî", gloss: "Vakıf yöneticisi" },
      { ottoman: "خيرات", latin: "hayrât", gloss: "Kamu yararına kurulan hayır eserleri" },
    ],
  },
  {
    keys: ["قاضى", "قاضی", "kadı", "kâdî", "kadi"],
    ottomanScript: "قاضى",
    latinReading: "kâdî (kadı)",
    origin: "Arapça",
    root: "k-z-y (قضي)",
    partOfSpeech: "İsim",
    definitions: [
      "İslam ve Osmanlı hukuk düzeninde şer'î ve örfî davalara bakan hâkim.",
      "Osmanlı kazalarında yargı yetkisinin yanı sıra noterlik, belediye denetimi ve idari görevleri de yürüten yetkili.",
    ],
    relatedTerms: [
      { ottoman: "قاضيعسكر", latin: "kâdîasker (kazasker)", gloss: "Anadolu ve Rumeli yüksek yargı ve ilmiye başkanı" },
      { ottoman: "شرعيه سجلى", latin: "şer'iyye sicili", gloss: "Kadı mahkemesi kayıt defteri" },
    ],
  },
  {
    keys: ["حقوق", "hukuk", "hukûk"],
    ottomanScript: "حقوق",
    latinReading: "hukûk",
    origin: "Arapça",
    root: "h-k-k (حق)",
    partOfSpeech: "İsim (Çoğul)",
    definitions: [
      "Haklar ('hak' kelimesinin çoğulu).",
      "Toplumsal düzeni ve adaleti sağlayan kanun, fıkıh ve kurallar bütünü.",
      "Klasik Türkçede dostluk ve karşılıklı vefa bağı ('hukukumuz vardır').",
    ],
    relatedTerms: [
      { ottoman: "فقه", latin: "fıkıh", gloss: "İslam hukuk ilmi" },
      { ottoman: "قانوننامه", latin: "kânûnnâme", gloss: "Örfî ve idari yasalar derlemesi" },
    ],
  },
  {
    keys: ["مشغول", "meşgul", "meşgûl"],
    ottomanScript: "مشغول",
    latinReading: "meşgûl",
    origin: "Arapça",
    root: "ş-ğ-l (شغل)",
    partOfSpeech: "Sıfat (İsm-i Mef'ûl)",
    definitions: [
      "Bir iş veya uğraşla ilgilenen, kendini bir göreve veya ilme vermiş olan.",
      "Boş olmayan, iş başında bulunan.",
    ],
    relatedTerms: [
      { ottoman: "اشتغال", latin: "iştigâl", gloss: "Uğraşma, bir ilim veya işle meşgul olma" },
    ],
  },
  {
    keys: ["استانبول", "استانبولده", "istanbul", "istanbul'da", "dersaadet"],
    ottomanScript: "استانبول",
    latinReading: "İstânbûl",
    origin: "Tarihsel özel ad",
    partOfSpeech: "Özel İsim",
    definitions: [
      "Osmanlı Devleti'nin 1453'ten 1922'ye kadar başkenti (arşivlerde ayrıca Kostantıniyye, Dersaâdet, Âsitâne-i Aliyye adlarıyla da anılır).",
    ],
    relatedTerms: [
      { ottoman: "درسعادت", latin: "Der-saâdet", gloss: "Saadet Kapısı (İstanbul'un resmi unvanı)" },
      { ottoman: "آستانه", latin: "Âsitâne", gloss: "Başkent, yüksek eşik (İstanbul)" },
    ],
  },
  {
    keys: ["سلاطين", "سلطان", "sultan", "sultân", "selatin"],
    ottomanScript: "سلطان",
    latinReading: "sultân",
    origin: "Arapça",
    root: "s-l-t (سلط)",
    partOfSpeech: "İsim",
    definitions: [
      "Hükümdar, padişah; İslam dünyasında siyasi otorite ve egemenlik sahibi yönetici.",
      "Osmanlı hanedanında padişahların yanı sıra hanedan kadınları için de kullanılan saygı unvanı.",
    ],
    relatedTerms: [
      { ottoman: "پادشاه", latin: "pâdişâh", gloss: "Büyük hükümdar (Farsça kökenli unvan)" },
      { ottoman: "سلاطين", latin: "selâtîn", gloss: "Sultanlar (çoğul; örn. selâtîn camileri)" },
    ],
  },
];

function normalizeLookupKey(raw: string): string {
  return raw
    .trim()
    .replace(/[.,;:!?«»"'()[\]{}،؛؟\-–—/]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ک/g, "ك")
    .replace(/ة/g, "ه")
    .replace(/أ|إ|آ/g, "ا")
    .replace(/[\u064B-\u065F\u0670\u0654]/g, "")
    .replace(/â/gi, "a")
    .replace(/î/gi, "i")
    .replace(/û/gi, "u")
    .toLocaleLowerCase("tr-TR")
    .trim();
}

const INDEXED_MAP = new Map<string, SeedLexiconItem>();

for (const item of SEED_LEXICON) {
  for (const k of item.keys) {
    INDEXED_MAP.set(normalizeLookupKey(k), item);
  }
  INDEXED_MAP.set(normalizeLookupKey(item.ottomanScript), item);
  INDEXED_MAP.set(normalizeLookupKey(item.latinReading), item);
}

export function lookupInstantOttomanLexicon(
  word: string
): OttomanDictionaryEntry | null {
  const key = normalizeLookupKey(word);
  if (!key) return null;

  const hit = INDEXED_MAP.get(key);
  if (!hit) return null;

  const plainLatin = hit.latinReading.replace(/[âîû]/gi, (m) => {
    const map: Record<string, string> = { â: "a", Â: "A", î: "i", Î: "I", û: "u", Û: "U" };
    return map[m] || m;
  });

  return {
    query: word.trim(),
    ottomanScript: hit.ottomanScript,
    latinReading: hit.latinReading,
    origin: hit.origin,
    root: hit.root,
    partOfSpeech: hit.partOfSpeech,
    definitions: hit.definitions,
    relatedTerms: hit.relatedTerms,
    usageExample: hit.usageExample,
    historicalNote: hit.historicalNote,
    tdvSearchUrl: `https://islamansiklopedisi.org.tr/arama/?q=${encodeURIComponent(plainLatin)}`,
    sourceKind: "instant",
  };
}
