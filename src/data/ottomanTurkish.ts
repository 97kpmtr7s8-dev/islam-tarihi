export interface OttomanLetter {
  id: string;
  char: string;
  name: string;
  translit: string;
  joinsLeft: boolean;
  isOkutucu?: boolean;
  isTurkishPersian?: boolean;
  isolated: string;
  initial: string;
  medial: string;
  final: string;
  rule: string;
  exampleOttoman: string;
  exampleLatin: string;
  exampleMeaning: string;
}

export type ExerciseLevel = "Başlangıç" | "Orta" | "Arşiv Metni";

export interface OttomanExercise {
  id: string;
  level: ExerciseLevel;
  ottoman: string;
  latin: string;
  acceptedAnswers: string[];
  meaning: string;
  letters: string[];
  grammarNote: string;
}

export interface OttomanRuleGuide {
  id: string;
  index: string;
  title: string;
  summary: string;
  examples: Array<{
    ottoman: string;
    latin: string;
    explanation: string;
  }>;
}

const ZWJ = "\u200D";

function buildForms(char: string, joinsLeft: boolean) {
  return {
    isolated: char,
    initial: joinsLeft ? `${char}${ZWJ}` : char,
    medial: joinsLeft ? `${ZWJ}${char}${ZWJ}` : `${ZWJ}${char}`,
    final: `${ZWJ}${char}`,
  };
}

export const OTTOMAN_ALPHABET: OttomanLetter[] = [
  {
    id: "elif",
    char: "ا",
    name: "Elif",
    translit: "a, e",
    joinsLeft: false,
    isOkutucu: true,
    ...buildForms("ا", false),
    rule: "Kendinden sonraki harfle birleşmez. Kelime içinde okutucu olarak 'a' (bazen uzun â), kelime başında med işaretiyle (آ) uzun 'â' okutur.",
    exampleOttoman: "انسان",
    exampleLatin: "İnsan",
    exampleMeaning: "İnsan, beşer",
  },
  {
    id: "be",
    char: "ب",
    name: "Be",
    translit: "b, p",
    joinsLeft: true,
    ...buildForms("ب", true),
    rule: "Altında tek nokta bulunur. Hem sağdan hem soldan birleşir; Arapça asıllı kelimelerin sonunda Türkçede 'p' okunabilir (كتاب → kitap).",
    exampleOttoman: "باغچه",
    exampleLatin: "Bahçe",
    exampleMeaning: "Bağçe, bahçe",
  },
  {
    id: "pe",
    char: "پ",
    name: "Pe",
    translit: "p",
    joinsLeft: true,
    isTurkishPersian: true,
    ...buildForms("پ", true),
    rule: "Altında üç nokta bulunur. Arap alfabesinde yer almayıp Farsça ve Türkçe kelimelerdeki 'p' sesi için eklenmiştir.",
    exampleOttoman: "پادشاه",
    exampleLatin: "Pâdişâh",
    exampleMeaning: "Osmanlı hükümdarı",
  },
  {
    id: "te",
    char: "ت",
    name: "Te",
    translit: "t",
    joinsLeft: true,
    ...buildForms("ت", true),
    rule: "Üstünde iki nokta vardır. Türkçe kelimelerde genellikle ince ünlülü hecelerde (e, i, ö, ü) kullanılır; kalın hecelerde çoğunlukla ط (Tı) tercih edilir.",
    exampleOttoman: "تاريخ",
    exampleLatin: "Târîh",
    exampleMeaning: "Tarih, vakayiname",
  },
  {
    id: "se",
    char: "ث",
    name: "Se (Peltek)",
    translit: "s",
    joinsLeft: true,
    ...buildForms("ث", true),
    rule: "Üstünde üç nokta bulunur. Yalnızca Arapça kökenli kelimelerde geçer ve Türkçede normal 's' sesiyle okunur.",
    exampleOttoman: "ثابت",
    exampleLatin: "Sâbit",
    exampleMeaning: "Değişmez, kararlı",
  },
  {
    id: "cim",
    char: "ج",
    name: "Cim",
    translit: "c",
    joinsLeft: true,
    ...buildForms("ج", true),
    rule: "İçinde (altında) tek nokta bulunur. Türkçe, Arapça ve Farsça kökenli bütün kelimelerde 'c' sesini verir.",
    exampleOttoman: "جامع",
    exampleLatin: "Câmi",
    exampleMeaning: "Toplayan, büyük mescit",
  },
  {
    id: "cim-uc",
    char: "چ",
    name: "Çim (Çe)",
    translit: "ç",
    joinsLeft: true,
    isTurkishPersian: true,
    ...buildForms("چ", true),
    rule: "İçinde üç nokta vardır. Farsça ve Türkçe kelimelerdeki 'ç' sesini karşılamak için Osmanlı elifbasına eklenmiştir.",
    exampleOttoman: "چشمه",
    exampleLatin: "Çeşme",
    exampleMeaning: "Pınar, su kaynağı",
  },
  {
    id: "ha",
    char: "ح",
    name: "Ha (Hâ-i Mühmele)",
    translit: "h",
    joinsLeft: true,
    ...buildForms("ح", true),
    rule: "Noktasızdır. Sadece Arapça kökenli kelimelerde bulunur (حكمت، حق، حيات) ve Türkçede 'h' olarak okunur.",
    exampleOttoman: "حكمت",
    exampleLatin: "Hikmet",
    exampleMeaning: "Bilgelik, derin kavrayış",
  },
  {
    id: "hi",
    char: "خ",
    name: "Hı (Hâ-i Mu'ceme)",
    translit: "h",
    joinsLeft: true,
    ...buildForms("خ", true),
    rule: "Üstünde tek nokta vardır. Arapça ve Farsça kökenli kelimelerle bazı Türkçe sözcüklerde boğazdan çıkan hırıltılı 'h' sesini temsil eder.",
    exampleOttoman: "خزينه",
    exampleLatin: "Hazine",
    exampleMeaning: "Devlet malı, kıymetli birikim",
  },
  {
    id: "dal",
    char: "د",
    name: "Dal",
    translit: "d, t",
    joinsLeft: false,
    ...buildForms("د", false),
    rule: "Kendinden sonraki harfle birleşmez. Türkçe eklerde (-de/-da, -den/-dan) benzeşme olsa bile daima د ile yazılır.",
    exampleOttoman: "دولت",
    exampleLatin: "Devlet",
    exampleMeaning: "Siyasi teşkilat, baht",
  },
  {
    id: "zel",
    char: "ذ",
    name: "Zel",
    translit: "z",
    joinsLeft: false,
    ...buildForms("ذ", false),
    rule: "Dal harfinin tek noktalısıdır; kendinden sonra birleşmez. Yalnızca Arapça ve birkaç Farsça kelimede geçer.",
    exampleOttoman: "ذكر",
    exampleLatin: "Zikir",
    exampleMeaning: "Anma, hatırlama",
  },
  {
    id: "re",
    char: "ر",
    name: "Re",
    translit: "r",
    joinsLeft: false,
    ...buildForms("ر", false),
    rule: "Kendinden sonraki harfle birleşmez. Türkçe çoğul (-لر) ve geniş zaman eklerinde sıkça karşımıza çıkar.",
    exampleOttoman: "رحمت",
    exampleLatin: "Rahmet",
    exampleMeaning: "Merhamet, esirgeme",
  },
  {
    id: "ze",
    char: "ز",
    name: "Ze",
    translit: "z",
    joinsLeft: false,
    ...buildForms("ز", false),
    rule: "Re harfinin tek noktalı şeklidir ve kendinden sonraki harfe bağlanmaz. Türkçe kelimelerdeki asli 'z' harfidir.",
    exampleOttoman: "زمان",
    exampleLatin: "Zaman",
    exampleMeaning: "Vakit, çağ",
  },
  {
    id: "je",
    char: "ژ",
    name: "Je",
    translit: "j",
    joinsLeft: false,
    isTurkishPersian: true,
    ...buildForms("ژ", false),
    rule: "Üstünde üç nokta vardır; kendinden sonra birleşmez. Farsça ve Batı dillerinden geçen kelimelerdeki 'j' sesini verir.",
    exampleOttoman: "مژده",
    exampleLatin: "Müjde",
    exampleMeaning: "Sevindirici haber",
  },
  {
    id: "sin",
    char: "س",
    name: "Sin",
    translit: "s",
    joinsLeft: true,
    ...buildForms("س", true),
    rule: "Üç dişli ve noktasızdır. Türkçe kelimelerde ince ünlülü hecelerdeki 's' sesini verir (سوز → söz, سس → ses).",
    exampleOttoman: "سلام",
    exampleLatin: "Selâm",
    exampleMeaning: "Esenlik, barış",
  },
  {
    id: "sin-uc",
    char: "ش",
    name: "Şın",
    translit: "ş",
    joinsLeft: true,
    ...buildForms("ش", true),
    rule: "Sin harfinin üç noktalısıdır. Hem kalın hem ince bütün 'ş' sesleri bu harfle yazılır.",
    exampleOttoman: "شهر",
    exampleLatin: "Şehir",
    exampleMeaning: "Belde, kent",
  },
  {
    id: "sad",
    char: "ص",
    name: "Sad",
    translit: "s",
    joinsLeft: true,
    ...buildForms("ص", true),
    rule: "Kalın 's' harfidir. Türkçe kelimelerde a, ı, o, u ünlüleriyle başlayan veya kalın söylenen hecelerde tercih edilir (صو → su).",
    exampleOttoman: "صو",
    exampleLatin: "Su",
    exampleMeaning: "Âb, su",
  },
  {
    id: "dad",
    char: "ض",
    name: "Dad",
    translit: "d, z",
    joinsLeft: true,
    ...buildForms("ض", true),
    rule: "Sad harfinin tek noktalısıdır. Yalnızca Arapça kökenli kelimelerde yer alır; Türkçede kelimeye göre 'd' veya 'z' okunur (قاضی → kadı, ضيا → ziya).",
    exampleOttoman: "قاضی",
    exampleLatin: "Kadı",
    exampleMeaning: "Osmanlı yargıcı ve mülki amiri",
  },
  {
    id: "ti",
    char: "ط",
    name: "Tı",
    translit: "t, d",
    joinsLeft: true,
    ...buildForms("ط", true),
    rule: "Kalın 't' harfidir. Türkçe kelimelerde kalın ünlülü hecelerde hem 't' hem de bazı köklerde 'd' sesi için kullanılır (طاغ → dağ, طاش → taş).",
    exampleOttoman: "طوپراق",
    exampleLatin: "Toprak",
    exampleMeaning: "Arz, vatan toprağı",
  },
  {
    id: "zi",
    char: "ظ",
    name: "Zı",
    translit: "z",
    joinsLeft: true,
    ...buildForms("ظ", true),
    rule: "Tı harfinin tek noktalısıdır. Sadece Arapça kökenli kelimelerde bulunur (ظفر، ظلم، ظاهر).",
    exampleOttoman: "ظفر",
    exampleLatin: "Zafer",
    exampleMeaning: "Üstünlük, başarı",
  },
  {
    id: "ayn",
    char: "ع",
    name: "Ayn",
    translit: "a, i, u, '",
    joinsLeft: true,
    ...buildForms("ع", true),
    rule: "Arapça asıllı kelimelere özgüdür. Başta ünlü gibi okunur (علم → ilim, عدالت → adalet); ortada hafif bir kesme veya uzatma hissi verir.",
    exampleOttoman: "عدالت",
    exampleLatin: "Adâlet",
    exampleMeaning: "Hakkaniyet, doğruluk",
  },
  {
    id: "gayn",
    char: "غ",
    name: "Gayn",
    translit: "g, ğ",
    joinsLeft: true,
    ...buildForms("غ", true),
    rule: "Ayn harfinin tek noktalısıdır. Türkçe kelimelerde kalın ünlülerle birlikte 'g' ve 'ğ' seslerini verir (باغ → bağ, غازی → gazi).",
    exampleOttoman: "غازی",
    exampleLatin: "Gâzî",
    exampleMeaning: "Gaza eden, kahraman",
  },
  {
    id: "fe",
    char: "ف",
    name: "Fe",
    translit: "f",
    joinsLeft: true,
    ...buildForms("ف", true),
    rule: "Üstünde tek nokta vardır. Tüm dillerden gelen kelimelerdeki 'f' sesini karşılar.",
    exampleOttoman: "فرمان",
    exampleLatin: "Fermân",
    exampleMeaning: "Padişah buyruğu",
  },
  {
    id: "kaf",
    char: "ق",
    name: "Kaf",
    translit: "k",
    joinsLeft: true,
    ...buildForms("ق", true),
    rule: "Üstünde iki nokta vardır. Kalın 'k' sesini verir; Türkçe kelimelerde a, ı, o, u ünlüleriyle birlikte kullanılır (قلم، قپو، قار).",
    exampleOttoman: "قلم",
    exampleLatin: "Kalem",
    exampleMeaning: "Yazı aracı",
  },
  {
    id: "kef",
    char: "ك",
    name: "Kef",
    translit: "k, g, ğ, n",
    joinsLeft: true,
    ...buildForms("ك", true),
    rule: "İnce ünlülü hecelerde 'k' okunur (كتاب، مكتب). Osmanlı matbu metinlerinde keşidesi yazılmadığında bağlama göre g, ğ veya sağır kef (n) sesi de verebilir.",
    exampleOttoman: "كتاب",
    exampleLatin: "Kitâb / Kitap",
    exampleMeaning: "Yazılı eser",
  },
  {
    id: "gef",
    char: "گ",
    name: "Gef (Kef-i Fârisî)",
    translit: "g, ğ",
    joinsLeft: true,
    isTurkishPersian: true,
    ...buildForms("گ", true),
    rule: "Kef üzerine ikinci bir çizgi (keşide) eklenerek gösterilir. İnce ünlülü hecelerde 'g' ve 'ğ' sesini verir (گوزل → güzel, گونش → güneş).",
    exampleOttoman: "گونش",
    exampleLatin: "Güneş",
    exampleMeaning: "Şems, güneş",
  },
  {
    id: "nef",
    char: "ڭ",
    name: "Sağır Kef (Nef)",
    translit: "n (ng)",
    joinsLeft: true,
    isTurkishPersian: true,
    ...buildForms("ڭ", true),
    rule: "Üzerinde üç nokta bulunan Osmanlı Türkçesine özgü harftir. İyelik (-in/-ın, -iniz) ve genizsi 'n' sesinde kullanılır (دڭز → deniz, سڭا → sana).",
    exampleOttoman: "دڭز",
    exampleLatin: "Deniz",
    exampleMeaning: "Derya, deniz",
  },
  {
    id: "lam",
    char: "ل",
    name: "Lam",
    translit: "l",
    joinsLeft: true,
    ...buildForms("ل", true),
    rule: "İnce ve kalın bütün 'l' seslerini verir. Elif ile birleştiğinde özel Lamelif (لا) ligatürünü oluşturur.",
    exampleOttoman: "لسان",
    exampleLatin: "Lisân",
    exampleMeaning: "Dil, konuşma",
  },
  {
    id: "mim",
    char: "م",
    name: "Mim",
    translit: "m",
    joinsLeft: true,
    ...buildForms("م", true),
    rule: "Hem sağdan hem soldan birleşir. Arapça kökenli yer ve alet isimlerinin başında sıkça yer alır (مدرسه، مكتب، مسجد).",
    exampleOttoman: "مدرسه",
    exampleLatin: "Medrese",
    exampleMeaning: "Yüksek ilim kurumu",
  },
  {
    id: "nun",
    char: "ن",
    name: "Nun",
    translit: "n",
    joinsLeft: true,
    ...buildForms("ن", true),
    rule: "İçinde (üstünde) tek nokta vardır. Standart 'n' sesini verir.",
    exampleOttoman: "نور",
    exampleLatin: "Nûr",
    exampleMeaning: "Işık, aydınlık",
  },
  {
    id: "vav",
    char: "و",
    name: "Vav",
    translit: "v, o, ö, u, ü",
    joinsLeft: false,
    isOkutucu: true,
    ...buildForms("و", false),
    rule: "Kendinden sonra birleşmez. Hem ünsüz 'v' sesini hem de okutucu harf olarak yuvarlak ünlüleri (o, ö, u, ü) gösterir.",
    exampleOttoman: "وطن",
    exampleLatin: "Vatan",
    exampleMeaning: "Yurt, anavatan",
  },
  {
    id: "he",
    char: "ه",
    name: "He (Hâ-i Resmiyye)",
    translit: "h, a, e",
    joinsLeft: true,
    isOkutucu: true,
    ...buildForms("ه", true),
    rule: "Başta ve ortada çoğunlukla 'h', hece ve kelime sonunda ise okutucu harf olarak 'e' veya 'a' sesini verir (دده → dede, قله → kale).",
    exampleOttoman: "هديه",
    exampleLatin: "Hediye",
    exampleMeaning: "Armağan",
  },
  {
    id: "ye",
    char: "ی",
    name: "Ye",
    translit: "y, ı, i",
    joinsLeft: true,
    isOkutucu: true,
    ...buildForms("ی", true),
    rule: "Hem ünsüz 'y' sesini hem de okutucu harf olarak 'ı' ve 'i' ünlülerini karşılar. Osmanlı imlasında kelime sonunda genellikle noktasız (ی) yazılır.",
    exampleOttoman: "ييلديز",
    exampleLatin: "Yıldız",
    exampleMeaning: "Kevkeb, yıldız",
  },
];

export const OTTOMAN_EXERCISES: OttomanExercise[] = [
  {
    id: "ex-kitab",
    level: "Başlangıç",
    ottoman: "كتاب",
    latin: "Kitap (Kitâb)",
    acceptedAnswers: ["kitap", "kitab"],
    meaning: "Yazılı eser, mecmua",
    letters: ["ك", "ت", "ا", "ب"],
    grammarNote:
      "Arapça kökenli olduğu için sonda پ (Pe) yerine ب (Be) ile yazılır; ortadaki elif (ا) uzun 'â' okutur.",
  },
  {
    id: "ex-kalem",
    level: "Başlangıç",
    ottoman: "قلم",
    latin: "Kalem",
    acceptedAnswers: ["kalem"],
    meaning: "Yazı aracı; resmi daire (kalem odası)",
    letters: ["ق", "ل", "م"],
    grammarNote:
      "Arapça üç ünsüzlü (ق-ل-م) bir isimdir; kısa ünlüler yazılmadan kalın ق (Kaf) harfiyle başlar.",
  },
  {
    id: "ex-tarih",
    level: "Başlangıç",
    ottoman: "تاريخ",
    latin: "Tarih (Târîh)",
    acceptedAnswers: ["tarih"],
    meaning: "Geçmiş olayların ilmi ve kaydı",
    letters: ["ت", "ا", "ر", "ی", "خ"],
    grammarNote:
      "ا (Elif) ve ی (Ye) uzun ünlüleri gösterir; son harf noktalı خ (Hı) harfidir.",
  },
  {
    id: "ex-ilim",
    level: "Başlangıç",
    ottoman: "علم",
    latin: "İlim (İlm)",
    acceptedAnswers: ["ilim", "ilm"],
    meaning: "Bilgi, akademik disiplin",
    letters: ["ع", "ل", "م"],
    grammarNote:
      "Başta bulunan ع (Ayn) harfi bu kelimede ince 'i' sesiyle okunur; üç harf bitişik yazılır.",
  },
  {
    id: "ex-vatan",
    level: "Başlangıç",
    ottoman: "وطن",
    latin: "Vatan",
    acceptedAnswers: ["vatan"],
    meaning: "Yurt, doğup yaşanılan ülke",
    letters: ["و", "ط", "ن"],
    grammarNote:
      "و (Vav) kendinden sonraki ط (Tı) harfine birleşmez; kalın ط harfi hecelere kalın 'a' sesi verir.",
  },
  {
    id: "ex-devlet",
    level: "Başlangıç",
    ottoman: "دولت",
    latin: "Devlet",
    acceptedAnswers: ["devlet"],
    meaning: "Siyasi hakimiyet kurumu; saadet ve ikbal",
    letters: ["د", "و", "ل", "ت"],
    grammarNote:
      "د (Dal) ve و (Vav) kendinden sonraki harfle birleşmediği için ilk iki harf ayrı, ل ve ت bitişik yazılır.",
  },
  {
    id: "ex-medrese",
    level: "Başlangıç",
    ottoman: "مدرسه",
    latin: "Medrese",
    acceptedAnswers: ["medrese"],
    meaning: "Klasik İslam yükseköğretim kurumu",
    letters: ["م", "د", "ر", "س", "ه"],
    grammarNote:
      "Sonundaki ه (He) harfi okutucu görevindedir ve kelimeyi 'e' ünlüsüyle bitirir.",
  },
  {
    id: "ex-sultan",
    level: "Başlangıç",
    ottoman: "سلطان",
    latin: "Sultan (Sultân)",
    acceptedAnswers: ["sultan"],
    meaning: "Hükümdar, otorite ve delil sahibi",
    letters: ["س", "ل", "ط", "ا", "ن"],
    grammarNote:
      "İlk hece س (Sin), ikinci kalın hece ط (Tı) + ا (Elif) ile yazılır.",
  },
  {
    id: "ex-adalet",
    level: "Orta",
    ottoman: "عدالت",
    latin: "Adalet (Adâlet)",
    acceptedAnswers: ["adalet"],
    meaning: "Hakkaniyet, hukuk önünde denge",
    letters: ["ع", "د", "ا", "ل", "ت"],
    grammarNote:
      "ع (Ayn) ile başlar; د (Dal) ve ا (Elif) sola birleşmediği için لـت ayrı bir grup oluşturur.",
  },
  {
    id: "ex-istanbul",
    level: "Orta",
    ottoman: "استانبول",
    latin: "İstanbul",
    acceptedAnswers: ["istanbul"],
    meaning: "Osmanlı payitahtı (Dersaadet, Konstantiniyye)",
    letters: ["ا", "س", "ت", "ا", "ن", "ب", "و", "ل"],
    grammarNote:
      "Klasik imlada 'n' ve 'b' harfleri korunarak ا-س-ت-ا-ن-ب-و-ل şeklinde yazılır; و harfi 'u' okutur.",
  },
  {
    id: "ex-maarif",
    level: "Orta",
    ottoman: "معارف",
    latin: "Maarif (Maârif)",
    acceptedAnswers: ["maarif"],
    meaning: "Eğitim, öğretim ve kültür işleri",
    letters: ["م", "ع", "ا", "ر", "ف"],
    grammarNote:
      "Marifet kelimesinin çoğuludur; ortadaki ع + ا birleşimi 'aâ' okunuşunu verir.",
  },
  {
    id: "ex-hikmet",
    level: "Orta",
    ottoman: "حكمت",
    latin: "Hikmet",
    acceptedAnswers: ["hikmet"],
    meaning: "Bilgelik, eşyanın hakikatini kavrama",
    letters: ["ح", "ك", "م", "ت"],
    grammarNote:
      "Noktasız ح (Ha) ve ince ك (Kef) harfleriyle yazılan tümü bitişik dört harfli bir kelimedir.",
  },
  {
    id: "ex-babiali",
    level: "Arşiv Metni",
    ottoman: "باب عالی",
    latin: "Bâb-ı Âlî",
    acceptedAnswers: ["babi ali", "bab i ali", "babiali"],
    meaning: "Osmanlı sadrazamlık makamı ve hükümet merkezi",
    letters: ["ب", "ا", "ب", "ع", "ا", "ل", "ی"],
    grammarNote:
      "Farsça tamlama kuralıyla iki kelime arasına okunuşta '-ı' izafet kesresi eklenir: Bâb-ı Âlî.",
  },
  {
    id: "ex-darulfunun",
    level: "Arşiv Metni",
    ottoman: "دارالفنون",
    latin: "Dârülfünûn",
    acceptedAnswers: ["darulfunun", "darul funun"],
    meaning: "Fenler evi — Osmanlı'nın modern üniversitesi",
    letters: ["د", "ا", "ر", "ا", "ل", "ف", "ن", "و", "ن"],
    grammarNote:
      "Arapça izafet terkibidir; ال (el-) harf-i tarifi okunuşta 'dârü'l-fünûn' şeklinde ulanır.",
  },
  {
    id: "ex-devlet-i-aliyye",
    level: "Arşiv Metni",
    ottoman: "دولت عليه عثمانيه",
    latin: "Devlet-i Aliyye-i Osmâniyye",
    acceptedAnswers: [
      "devleti aliyyei osmaniyye",
      "devlet i aliyye i osmaniyye",
      "devleti aliyyei osmaniye",
      "devlet i aliyye i osmaniye",
    ],
    meaning: "Yüce Osmanlı Devleti (resmi arşiv unvanı)",
    letters: ["د", "و", "ل", "ت", "ع", "ل", "ی", "ه", "ع", "ث", "م", "ا", "ن", "ی", "ه"],
    grammarNote:
      "Üç kelimelik zincirleme tamlamadır; 'Osman' kelimesi Arapça peltek ث (Se) ve ع (Ayn) ile yazılır.",
  },
  {
    id: "ex-adl-esas",
    level: "Arşiv Metni",
    ottoman: "عدل اساس ملكدر",
    latin: "Adl esâs-ı mülktür",
    acceptedAnswers: ["adl esasi mulktur", "adl esas i mulktur", "adalet mulkun temelidir"],
    meaning: "Adalet mülkün (devletin) temelidir",
    letters: ["ع", "د", "ل", "ا", "س", "ا", "س", "م", "ل", "ك", "د", "ر"],
    grammarNote:
      "Klasik Osmanlı siyasetname ve mahkeme kitabelerinin temel düsturu; sonda Türkçe bildirme eki '-در' (-dir/-tür) bulunur.",
  },
];

export const SAMPLE_WRITING_PHRASES: Array<{
  label: string;
  ottoman: string;
  latin: string;
}> = [
  { label: "Devlet-i Aliyye", ottoman: "دولت عليه عثمانيه", latin: "Devlet-i Aliyye-i Osmâniyye" },
  { label: "İlim ve Hikmet", ottoman: "علم و حكمت", latin: "İlim ve hikmet" },
  { label: "Adl Esâs-ı Mülktür", ottoman: "عدل اساس ملكدر", latin: "Adl esâs-ı mülktür" },
  { label: "Mîzânü't-Târîh", ottoman: "ميزان التاريخ", latin: "Mîzânü't-Târîh" },
  { label: "Dârülfünûn", ottoman: "دارالفنون", latin: "Dârülfünûn" },
  { label: "Selâmün Aleyküm", ottoman: "سلام عليكم", latin: "Selâmün aleyküm" },
];

export const OTTOMAN_RULES: OttomanRuleGuide[] = [
  {
    id: "okutucular",
    index: "01",
    title: "Okutucu Harfler (ا، و، ه، ی)",
    summary:
      "Osmanlı Türkçesinde hareke kullanılmadığı için Türkçe kelimelerdeki ünlüler dört okutucu harf aracılığıyla gösterilir. Elif (ا) 'a/e', Vav (و) yuvarlak ünlüler 'o/ö/u/ü', He (ه) hece ve kelime sonunda 'e/a', Ye (ی) ise 'ı/i' seslerini okutur.",
    examples: [
      { ottoman: "آتا", latin: "Ata", explanation: "Başta medli elif (آ) ve sonda elif 'a' okutur." },
      { ottoman: "گوزل", latin: "Güzel", explanation: "و (Vav) ilk hecede 'ü' ünlüsünü gösterir." },
      { ottoman: "دده", latin: "Dede", explanation: "Sondaki ه (He) okutucu olarak 'e' sesi verir." },
      { ottoman: "بيلگی", latin: "Bilgi", explanation: "ی (Ye) her iki hecede 'i' okutucusudur." },
    ],
  },
  {
    id: "kalin-ince",
    index: "02",
    title: "Kalınlık–İncelik Uyumu (Harf Çiftleri)",
    summary:
      "Türkçede ünlüler sınırlı sayıda harfle gösterildiği için kelimenin kalın mı ince mi okunacağını ünsüz harfin seçimi belirler. Kalın ünlülerle (a, ı, o, u) ق، ط، ص، غ; ince ünlülerle (e, i, ö, ü) ك، ت، س، گ kullanılır.",
    examples: [
      { ottoman: "قار / كر", latin: "Kar / Ker", explanation: "ق (Kaf) kalın 'a', ك (Kef) ince 'e' okutur." },
      { ottoman: "طاش / تپه", latin: "Taş / Tepe", explanation: "ط (Tı) kalın hecede, ت (Te) ince hecede gelir." },
      { ottoman: "صو / سوز", latin: "Su / Söz", explanation: "ص (Sad) kalın 'u', س (Sin) ince 'ö' hecesini işaret eder." },
    ],
  },
  {
    id: "birlesmeyenler",
    index: "03",
    title: "Kendinden Sonra Birleşmeyen 7 Harf",
    summary:
      "Osmanlı alfabesinde harflerin çoğu hem sağdan hem soldan birleşir; ancak 7 harf (ا، د، ذ، ر، ز، ژ، و) kendinden önceki harfe bağlandığı hâlde sonraki harfe asla bağlanmaz. Bu kural kelimeleri görsel parçalara ayırarak hızlı okumayı kolaylaştırır.",
    examples: [
      { ottoman: "دولت", latin: "Devlet", explanation: "د ve و sola birleşmediği için 3 parça görünür: د / و / لت" },
      { ottoman: "ارزوروم", latin: "Erzurum", explanation: "ا، ر، ز، و، ر harfleri birbirine bağlanmaz." },
      { ottoman: "آذربايجان", latin: "Azerbaycan", explanation: "آ، ذ، ر harfleri ayrı, بايجان kısmı bitişik yazılır." },
    ],
  },
  {
    id: "sagir-kef-ekler",
    index: "04",
    title: "Sağır Kef (ڭ) ve Türkçe Eklerin Sabit İmlası",
    summary:
      "Osmanlı imlasında Türkçe ekler klişeleşmiş (kalıplaşmış) şekilde yazılır: çoğul eki daima '-لر' (-ler/-lar), bulunma eki '-ده' (-de/-da/-te/-ta), ayrılma eki '-دن' (-den/-dan/-ten/-tan) biçimindedir. İkinci tekil ve çoğul iyelik eklerinde ise sağır kef (ڭ) kullanılır.",
    examples: [
      { ottoman: "كتابلر", latin: "Kitaplar", explanation: "Kalın olmasına rağmen çoğul eki klişe '-لر' yazılır." },
      { ottoman: "مكتبده", latin: "Mektepte", explanation: "Ünsüz benzeşmesine rağmen '-ده' (de) imlası korunur." },
      { ottoman: "سڭا / دڭز", latin: "Sana / Deniz", explanation: "Genizsi 'n' sesi ڭ (sağır kef) ile gösterilir." },
    ],
  },
];

// Curated dictionary of classic Ottoman spellings for instant zero-latency preview
const COMMON_OTTOMAN_DICT: Record<string, string> = {
  osmanli: "عثمانلی",
  osmanlica: "عثمانليجه",
  devlet: "دولت",
  tarih: "تاريخ",
  kitap: "كتاب",
  kitab: "كتاب",
  kalem: "قلم",
  ilim: "علم",
  adalet: "عدالت",
  istanbul: "استانبول",
  sultan: "سلطان",
  padisah: "پادشاه",
  medrese: "مدرسه",
  mektep: "مكتب",
  mekteb: "مكتب",
  vatan: "وطن",
  millet: "ملت",
  hukuk: "حقوق",
  kanun: "قانون",
  vezir: "وزير",
  divan: "ديوان",
  fetih: "فتح",
  selam: "سلام",
  merhaba: "مرحبا",
  turkiye: "توركيه",
  turkce: "توركجه",
  muallim: "معلم",
  talim: "تعليم",
  hikmet: "حكمت",
  marifet: "معرفت",
  maarif: "معارف",
  hatira: "خاطره",
  mizan: "ميزان",
  kutuphane: "كتبخانه",
  cami: "جامع",
  vakif: "وقف",
  sehzade: "شهزاده",
  hazine: "خزينه",
  ferman: "فرمان",
  kadi: "قاضی",
  gazi: "غازی",
  sehir: "شهر",
  deniz: "دڭز",
  gunes: "گونش",
  guzel: "گوزل",
  su: "صو",
  toprak: "طوپراق",
  zafer: "ظفر",
  rahmet: "رحمت",
  zaman: "زمان",
  insan: "انسان",
  hediye: "هديه",
  lisan: "لسان",
  nur: "نور",
  ve: "و",
  ile: "ايله",
  icin: "ايچون",
  bir: "بر",
  bu: "بو",
  bursa: "بورسه",
  edirne: "ادرنه",
  bagdat: "بغداد",
  sam: "شام",
  kahire: "قاهره",
  kurtuba: "قرطبه",
  semerkand: "سمرقند",
  buhara: "بخارا",
  islam: "اسلام",
  hadis: "حديث",
  fikih: "فقه",
  tefsir: "تفسير",
  kelam: "كلام",
  ask: "عشق",
  sevgi: "سوگی",
  bilgi: "بيلگی",
  yildiz: "ييلديز",
  bahce: "باغچه",
  cesme: "چشمه",
  mujde: "مژده",
  hak: "حق",
  hayat: "حيات",
  alim: "عالم",
  efendi: "افندی",
  pasa: "پاشا",
};

function normalizeKey(word: string): string {
  return word
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z]/g, "");
}

function transliterateWordFallback(rawWord: string): string {
  const lower = rawWord.toLocaleLowerCase("tr-TR");
  const cleanKey = normalizeKey(lower);
  if (COMMON_OTTOMAN_DICT[cleanKey]) {
    return COMMON_OTTOMAN_DICT[cleanKey];
  }

  const isBackVowelWord = /[aıouâû]/.test(lower) && !/[eiöüî]/.test(lower);
  let result = "";
  const chars = Array.from(lower);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const isFirst = i === 0;
    const isLast = i === chars.length - 1;

    switch (ch) {
      case "a":
      case "â":
        result += isFirst ? "آ" : "ا";
        break;
      case "e":
        result += isFirst ? "ا" : isLast ? "ه" : "";
        break;
      case "ı":
      case "i":
      case "î":
        result += isFirst ? "اي" : "ی";
        break;
      case "o":
      case "ö":
      case "u":
      case "ü":
      case "û":
        result += isFirst ? "او" : "و";
        break;
      case "b":
        result += "ب";
        break;
      case "p":
        result += "پ";
        break;
      case "c":
        result += "ج";
        break;
      case "ç":
        result += "چ";
        break;
      case "d":
        result += "د";
        break;
      case "f":
        result += "ف";
        break;
      case "g":
        result += isBackVowelWord ? "غ" : "گ";
        break;
      case "ğ":
        result += isBackVowelWord ? "غ" : "گ";
        break;
      case "h":
        result += "ه";
        break;
      case "j":
        result += "ژ";
        break;
      case "k":
        result += isBackVowelWord ? "ق" : "ك";
        break;
      case "l":
        result += "ل";
        break;
      case "m":
        result += "م";
        break;
      case "n":
        result += "ن";
        break;
      case "r":
        result += "ر";
        break;
      case "s":
        result += isBackVowelWord && isFirst ? "ص" : "س";
        break;
      case "ş":
        result += "ش";
        break;
      case "t":
        result += isBackVowelWord && isFirst ? "ط" : "ت";
        break;
      case "v":
        result += "و";
        break;
      case "y":
        result += "ی";
        break;
      case "z":
        result += "ز";
        break;
      default:
        break;
    }
  }
  return result || rawWord;
}

export function transliterateLatinToOttoman(input: string): string {
  if (!input.trim()) return "";
  return input
    .split(/(\s+)/)
    .map((token) => {
      if (!token.trim()) return token;
      return transliterateWordFallback(token);
    })
    .join("");
}

export function normalizeTurkishAnswer(input: string): string {
  return input
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/['’`\-.,;:!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
