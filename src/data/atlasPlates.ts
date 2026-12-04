import earlyCaliphateImg from "../assets/images/atlas_early_caliphate_1796213570483.jpg";
import abbasidGoldenImg from "../assets/images/atlas_abbasid_golden_1796213572574.jpg";
import andalusMaghribImg from "../assets/images/atlas_andalus_maghrib_1796213575829.jpg";
import seljukAnatoliaImg from "../assets/images/atlas_seljuk_anatolia_1796213575822.jpg";
import ayyubidMamlukImg from "../assets/images/atlas_ayyubid_mamluk_1796213577673.jpg";
import ottomanTimuridImg from "../assets/images/atlas_ottoman_timurid_1796213578222.jpg";

export type AtlasCentury = 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16;

export interface AtlasPlate {
  id: string;
  plateCode: string;
  shortTitle: string;
  title: string;
  eraSpan: string;
  image: string;
  alt: string;
  geographicSpan: string;
  borderSummary: string;
  corridors: string;
  dynastyIds: string[];
  centuries: AtlasCentury[];
  syncCentury: AtlasCentury;
  syncDynastyId: string;
}

export const ATLAS_PLATES: AtlasPlate[] = [
  {
    id: "early-caliphate",
    plateCode: "LEVHA A-01",
    shortTitle: "7.–8. yy · İlk Hilafet",
    title: "Hulefâ-yi Râşidîn ve Emevîler Dönemi İslam Coğrafyası",
    eraSpan: "M. 632–750 · H. 11–132",
    image: earlyCaliphateImg,
    alt: "7. ve 8. yüzyıl Hulefâ-yi Râşidîn ve Emevîler dönemi İslam coğrafyası ve sınırlarını gösteren tarihî atlas illüstrasyonu",
    geographicSpan: "Endülüs ve Mağrib'den Hicaz, Şam, Mısır, Irak, İran ve Maveraünnehir'e",
    borderSummary:
      "Medine merkezli ilk fetihlerle Suriye, Mısır ve İran İslam coğrafyasına katıldı; Emevîler döneminde Şam başkentliğinde sınırlar batıda Pireneler'e, doğuda Seyhun ve İndus havzasına ulaştı.",
    corridors: "Hicaz–Şam kervan yolu, Kuzey Afrika sahil hattı ve Horasan geçitleri",
    dynastyIds: ["rasidin", "emeviler"],
    centuries: [7, 8],
    syncCentury: 8,
    syncDynastyId: "emeviler",
  },
  {
    id: "abbasid-golden",
    plateCode: "LEVHA A-02",
    shortTitle: "8.–10. yy · Abbâsî Çağı",
    title: "Abbâsî Klasik Çağı ve Bağdat–Horasan İlim Coğrafyası",
    eraSpan: "M. 750–1000 · H. 132–390",
    image: abbasidGoldenImg,
    alt: "Abbâsî dönemi Bağdat, Mezopotamya, İran, Horasan ve Maveraünnehir sınırlarını yansıtan tarihî atlas illüstrasyonu",
    geographicSpan: "Mısır ve Şam'dan Bağdat, Basra, İsfahan, Nişabur, Buhara ve Semerkand'a",
    borderSummary:
      "762'de kurulan Medînetü's-Selâm (Bağdat) hilafetin siyasi ve ilmî eksenini doğuya taşıdı; Dicle-Fırat havzası ile Horasan ve Maveraünnehir arasında yoğun bir şehir ve ticaret ağı oluştu.",
    corridors: "Bağdat–Horasan İpek Yolu, Basra Körfezi deniz ticareti ve Nil–Şam hattı",
    dynastyIds: ["abbasiler"],
    centuries: [9, 10],
    syncCentury: 9,
    syncDynastyId: "abbasiler",
  },
  {
    id: "andalus-maghrib",
    plateCode: "LEVHA A-03",
    shortTitle: "8.–15. yy · Endülüs & Mağrib",
    title: "Endülüs Emevîleri, Mağrib ve Batı Akdeniz Havzası",
    eraSpan: "M. 756–1492 · H. 138–897",
    image: andalusMaghribImg,
    alt: "Endülüs, Cebelitarık, Mağrib ve Batı Akdeniz hanedan sınırlarını gösteren tarihî atlas illüstrasyonu",
    geographicSpan: "Kurtuba, İşbîliye ve Gırnata'dan Fas, Kayrevan, Tunus ve İskenderiye'ye",
    borderSummary:
      "Cebelitarık Boğazı'nın iki yakasında Endülüs Emevîleri ile Kuzey Afrika'da Fâtımîler, Murâbıtlar ve Muvahhidler Batı Akdeniz'in denizcilik ve ilim coğrafyasını şekillendirdi.",
    corridors: "Kurtuba–Fas geçidi, Batı Akdeniz limanları ve Mağrib–Kahire hac güzergâhı",
    dynastyIds: ["endulus", "fatimiler"],
    centuries: [],
    syncCentury: 10,
    syncDynastyId: "endulus",
  },
  {
    id: "seljuk-anatolia",
    plateCode: "LEVHA A-04",
    shortTitle: "11.–12. yy · Selçuklu",
    title: "Büyük Selçuklu İmparatorluğu ve Anadolu–İran Ekseni",
    eraSpan: "M. 1037–1194 · H. 429–590",
    image: seljukAnatoliaImg,
    alt: "11. ve 12. yüzyıl Büyük Selçuklu İmparatorluğu'nun Maveraünnehir'den İran ve Anadolu'ya uzanan sınırlarını gösteren tarihî atlas illüstrasyonu",
    geographicSpan: "Semerkand, Merv ve Nişabur'dan İsfahan, Bağdat, Halep ve Konya'ya",
    borderSummary:
      "1040 Dandanakan ile Horasan'da yükselen Selçuklu hakimiyeti, 1055'te Bağdat'a, 1071 Malazgirt sonrasında ise Anadolu'nun içlerine ve Ege kıyılarına kadar uzanan geniş bir coğrafyayı birleştirdi.",
    corridors: "Merv–İsfahan–Bağdat ekseni ve Anadolu kervansaray ticaret ağı",
    dynastyIds: ["selcuklular"],
    centuries: [11, 12],
    syncCentury: 11,
    syncDynastyId: "selcuklular",
  },
  {
    id: "ayyubid-mamluk",
    plateCode: "LEVHA A-05",
    shortTitle: "12.–15. yy · Eyyûbî & Memlük",
    title: "Eyyûbîler, Memlükler ve Doğu Akdeniz–Haremeyn Birliği",
    eraSpan: "M. 1171–1517 · H. 567–923",
    image: ayyubidMamlukImg,
    alt: "Eyyûbî ve Memlük dönemlerinde Mısır, Bilâdüşşam, Kudüs, Hicaz ve Yemen sınırlarını yansıtan tarihî atlas illüstrasyonu",
    geographicSpan: "Kahire ve İskenderiye'den Kudüs, Şam, Halep, Medine, Mekke ve Yemen'e",
    borderSummary:
      "Selahaddin Eyyûbî ile birleşen Mısır–Suriye–Hicaz hattı, Memlük Sultanlığı döneminde Doğu Akdeniz ile Kızıldeniz baharat yolunun ve Haremeyn'in koruyucu siyasal bloğu hâline geldi.",
    corridors: "Kahire–Şam posta hattı (Berîd), Kızıldeniz–Aden baharat rotası ve Hicaz hac yolu",
    dynastyIds: ["eyyubiler", "memlukler"],
    centuries: [13, 14],
    syncCentury: 13,
    syncDynastyId: "memlukler",
  },
  {
    id: "ottoman-timurid",
    plateCode: "LEVHA A-06",
    shortTitle: "15.–16. yy · Osmanlı Çağı",
    title: "Osmanlı Klasik Çağı ve Doğu İslam Dünyası",
    eraSpan: "M. 1400–1600 · H. 802–1009",
    image: ottomanTimuridImg,
    alt: "15. ve 16. yüzyıl Osmanlı İmparatorluğu'nun Rumeli, İstanbul, Anadolu, Şam, Mısır, Hicaz ve Mağrib sınırlarını gösteren tarihî atlas illüstrasyonu",
    geographicSpan: "Rumeli, İstanbul ve Anadolu'dan Şam, Bağdat, Kahire, Hicaz ve Mağrib'e",
    borderSummary:
      "1453 İstanbul'un Fethi ve 1516–1517 Mısır–Hicaz seferleriyle Osmanlı sınırları üç kıtaya yayıldı; Karadeniz, Doğu Akdeniz ve Kızıldeniz üzerinde bütünleşik bir imparatorluk haritası kuruldu.",
    corridors: "İstanbul–Edirne–Belgrad yolu, Anadolu–Hicaz surre hattı ve Akdeniz deniz yolları",
    dynastyIds: ["osmanlilar", "timurlular"],
    centuries: [15, 16],
    syncCentury: 16,
    syncDynastyId: "osmanlilar",
  },
];

export function resolveAtlasPlate(params: {
  mapMode: "century" | "dynasty";
  selectedCentury: AtlasCentury;
  selectedDynastyId: string;
}): AtlasPlate {
  if (params.mapMode === "dynasty") {
    const byDynasty = ATLAS_PLATES.find((p) => p.dynastyIds.includes(params.selectedDynastyId));
    if (byDynasty) return byDynasty;
  }
  const byCentury = ATLAS_PLATES.find((p) => p.centuries.includes(params.selectedCentury));
  return byCentury || ATLAS_PLATES[1];
}
