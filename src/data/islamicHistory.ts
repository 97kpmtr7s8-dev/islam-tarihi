import type {
  CivilizationCenter,
  DynastyProfile,
  EraDefinition,
  ScholarProfile,
  TimelineEvent,
} from "../types/research";

export const ARCHIVE_IMAGES = {
  heroManuscript: "/src/assets/images/hero_manuscript_archive_1795521161030.jpg",
  baghdadCourtyard: "/src/assets/images/era_baghdad_wisdom_1795521163781.jpg",
  andalusArches: "/src/assets/images/era_andalus_cordoba_1795521164075.jpg",
  astrolabeCatalog: "/src/assets/images/scholar_astrolabe_brass_1795521162688.jpg",
} as const;

export const ERAS: EraDefinition[] = [
  {
    id: "asr-i-saadet",
    index: "01",
    name: "Asr-ı Saadet ve Hulefa-yi Raşidin",
    spanMiladi: "571–661",
    spanHijri: "H. Ö. 53 – H. 40",
    summary:
      "İslam'ın doğuşu, Medine İslam Devleti'nin teşekkülü, Kur'an'ın cem ve istinsahı ile ilk büyük fetihler dönemi.",
  },
  {
    id: "emeviler",
    index: "02",
    name: "Emeviler Dönemi",
    spanMiladi: "661–750",
    spanHijri: "H. 41 – H. 132",
    summary:
      "Hilafetin Şam merkezli hanedan yapısına dönüşümü, idari Arapçalaşma, para reformu ve Atlantik'ten Maveraünnehir'e uzanan coğrafi yayılım.",
  },
  {
    id: "abbasiler",
    index: "03",
    name: "Abbasiler ve Klasik Bilim Çağı",
    spanMiladi: "750–1258",
    spanHijri: "H. 132 – H. 656",
    summary:
      "Bağdat'ın kuruluşu, Beytü'l-Hikme tercüme hareketi, fıkıh ve hadis ilimlerinin tedvini ile kozmopolit İslam medeniyetinin olgunlaşması.",
  },
  {
    id: "endulus",
    index: "04",
    name: "Endülüs ve Mağrib",
    spanMiladi: "711–1492",
    spanHijri: "H. 92 – H. 897",
    summary:
      "Kurtuba, Tuleytula ve Gırnata merkezli İberya İslam medeniyeti; felsefe, tıp, mimari ve Latin dünyasına bilimsel aktarım.",
  },
  {
    id: "selcuklu",
    index: "05",
    name: "Selçuklular, Eyyubiler ve Memlükler",
    spanMiladi: "1037–1517",
    spanHijri: "H. 429 – H. 923",
    summary:
      "Nizamiye Medreseleri ile yükseköğretimin kurumsallaşması, Anadolu'nun yurt edinilmesi, Haçlı ve Moğol istilalarına karşı direniş.",
  },
  {
    id: "osmanli",
    index: "06",
    name: "Osmanlı, Timur ve Babür Çağı",
    spanMiladi: "1299–1924",
    spanHijri: "H. 699 – H. 1342",
    summary:
      "İstanbul, Semerkand ve Delhi ekseninde erken modern İslam imparatorlukları; kurumsal hukuk, mimari zirveler ve diplomasi.",
  },
];

export const CURATED_PROMPTS: Array<{
  title: string;
  query: string;
  era: string;
  lens: "general" | "sources" | "comparative" | "chronology";
  tag: string;
}> = [
  {
    title: "Beytü'l-Hikme ve Tercüme Hareketi",
    query:
      "Abbasi Halifesi Me'mun döneminde Beytü'l-Hikme'de yürütülen tercüme faaliyetlerinin kurumsal işleyişi ve İslam felsefesine etkileri nelerdir?",
    era: "abbasiler",
    lens: "general",
    tag: "Bilim Tarihi · Abbasiler",
  },
  {
    title: "Medine Vesikası'nın Hukuki Niteliği",
    query:
      "Hicret sonrası hazırlanan Medine Vesikası'nın toplumsal sözleşme ve ilk İslam devleti hukuku bakımından tarihsel değerlendirmesi nedir?",
    era: "asr-i-saadet",
    lens: "sources",
    tag: "Kaynak Analizi · H. 1",
  },
  {
    title: "Nizamiye Medreseleri ve Eğitim Reformu",
    query:
      "Nizamülmülk tarafından kurulan Nizamiye Medreselerinin vakıf sistemi, müfredatı ve Sünni ilim geleneğinin kurumsallaşmasındaki rolü nedir?",
    era: "selcuklu",
    lens: "general",
    tag: "Eğitim Tarihi · Selçuklular",
  },
  {
    title: "Kurtuba ve Bağdat Kütüphaneleri",
    query:
      "10. yüzyılda Endülüs Emevi başkenti Kurtuba ile Abbasi başkenti Bağdat'ın ilmi himaye, kütüphanecilik ve kitap üretimi açısından karşılaştırması nasıldır?",
    era: "endulus",
    lens: "comparative",
    tag: "Karşılaştırma · 10. Yüzyıl",
  },
  {
    title: "İbn Haldun'un Asabiyet ve Ümran Nazariyesi",
    query:
      "İbn Haldun'un Mukaddime'de geliştirdiği asabiyet ve devletlerin ömrü teorisi, İslam tarih yazıcılığında nasıl bir metodolojik kırılma yaratmıştır?",
    era: "endulus",
    lens: "sources",
    tag: "Tarih Metodolojisi · 14. Yüzyıl",
  },
];

export const TIMELINE_EVENTS: TimelineEvent[] = [
  {
    id: "evt-610",
    accessionCode: "KRN.01.01",
    yearMiladi: 610,
    yearMiladiLabel: "M. 610",
    yearHijriLabel: "H. Ö. 13",
    title: "Hira Mağarası'nda İlk Vahiy",
    eraId: "asr-i-saadet",
    location: "Mekke",
    summary:
      "Hz. Muhammed'e (s.a.v.) Alak Suresi'nin ilk ayetlerinin nazil olmasıyla İslam tarihinin ve risalet döneminin başlangıcı.",
    significance:
      "Arap Yarımadası'nda tevhid inancı etrafında yeni bir ahlaki, dini ve toplumsal dönüşümün temelleri atıldı.",
    keyFigures: ["Hz. Muhammed", "Hz. Hatice", "Varaka b. Nevfel"],
    primarySources: ["İbn İshak — es-Sîre", "İbn Hişam — es-Sîretü'n-Nebeviyye", "Buhârî — Bed'ü'l-Vahy"],
  },
  {
    id: "evt-622",
    accessionCode: "KRN.01.02",
    yearMiladi: 622,
    yearMiladiLabel: "M. 622",
    yearHijriLabel: "H. 1",
    title: "Medine'ye Hicret ve Medine Vesikası",
    eraId: "asr-i-saadet",
    location: "Medine (Yesrib)",
    summary:
      "Mekkeli Müslümanların Medine'ye göçüyle İslam toplumunun bağımsız bir siyasi birlik kurması ve Hicrî takvimin başlangıcı.",
    significance:
      "Muhacir ve Ensar arasında muâhât (kardeşlik) kuruldu; farklı kabile ve inanç gruplarının hak ve sorumluluklarını belirleyen Medine Vesikası ilan edildi.",
    keyFigures: ["Hz. Muhammed", "Hz. Ebubekir", "Sa'd b. Muaz"],
    primarySources: ["İbn Hişam — es-Sîre", "Ebû Ubeyd — Kitâbü'l-Emvâl", "Taberî — Târîh"],
  },
  {
    id: "evt-630",
    accessionCode: "KRN.01.03",
    yearMiladi: 630,
    yearMiladiLabel: "M. 630",
    yearHijriLabel: "H. 8",
    title: "Mekke'nin Fethi",
    eraId: "asr-i-saadet",
    location: "Mekke",
    summary:
      "Hudeybiye Antlaşması'nın bozulması üzerine düzenlenen seferle Mekke'nin neredeyse hiç kan dökülmeden İslam yönetimine katılması.",
    significance:
      "Genel af ilanı ve Kâbe'nin putlardan arındırılmasıyla Arap Yarımadası'nda İslam'ın siyasi ve manevi hakimiyeti kesinleşti.",
    keyFigures: ["Hz. Muhammed", "Ebû Süfyan", "Halid b. Velid"],
    primarySources: ["Vâkıdî — Kitâbü'l-Megâzî", "İbn Sa'd — et-Tabakâtü'l-Kübrâ"],
  },
  {
    id: "evt-632",
    accessionCode: "KRN.01.04",
    yearMiladi: 632,
    yearMiladiLabel: "M. 632",
    yearHijriLabel: "H. 11",
    title: "Veda Hutbesi ve Hulefa-yi Raşidin'in Başlangıcı",
    eraId: "asr-i-saadet",
    location: "Mekke / Medine",
    summary:
      "Hz. Peygamber'in Veda Haccı'nda insan hakları ve eşitlik ilkelerini beyan etmesi, ardından vefatı ve Hz. Ebubekir'in halife seçilmesi.",
    significance:
      "Ridde hadiselerinin bastırılması ve Kur'an ayetlerinin ilk kez mushaf halinde cem edilmesi devletin kurumsal devamlılığını sağladı.",
    keyFigures: ["Hz. Ebubekir", "Hz. Ömer", "Zeyd b. Sabit"],
    primarySources: ["Taberî — Târîh", "Belâzurî — Fütûhu'l-Büldân"],
  },
  {
    id: "evt-636",
    accessionCode: "KRN.01.05",
    yearMiladi: 636,
    yearMiladiLabel: "M. 636",
    yearHijriLabel: "H. 15",
    title: "Yermük ve Kadisiye Muharebeleri",
    eraId: "asr-i-saadet",
    location: "Suriye / Irak",
    summary:
      "Hz. Ömer döneminde Bizans'a karşı Yermük'te, Sasanilere karşı Kadisiye'de kazanılan belirleyici askeri zaferler.",
    significance:
      "Suriye, Filistin ve Irak coğrafyaları İslam yönetimine girdi; Divan teşkilatı, beytülmal ve düzenli eyalet idaresi kuruldu.",
    keyFigures: ["Hz. Ömer", "Halid b. Velid", "Sa'd b. Ebi Vakkas", "Ebû Ubeyde b. Cerrah"],
    primarySources: ["Belâzurî — Fütûhu'l-Büldân", "Taberî — Târîh", "İbnü'l-Esîr — el-Kâmil"],
  },
  {
    id: "evt-661",
    accessionCode: "KRN.02.01",
    yearMiladi: 661,
    yearMiladiLabel: "M. 661",
    yearHijriLabel: "H. 41",
    title: "Emevi Hilafetinin Kuruluşu ve Şam'ın Başkent Oluşu",
    eraId: "emeviler",
    location: "Şam",
    summary:
      "Hz. Ali'nin şehadeti ve Hz. Hasan'ın sulh kararı sonrasında Muaviye b. Ebi Süfyan'ın Şam merkezli Emevi yönetimini kurması.",
    significance:
      "Siyasi merkez Hicaz'dan Suriye'ye taşındı; posta teşkilatı (berîd), düzenli donanma ve merkezi devlet bürokrasisi geliştirildi.",
    keyFigures: ["Muaviye b. Ebi Süfyan", "Hz. Hasan", "Ziyad b. Ebih"],
    primarySources: ["Taberî — Târîh", "Ya'kûbî — Târîh", "Mes'ûdî — Mürûcü'z-Zeheb"],
  },
  {
    id: "evt-691",
    accessionCode: "KRN.02.02",
    yearMiladi: 691,
    yearMiladiLabel: "M. 691–696",
    yearHijriLabel: "H. 72–77",
    title: "Kubbetü's-Sahra, Divanların Arapçalaşması ve İlk İslam Sikkesi",
    eraId: "emeviler",
    location: "Kudüs / Şam",
    summary:
      "Abdülmelik b. Mervan döneminde Kudüs'te Kubbetü's-Sahra'nın inşası, devlet defterlerinin Arapçaya çevrilmesi ve özgün İslam dinarının basılması.",
    significance:
      "İslam medeniyeti idari, mali ve mimari açıdan Bizans-Sasani mirasından bağımsız kendi kurumsal kimliğini pekiştirdi.",
    keyFigures: ["Abdülmelik b. Mervan", "Haccac b. Yusuf"],
    primarySources: ["Belâzurî — Ensâbü'l-Eşrâf", "Makrîzî — Şüzûrü'l-Ukûd"],
  },
  {
    id: "evt-711",
    accessionCode: "KRN.04.01",
    yearMiladi: 711,
    yearMiladiLabel: "M. 711",
    yearHijriLabel: "H. 92",
    title: "Endülüs'ün Fethi ve Maveraünnehir Seferleri",
    eraId: "endulus",
    location: "Cebelitarık / İberya & Semerkand",
    summary:
      "Tarık b. Ziyad ve Musa b. Nusayr'ın İber Yarımadası'na geçişi ile aynı yıllarda Kuteybe b. Müslim'in Orta Asya fetihleri.",
    significance:
      "İslam coğrafyası batıda Pireneler'e, doğuda Çin sınırlarına ve Sind vadisine ulaşarak kıtalararası ticaret ve kültür ağına dönüştü.",
    keyFigures: ["Tarık b. Ziyad", "Musa b. Nusayr", "Kuteybe b. Müslim", "Muhammed b. Kasım"],
    primarySources: ["İbn Abdülhakem — Fütûhu Mısr", "Makkarî — Nefhu't-Tîb"],
  },
  {
    id: "evt-750",
    accessionCode: "KRN.03.01",
    yearMiladi: 750,
    yearMiladiLabel: "M. 750",
    yearHijriLabel: "H. 132",
    title: "Abbasi İhtilali ve Yeni Hilafet Düzeni",
    eraId: "abbasiler",
    location: "Kûfe / Horasan",
    summary:
      "Horasan merkezli siyasi hareketin Zap Suyu Muharebesi ile Emevi iktidarına son vererek Abbasi Hilafetini ilan etmesi.",
    significance:
      "Mevâlî unsurların devlet kademelerinde yükselmesiyle Arap merkezli yapıdan çok kültürlü İslam imparatorluğuna geçildi.",
    keyFigures: ["Ebü'l-Abbas es-Seffah", "Ebû Müslim Horasânî", "Ebû Cafer el-Mansur"],
    primarySources: ["Taberî — Târîh", "Dîneverî — el-Ahbârü't-Tıvâl"],
  },
  {
    id: "evt-762",
    accessionCode: "KRN.03.02",
    yearMiladi: 762,
    yearMiladiLabel: "M. 762",
    yearHijriLabel: "H. 145",
    title: "Bağdat'ın (Medînetü's-Selâm) Kuruluşu",
    eraId: "abbasiler",
    location: "Bağdat",
    summary:
      "Halife el-Mansur'un Dicle kıyısında dairesel şehir planıyla Bağdat'ı kurarak hilafet merkezini Irak'a taşıması.",
    significance:
      "Bağdat kısa sürede dünyanın en büyük metropolü, kâğıt üretiminin, fıkıh meclislerinin ve bilim akademilerinin merkezi haline geldi.",
    keyFigures: ["Halife el-Mansur", "Nevbaht", "İmam Ebû Hanife"],
    primarySources: ["Hatîb el-Bağdâdî — Târîhu Bağdâd", "Ya'kûbî — Kitâbü'l-Büldân"],
  },
  {
    id: "evt-830",
    accessionCode: "KRN.03.03",
    yearMiladi: 830,
    yearMiladiLabel: "M. 830",
    yearHijriLabel: "H. 215",
    title: "Beytü'l-Hikme'nin Kurumsallaşması",
    eraId: "abbasiler",
    location: "Bağdat",
    summary:
      "Harun Reşid döneminde temelleri atılan kütüphanenin Halife Me'mun tarafından kapsamlı bir tercüme, rasathane ve araştırma akademisine dönüştürülmesi.",
    significance:
      "Yunanca, Süryanice, Farsça ve Sanskritçe eserler Arapçaya aktarıldı; cebir, optik, tıp ve astronomide özgün İslam bilim geleneği doğdu.",
    keyFigures: ["Halife Me'mun", "Harezmi", "Huneyn b. İshak", "Kindî"],
    primarySources: ["İbnü'n-Nedîm — el-Fihrist", "İbn Ebî Usaybia — Uyûnü'l-Enbâ"],
  },
  {
    id: "evt-929",
    accessionCode: "KRN.04.02",
    yearMiladi: 929,
    yearMiladiLabel: "M. 929",
    yearHijriLabel: "H. 316",
    title: "Kurtuba Hilafetinin İlanı ve Medînetü'z-Zehrâ",
    eraId: "endulus",
    location: "Kurtuba (Córdoba)",
    summary:
      "III. Abdurrahman'ın Kurtuba'da hilafetini ilan etmesiyle Endülüs Emevilerinin siyasi ve kültürel zirvesine ulaşması.",
    significance:
      "II. Hakem döneminde 400.000 ciltlik saray kütüphanesiyle Kurtuba, Avrupa'nın en ileri şehir planlamasına ve ilim hayatına ev sahipliği yaptı.",
    keyFigures: ["III. Abdurrahman", "II. Hakem", "Zehrâvî"],
    primarySources: ["İbn Hayyân — el-Muktebis", "İbn İzârî — el-Beyânü'l-Muğrib"],
  },
  {
    id: "evt-970",
    accessionCode: "KRN.03.04",
    yearMiladi: 970,
    yearMiladiLabel: "M. 970–972",
    yearHijriLabel: "H. 359–361",
    title: "Kahire'nin Kuruluşu ve el-Ezher'in Açılışı",
    eraId: "abbasiler",
    location: "Kahire",
    summary:
      "Fatımilerin Mısır'ı ele geçirerek Kahire şehrini kurması ve dünyanın en eski kesintisiz yükseköğretim kurumlarından el-Ezher'i inşa etmesi.",
    significance:
      "Kahire, Bağdat ve Kurtuba ile birlikte İslam dünyasının üç büyük ilmi ve ticari cazibe merkezinden biri oldu.",
    keyFigures: ["Cevher es-Sıkıllî", "Muiz Li-Dinillah", "İbnü'l-Heysem"],
    primarySources: ["Makrîzî — el-Hıtat", "İbn Tağrîberdî — en-Nücûmü'z-Zâhire"],
  },
  {
    id: "evt-1067",
    accessionCode: "KRN.05.01",
    yearMiladi: 1067,
    yearMiladiLabel: "M. 1067",
    yearHijriLabel: "H. 459",
    title: "Bağdat Nizamiye Medresesinin Açılışı",
    eraId: "selcuklu",
    location: "Bağdat / Nişabur",
    summary:
      "Büyük Selçuklu Veziri Nizamülmülk'ün devlet destekli, vakıf gelirli ve burslu düzenli medrese ağını başlatması.",
    significance:
      "İmam Gazali gibi müderrislerin ders verdiği Nizamiye modeli, tüm İslam coğrafyasında kurumsal üniversite ve medrese geleneğine örnek oldu.",
    keyFigures: ["Nizamülmülk", "Alparslan", "Ebû İshak eş-Şîrâzî", "İmam Gazali"],
    primarySources: ["İbnü'l-Esîr — el-Kâmil", "Sübkî — Tabakâtü'ş-Şâfiiyye"],
  },
  {
    id: "evt-1071",
    accessionCode: "KRN.05.02",
    yearMiladi: 1071,
    yearMiladiLabel: "M. 1071",
    yearHijriLabel: "H. 463",
    title: "Malazgirt Meydan Muharebesi",
    eraId: "selcuklu",
    location: "Malazgirt, Anadolu",
    summary:
      "Sultan Alparslan komutasındaki Büyük Selçuklu ordusunun Bizans İmparatoru IV. Romanos Diogenes'i yenilgiye uğratması.",
    significance:
      "Anadolu'da Türk-İslam yerleşimi, mimarisi ve kültürel sentezi kalıcı biçimde başladı.",
    keyFigures: ["Sultan Alparslan", "Nizamülmülk", "Süleyman Şah"],
    primarySources: ["İbnü'l-Kalânisî — Zeylü Târîhi Dımaşk", "Sıbt İbnü'l-Cevzî — Mir'âtü'z-Zamân"],
  },
  {
    id: "evt-1187",
    accessionCode: "KRN.05.03",
    yearMiladi: 1187,
    yearMiladiLabel: "M. 1187",
    yearHijriLabel: "H. 583",
    title: "Hıttin Zaferi ve Kudüs'ün Yeniden Fethi",
    eraId: "selcuklu",
    location: "Hıttin / Kudüs",
    summary:
      "Selahaddin Eyyubi'nin Mısır ve Suriye birliğini sağladıktan sonra Hıttin'de Haçlı ordusunu yenerek 88 yıl sonra Kudüs'ü geri alması.",
    significance:
      "Kudüs'te sivil halka gösterilen emân ve hoşgörü, hem İslam hem de Ortaçağ Avrupa tarih yazıcılığında diplomatik bir örnek olarak kayda geçti.",
    keyFigures: ["Selahaddin Eyyubi", "Nureddin Mahmud Zengi", "Kadı el-Fâzıl"],
    primarySources: ["İbn Şeddâd — en-Nevâdirü's-Sultâniyye", "İmâdüddin el-İsfahânî — el-Fethu'l-Kussî"],
  },
  {
    id: "evt-1258",
    accessionCode: "KRN.03.05",
    yearMiladi: 1258,
    yearMiladiLabel: "M. 1258–1260",
    yearHijriLabel: "H. 656–658",
    title: "Bağdat'ın Düşüşü ve Ayn Calut Direnişi",
    eraId: "selcuklu",
    location: "Bağdat / Filistin",
    summary:
      "Hülagü komutasındaki Moğol ordusunun Bağdat'ı tahrip ederek Abbasi Hilafetine son vermesi; iki yıl sonra Memlüklerin Ayn Calut'ta Moğol ilerleyişini durdurması.",
    significance:
      "İslam dünyasının siyasi ve ilmi ağırlık merkezi Bağdat'tan Kahire, Şam, Anadolu ve Semerkand eksenine kaydı.",
    keyFigures: ["Sultan Kutuz", "Baybars", "Nasîrüddin Tûsî"],
    primarySources: ["İbn Kesîr — el-Bidâye ve'n-Nihâye", "Cüveynî — Târîh-i Cihângüşâ"],
  },
  {
    id: "evt-1420",
    accessionCode: "KRN.06.01",
    yearMiladi: 1420,
    yearMiladiLabel: "M. 1420–1428",
    yearHijriLabel: "H. 823–831",
    title: "Semerkand Medresesi ve Uluğ Bey Rasathanesi",
    eraId: "osmanli",
    location: "Semerkand",
    summary:
      "Timurlu hükümdarı ve astronom Uluğ Bey'in Semerkand'da dev medrese ve rasathane kurarak Zîc-i Uluğ Bey yıldız kataloğunu hazırlatması.",
    significance:
      "Ali Kuşçu ve Kadızade-i Rumi gibi alimlerin yetiştiği bu okul, Timurlu Rönesansı'nın bilimsel mirasını Osmanlı İstanbul'una taşıdı.",
    keyFigures: ["Uluğ Bey", "Ali Kuşçu", "Gıyaseddin Cemşid el-Kâşî", "Kadızade-i Rumi"],
    primarySources: ["Abdürrezzak Semerkandî — Matlau's-Sa'deyn", "Taşköprîzâde — eş-Şekâiku'n-Nu'mâniyye"],
  },
  {
    id: "evt-1453",
    accessionCode: "KRN.06.02",
    yearMiladi: 1453,
    yearMiladiLabel: "M. 1453",
    yearHijriLabel: "H. 857",
    title: "İstanbul'un Fethi ve Sahn-ı Seman'a Giden Yol",
    eraId: "osmanli",
    location: "İstanbul",
    summary:
      "II. Mehmed'in İstanbul'u fethederek Osmanlı Devleti'ni Doğu Akdeniz ve Balkanlar'ın merkezi imparatorluğuna dönüştürmesi.",
    significance:
      "Fatih Külliyesi ve Sahn-ı Seman medreseleriyle İstanbul, erken modern çağın önde gelen hukuk, bilim ve sanat başkentlerinden biri oldu.",
    keyFigures: ["Fatih Sultan Mehmed", "Akşemseddin", "Molla Gürani", "Ali Kuşçu"],
    primarySources: ["Tursun Bey — Târîh-i Ebü'l-Feth", "Âşıkpaşazâde — Tevârîh-i Âl-i Osmân"],
  },
  {
    id: "evt-1517",
    accessionCode: "KRN.06.03",
    yearMiladi: 1517,
    yearMiladiLabel: "M. 1517",
    yearHijriLabel: "H. 923",
    title: "Ridaniye Seferi ve Haremeyn'in Osmanlı Himayesine Girişi",
    eraId: "osmanli",
    location: "Kahire / Hicaz",
    summary:
      "Yavuz Sultan Selim'in Mercidabık ve Ridaniye seferleriyle Suriye, Mısır ve Hicaz'ı Osmanlı topraklarına katması.",
    significance:
      "Osmanlı padişahları 'Hâdimü'l-Haremeyni'ş-Şerîfeyn' unvanını üstlendi; Kızıldeniz ve Doğu Akdeniz ticaret yolları tek çatı altında birleşti.",
    keyFigures: ["Yavuz Sultan Selim", "İbn Kemal", "Tomanbay"],
    primarySources: ["İbn İyâs — Bedâiu'z-Zühûr", "Hoca Sadeddin — Tâcü't-Tevârîh"],
  },
];

export const DYNASTIES: DynastyProfile[] = [
  {
    id: "rasidin",
    accessionCode: "HND.01",
    name: "Hulefa-yi Raşidin",
    spanMiladi: "632–661",
    spanHijri: "H. 11–40",
    capitals: ["Medine", "Kûfe"],
    founder: "Hz. Ebubekir (şûra ve biat usulü)",
    region: "Arap Yarımadası, Suriye, Irak, Mısır, İran",
    governance:
      "Şûra ve biat temelli yönetim, Divan teşkilatının kuruluşu, beytülmal ve bağımsız kadılık kurumunun teşekkülü.",
    intellectualLegacy:
      "Kur'an-ı Kerim'in mushaf haline getirilmesi ve çoğaltılması; sahabe fıkhı ve hadis rivayetinin sistemleşmesi.",
    architecturalSignature:
      "Basra, Kûfe ve Fustat gibi ilk planlı garnizon-şehirlerin (emsâr) ve cami-merkezli kent düzeninin kuruluşu.",
    turningPoint: "Cemel ve Sıffîn hadiseleriyle iç siyasi ayrışmaların kurumsallaşması.",
    keyFigures: ["Hz. Ebubekir", "Hz. Ömer", "Hz. Osman", "Hz. Ali"],
  },
  {
    id: "emeviler",
    accessionCode: "HND.02",
    name: "Emeviler",
    spanMiladi: "661–750",
    spanHijri: "H. 41–132",
    capitals: ["Şam"],
    founder: "Muaviye b. Ebi Süfyan",
    region: "İberya'dan Maveraünnehir ve Sind'e kadar",
    governance:
      "Merkezi saltanat usulü, divanların Arapçalaşması, resmi posta ağı (berîd) ve ilk özgün İslam para birimi.",
    intellectualLegacy:
      "Erken dönem hadis tedvini (Ömer b. Abdülaziz teşviki), Arap dili ve belagatinin gelişimi, ilk kimya ve tıp tercümeleri.",
    architecturalSignature:
      "Kubbetü's-Sahra, Şam Emevi Camii ve çöl kasırlarıyla erken anıtsal İslam mimarisinin doğuşu.",
    turningPoint: "Mevâlî politikalarının doğurduğu sosyal gerilim ve Horasan merkezli Abbasi ihtilali.",
    keyFigures: ["Muaviye", "Abdülmelik b. Mervan", "Ömer b. Abdülaziz", "Velid b. Abdülmelik"],
  },
  {
    id: "abbasiler",
    accessionCode: "HND.03",
    name: "Abbasiler",
    spanMiladi: "750–1258",
    spanHijri: "H. 132–656",
    capitals: ["Bağdat", "Samarra"],
    founder: "Ebü'l-Abbas es-Seffah / Halife el-Mansur",
    region: "Irak merkezli Orta Doğu, İran ve Kuzey Afrika (erken dönem)",
    governance:
      "Vezirlik kurumunun yükselişi, çok etnikli bürokrasi, kâdılkudât (başkadılık) ve gelişmiş divan sistemi.",
    intellectualLegacy:
      "Beytü'l-Hikme tercüme hareketi; dört büyük fıkıh mezhebi, Kütüb-i Sitte, cebir, tıp, astronomi ve felsefede altın çağ.",
    architecturalSignature:
      "Dairesel planlı Bağdat, Samarra'nın Melviye Minaresi ve kütüphane-darüşşifa kompleksleri.",
    turningPoint: "Büveyhi ve Selçuklu vesayet dönemleri ile 1258 Moğol istilası.",
    keyFigures: ["Halife el-Mansur", "Harun Reşid", "Halife Me'mun", "Harezmi"],
  },
  {
    id: "endulus",
    accessionCode: "HND.04",
    name: "Endülüs Emevileri",
    spanMiladi: "756–1031",
    spanHijri: "H. 138–422",
    capitals: ["Kurtuba"],
    founder: "I. Abdurrahman (ed-Dâhil)",
    region: "İber Yarımadası (İspanya ve Portekiz)",
    governance:
      "Önce emirlik (756–929), ardından Kurtuba Hilafeti (929–1031); haciblik kurumu ve gelişmiş belediye (hisbe) yönetimi.",
    intellectualLegacy:
      "400.000 ciltlik Kurtuba Saray Kütüphanesi; tıp, cerrahi, botanik, tarım teknolojisi ve Avrupa'ya bilimsel köprü.",
    architecturalSignature:
      "Kurtuba Ulu Camii'nin çift katlı at nalı kemerleri ve Medînetü'z-Zehrâ saray şehri.",
    turningPoint: "1031'de merkezi hilafetin dağılarak Mülûkü't-Tavâif dönemine geçilmesi.",
    keyFigures: ["I. Abdurrahman", "III. Abdurrahman", "II. Hakem", "Zehrâvî"],
  },
  {
    id: "fatimiler",
    accessionCode: "HND.05",
    name: "Fatımiler",
    spanMiladi: "909–1171",
    spanHijri: "H. 297–567",
    capitals: ["Mehdiye", "Kahire"],
    founder: "Ubeydullah el-Mehdi",
    region: "Kuzey Afrika, Mısır, Sicilya, Hicaz ve Bilâdüşşam",
    governance:
      "İsmailî hilafet anlayışı, güçlü Akdeniz donanması ve Kızıldeniz-Akdeniz transit ticaretine dayalı maliye.",
    intellectualLegacy:
      "el-Ezher Camii ve Dârülhikme'nin kuruluşu; İbnü'l-Heysem'in optik deneylerine ev sahipliği yapan Kahire bilim çevresi.",
    architecturalSignature:
      "el-Ezher ve el-Hâkim camileri, Kahire şehir surları ve ince kaya kristali sanatları.",
    turningPoint: "1171'de Selahaddin Eyyubi tarafından son verilerek Mısır'da Eyyubi döneminin başlaması.",
    keyFigures: ["Muiz Li-Dinillah", "Cevher es-Sıkıllî", "İbnü'l-Heysem", "İbn Yunus"],
  },
  {
    id: "selcuklular",
    accessionCode: "HND.06",
    name: "Büyük Selçuklular",
    spanMiladi: "1037–1194",
    spanHijri: "H. 429–590",
    capitals: ["Nişabur", "Rey", "İsfahan", "Merv"],
    founder: "Tuğrul Bey",
    region: "Orta Asya, İran, Irak, Suriye ve Anadolu",
    governance:
      "Sultan-Halife dengesi, ikta sistemi, güçlü vezirlik (Nizamülmülk) ve atabeglik teşkilatı.",
    intellectualLegacy:
      "Nizamiye Medreseleri ağı, Celâlî Takvimi (Ömer Hayyam rasathanesi) ve Sünni ilim-tasavvuf sentezinin kurumsallaşması.",
    architecturalSignature:
      "Dört eyvanlı medrese ve cami planı, İsfahan Mescid-i Cuması, kümbet ve kervansaray mimarisi.",
    turningPoint: "Malazgirt (1071) ile Anadolu'nun açılması ve Sultan Sencer sonrası siyasi parçalanma.",
    keyFigures: ["Tuğrul Bey", "Alparslan", "Melikşah", "Nizamülmülk"],
  },
  {
    id: "eyyubiler",
    accessionCode: "HND.07",
    name: "Eyyubiler",
    spanMiladi: "1171–1260",
    spanHijri: "H. 567–658",
    capitals: ["Kahire", "Şam"],
    founder: "Selahaddin Eyyubi",
    region: "Mısır, Suriye, Filistin, Yemen ve Yukarı Mezopotamya",
    governance:
      "Aile konfederasyonuna dayalı meliklik sistemi; Mısır-Suriye askeri ve ekonomik bütünleşmesi.",
    intellectualLegacy:
      "Mısır ve Şam'da yaygın medrese-hankah inşası; İbnü'n-Nefis ve İbnü'l-Baytar gibi tıp ve botanik alimlerinin yetişmesi.",
    architecturalSignature:
      "Kahire Kalesi, Kudüs ve Şam'daki vakıf medreseleri ile savunma-tahkimat mimarisi.",
    turningPoint: "1187 Hıttin Zaferi ile Kudüs'ün fethi ve 1250'de Mısır'da Memlüklerin iktidarı devralması.",
    keyFigures: ["Selahaddin Eyyubi", "el-Melikü'l-Âdil", "el-Melikü'l-Kâmil"],
  },
  {
    id: "memlukler",
    accessionCode: "HND.08",
    name: "Memlükler",
    spanMiladi: "1250–1517",
    spanHijri: "H. 648–923",
    capitals: ["Kahire"],
    founder: "İzzeddin Aybek / Sultan Baybars",
    region: "Mısır, Suriye, Filistin, Hicaz ve Çukurova",
    governance:
      "Verasete dayanmayan askeri liyakat sistemi; Kahire'de Abbasi hilafetinin manevi himayesi.",
    intellectualLegacy:
      "Ansiklopedik tarih ve biyografi yazıcılığının altın çağı (İbn Haldun, Makrîzî, İbn Hacer, Süyûtî, Kalkaşendî).",
    architecturalSignature:
      "Sultan Hasan Külliyesi, Kalavun Bimaristanı ve taş işçiliğinde zirve yapan Kahire anıtları.",
    turningPoint: "1260 Ayn Calut Zaferi ve 1516–1517 Osmanlı seferleriyle devletin sona ermesi.",
    keyFigures: ["Sultan Baybars", "Sultan Kalavun", "Sultan Berkuk", "Makrîzî"],
  },
  {
    id: "timurlular",
    accessionCode: "HND.09",
    name: "Timurlular",
    spanMiladi: "1370–1507",
    spanHijri: "H. 771–913",
    capitals: ["Semerkand", "Herat"],
    founder: "Emir Timur",
    region: "Maveraünnehir, Horasan, İran ve Afganistan",
    governance:
      "Türk-Moğol askeri geleneği ile İslam-İran bürokrasisinin birleştiği saray himayesi modeli.",
    intellectualLegacy:
      "Semerkand astronomi ve matematik okulu (Uluğ Bey, Ali Kuşçu), Herat tezhip-minyatür ekolü ve Çağatay Türkçesi edebiyatı (Ali Şîr Nevâî).",
    architecturalSignature:
      "Registan Meydanı, Gûr-ı Emîr ve turkuaz-lapis çini kubbelerle anıtsal Orta Asya mimarisi.",
    turningPoint: "Şahruh ve Hüseyin Baykara dönemlerindeki kültürel rönesansın ardından Özbek ve Safevi yükselişi.",
    keyFigures: ["Emir Timur", "Şahruh", "Uluğ Bey", "Ali Şîr Nevâî"],
  },
  {
    id: "osmanlilar",
    accessionCode: "HND.10",
    name: "Osmanlı Devleti",
    spanMiladi: "1299–1922",
    spanHijri: "H. 699–1341",
    capitals: ["Bursa", "Edirne", "İstanbul"],
    founder: "Osman Gazi",
    region: "Anadolu, Balkanlar, Orta Doğu, Kuzey Afrika",
    governance:
      "Divan-ı Hümayun, tımar sistemi, örfi-şer'i hukuk sentezi (kanunnameler) ve millet düzeni.",
    intellectualLegacy:
      "Sahn-ı Seman ve Süleymaniye medreseleri, zengin arşiv geleneği (tahrir ve mühimme defterleri), vakanüvislik ve denizcilik haritacılığı.",
    architecturalSignature:
      "Mimar Sinan'ın Süleymaniye ve Selimiye külliyeleriyle merkezi kubbeli klasik İslam mimarisinin zirvesi.",
    turningPoint: "1453 İstanbul'un Fethi, 1517 Haremeyn himayesi ve 19. yüzyıl Tanzimat modernleşmesi.",
    keyFigures: ["Fatih Sultan Mehmed", "Kanuni Sultan Süleyman", "Mimar Sinan", "Katip Çelebi"],
  },
];

export const SCHOLARS: ScholarProfile[] = [
  {
    id: "taberi",
    accessionCode: "ALM.01",
    name: "İmam Taberî",
    fullName: "Ebû Cafer Muhammed b. Cerîr et-Taberî",
    lifespanMiladi: "839–923",
    lifespanHijri: "H. 224–310",
    discipline: "Tarihçilik",
    originCity: "Âmül / Bağdat",
    magnumOpus: "Târîhu'l-Ümem ve'l-Mülûk",
    majorWorks: [
      {
        title: "Târîhu'l-Ümem ve'l-Mülûk (Târîhu't-Taberî)",
        note: "Yaratılıştan H. 302 yılına kadar isnad zinciriyle derlenmiş en temel klasik İslam ve dünya tarihi.",
        url: "https://islamansiklopedisi.org.tr/tarihul-umem-vel-muluk",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
      {
        title: "Câmiu'l-Beyân an Te'vîli Âyi'l-Kur'ân",
        note: "Rivayet ve dirayet yöntemlerini birleştiren, İslam tefsir tarihinin en kapsamlı kurucu ana kaynağı.",
        url: "https://islamansiklopedisi.org.tr/camiul-beyan-an-tevili-ayil-kuran",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
      {
        title: "İhtilâfü'l-Fukahâ",
        note: "Erken dönem fakihleri arasındaki hukuki görüş ayrılıklarını delilleriyle karşılaştıran mukayeseli fıkıh eseri.",
        url: "https://islamansiklopedisi.org.tr/taberi-muhammed-b-cerir",
        sourceLabel: "TDV İslâm Ansiklopedisi · Taberî",
      },
    ],
    summary:
      "Erken İslam tarihinin en temel ve kapsamlı ana kaynağı kabul edilen yıllık (kronolojik) tarih eserinin müellifi, müfessir ve fakih.",
    methodology:
      "Hadis ilminden devraldığı isnad (rivayet zinciri) usulünü tarih yazımına uygulayarak aynı olaya dair farklı rivayetleri yorumsuz biçimde yan yana korumuş, sonraki tarihçilere eşsiz bir belge arşivi bırakmıştır.",
    quote:
      "Bizim bu kitabımızda zikrettiğimiz haberler, akli kıyasla değil; bize ulaşan rivayet ve nakillerin senetleriyle aktarılmasından ibarettir.",
  },
  {
    id: "ibn-haldun",
    accessionCode: "ALM.02",
    name: "İbn Haldun",
    fullName: "Ebû Zeyd Veliyyüddin Abdurrahman b. Muhammed",
    lifespanMiladi: "1332–1406",
    lifespanHijri: "H. 732–808",
    discipline: "Tarihçilik",
    originCity: "Tunus / Kahire",
    magnumOpus: "Kitâbü'l-İber ve Mukaddime",
    majorWorks: [
      {
        title: "Mukaddime",
        note: "Tarih metodolojisi, ümran ilmi (sosyoloji), asabiyet ve iktisat teorisini temellendiren başyapıt.",
        url: "https://islamansiklopedisi.org.tr/mukaddime--ibn-haldun",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
      {
        title: "Kitâbü'l-İber",
        note: "Arap, Acem ve Berberi hanedanları ekseninde kaleme alınmış yedi ciltlik genel İslam ve Mağrib tarihi.",
        url: "https://islamansiklopedisi.org.tr/el-iber",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
      {
        title: "Şifâü's-Sâil li-Tehzîbi'l-Mesâil",
        note: "Tasavvuf eğitimi, mürşid gerekliliği ve ahlâkî arınma üzerine kaleme aldığı müstakil risale.",
        url: "https://islamansiklopedisi.org.tr/sifaus-sail",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
    ],
    summary:
      "Tarih felsefesi, sosyoloji (ilm-i ümran) ve iktisat tarihinin öncüsü kabul edilen Mağribli büyük tarihçi ve devlet adamı.",
    methodology:
      "Tarihi yalnızca nakil ve olay dizimi olmaktan çıkarıp ekonomik, coğrafi, toplumsal ve psikolojik yasalarla (asabiyet, bedevîlik-hadarîlik, vergi ve üretim dengesi) açıklayan eleştirel tenkit yöntemini kurdu.",
    quote:
      "Tarihin görünüşü geçmiş günlere ve devletlere dair haberlerden ibarettir; iç yüzü ise inceleme, hakikati araştırma ve olayların sebeplerini kavrama ilmidir.",
  },
  {
    id: "belazuri",
    accessionCode: "ALM.03",
    name: "Belâzurî",
    fullName: "Ebü'l-Abbas Ahmed b. Yahya el-Belâzurî",
    lifespanMiladi: "820–892",
    lifespanHijri: "H. 205–279",
    discipline: "Tarihçilik",
    originCity: "Bağdat",
    magnumOpus: "Fütûhu'l-Büldân & Ensâbü'l-Eşrâf",
    majorWorks: [
      {
        title: "Fütûhu'l-Büldân",
        note: "İslam fetihlerini bölge ve şehir esasına göre inceleyen, antlaşma metinleri ve vergi hukukunu kaydeden ana kaynak.",
        url: "https://islamansiklopedisi.org.tr/futuhul-buldan",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
      {
        title: "Ensâbü'l-Eşrâf",
        note: "Arap kabilelerinin soy kütüğü ve tabakat düzeni içinde erken İslam ve Emevî siyasi tarihini aktaran külliyat.",
        url: "https://islamansiklopedisi.org.tr/ensabul-esraf",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
    ],
    summary:
      "İslam fetihlerinin coğrafi, vergi hukuku ve idari boyutlarını sistematik olarak kaydeden erken dönem Abbasi tarihçisi.",
    methodology:
      "Fethedilen her bölgenin barışla (sulhen) mı yoksa savaşla (anveten) mı alındığını, toprak rejimi ve harac uygulamalarını saha araştırmasıyla derleyerek kurumsal tarihçiliğin temelini attı.",
    quote:
      "Şehirlerin ve ülkelerin fetih şartlarını bilmek, yalnızca geçmişi tanımak değil, hukuki ve mali adaleti korumanın da dayanağıdır.",
  },
  {
    id: "ibnul-esir",
    accessionCode: "ALM.04",
    name: "İbnü'l-Esîr",
    fullName: "İzzeddin Ebü'l-Hasan Ali b. Muhammed",
    lifespanMiladi: "1160–1233",
    lifespanHijri: "H. 555–630",
    discipline: "Tarihçilik",
    originCity: "Cizre / Musul",
    magnumOpus: "el-Kâmil fi't-Târîh",
    majorWorks: [
      {
        title: "el-Kâmil fi't-Târîh",
        note: "Doğu ve Batı İslam dünyasını bütünleştiren; Selçuklu, Haçlı ve ilk Moğol döneminin en muteber genel tarihi.",
        url: "https://islamansiklopedisi.org.tr/el-kamil--ibnul-esir",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
      {
        title: "Üsdü'l-Gâbe fî Ma'rifeti's-Sahâbe",
        note: "Yedi bini aşkın sahâbînin hayatını alfabetik düzenle sunan kapsamlı tabakat ve biyografi külliyatı.",
        url: "https://islamansiklopedisi.org.tr/usdul-gabe",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
      {
        title: "el-Lübâb fî Tehzîbi'l-Ensâb",
        note: "Sem'ânî'nin el-Ensâb eserini özetleyip tashih eden, alimlerin nisbelerini açıklayan temel kaynak.",
        url: "https://islamansiklopedisi.org.tr/ibnul-esir-izzeddin",
        sourceLabel: "TDV İslâm Ansiklopedisi · İbnü'l-Esîr",
      },
    ],
    summary:
      "Selçuklular, Haçlı Seferleri, Eyyubiler ve ilk Moğol istilası için vazgeçilmez genel İslam tarihinin yazarı.",
    methodology:
      "Taberî'deki dağınık rivayetleri bütüncül bir anlatıda birleştirdi; olaylar arasında neden-sonuç ilişkisi kurarak Doğu ve Batı İslam dünyasını eşzamanlı kapsayan bir dünya tarihi yazdı.",
    quote:
      "Bir olayı parçalara ayırıp seneler içine dağıtmak yerine, bütünlüğü koruyarak okuyucunun zihninde sebepleriyle birlikte canlandırmayı tercih ettim.",
  },
  {
    id: "harezmi",
    accessionCode: "ALM.05",
    name: "Harezmi",
    fullName: "Ebû Cafer Muhammed b. Musa el-Harezmi",
    lifespanMiladi: "780–850",
    lifespanHijri: "H. 164–235",
    discipline: "Matematik ve Astronomi",
    originCity: "Harezm / Bağdat",
    magnumOpus: "el-Kitâbü'l-Muhtasar fî Hisâbi'l-Cebr ve'l-Mukâbele",
    majorWorks: [
      {
        title: "el-Kitâbü'l-Muhtasar fî Hisâbi'l-Cebr ve'l-Mukâbele",
        note: "Cebri bağımsız bir bilim dalı olarak kuran, denklem çözümlerini sistemleştiren kurucu matematik eseri.",
        url: "https://islamansiklopedisi.org.tr/cebir",
        sourceLabel: "TDV İslâm Ansiklopedisi · Cebir",
      },
      {
        title: "Kitâbü Sûreti'l-Arz",
        note: "Yedi iklim sistemine göre şehir, dağ ve denizlerin enlem-boylam koordinatlarını veren ilk İslam coğrafya klasiği.",
        url: "https://islamansiklopedisi.org.tr/suretul-arz",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
      {
        title: "Zîcü's-Sindhind ve Kitâbü'l-Hisâbi'l-Hindî",
        note: "Hint ondalık sayı sistemi ile algoritma kavramını ve astronomik cetvel geleneğini dünyaya tanıtan eserler.",
        url: "https://islamansiklopedisi.org.tr/harizmi-muhammed-b-musa",
        sourceLabel: "TDV İslâm Ansiklopedisi · Hârizmî",
      },
    ],
    summary:
      "Beytü'l-Hikme'nin baş bilginlerinden; cebri bağımsız bir bilim dalı olarak kuran ve algoritma kavramına adını veren matematikçi.",
    methodology:
      "Hint ondalık sayı sistemini İslam dünyasına ve oradan Avrupa'ya tanıttı; miras, arazi ölçümü ve ticaret problemleri için genel çözüm yöntemleri geliştirdi.",
    quote:
      "İnsanların miras paylaşımı, vasiyet, ticaret, arazi ölçümü ve kanal açma gibi işlerde ihtiyaç duyduğu en açık ve faydalı hesap yollarını derledim.",
  },
  {
    id: "biruni",
    accessionCode: "ALM.06",
    name: "Bîrûnî",
    fullName: "Ebü'r-Reyhan Muhammed b. Ahmed el-Bîrûnî",
    lifespanMiladi: "973–1048",
    lifespanHijri: "H. 362–440",
    discipline: "Matematik ve Astronomi",
    originCity: "Harezm / Gazne",
    magnumOpus: "el-Âsârü'l-Bâkiye & Tahkîku Mâ li'l-Hind",
    majorWorks: [
      {
        title: "el-Âsârü'l-Bâkiye ani'l-Kurûni'l-Hâliye",
        note: "Farklı milletlerin takvim, kronoloji, bayram ve kültür tarihlerini karşılaştırmalı inceleyen temel eser.",
        url: "https://islamansiklopedisi.org.tr/el-asarul-bakiye",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
      {
        title: "Tahkîku Mâ li'l-Hind",
        note: "Sanskritçe ana kaynaklardan hareketle Hindistan'ın din, felsefe, bilim ve toplum yapısını inceleyen ilk Hindoloji şaheseri.",
        url: "https://islamansiklopedisi.org.tr/tahkiku-ma-lil-hind",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
      {
        title: "el-Kânûnü'l-Mes'ûdî",
        note: "Astronomi, trigonometri, jeodezi ve matematiksel coğrafyayı 11 bölümde toplayan dev bilim ansiklopedisi.",
        url: "https://islamansiklopedisi.org.tr/el-kanunul-mesudi",
        sourceLabel: "TDV İslâm Ansiklopedisi",
      },
    ],
    summary:
      "Astronomi, jeodezi, kronoloji ve karşılaştırmalı dinler/kültürler tarihinin evrensel ölçekteki dahisi.",
    methodology:
      "Yerkürenin yarıçapını yüksek hassasiyetle ölçtü; Hindistan kültür ve bilimlerini Sanskritçe ana kaynaklarından okuyarak önyargısız mukayeseli tarihçiliğin öncülüğünü yaptı.",
    quote:
      "Doğruluktan ayrılmamak ve herhangi bir milleti anlatırken kendi kaynaklarının dilinden, tahrif etmeden aktarmak ilim adamının borcudur.",
  },
  {
    id: "ibn-sina",
    accessionCode: "ALM.07",
    name: "İbn Sina",
    fullName: "Ebû Ali el-Hüseyin b. Abdullah b. Sina",
    lifespanMiladi: "980–103