import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Layers,
  X,
} from "lucide-react";
import { DYNASTIES } from "../data/islamicHistory";
import { resolveAtlasPlate, type AtlasPlate } from "../data/atlasPlates";
import type { DynastyProfile, ResearchLens } from "../types/research";
import { DynastyAtlasIllustration } from "./DynastyAtlasIllustration";

type RegionId =
  | "endulus"
  | "magrib"
  | "balkanlar"
  | "anadolu"
  | "misir"
  | "biladussam"
  | "hicaz"
  | "yemen"
  | "irak"
  | "iran"
  | "horasan"
  | "maveraunnehir";

type CenturyNumber = 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16;
type MapMode = "century" | "dynasty";

interface HistoricalRegion {
  id: RegionId;
  name: string;
  classicalName: string;
  shortLabel: string;
  labelX: number;
  labelY: number;
  popoverPositionClass: string;
  path: string;
  historicalNote: string;
}

const HISTORICAL_REGIONS: HistoricalRegion[] = [
  {
    id: "endulus",
    name: "Endülüs (İber Yarımadası)",
    classicalName: "İklîmü'l-Endülüs",
    shortLabel: "Endülüs",
    labelX: 112,
    labelY: 164,
    popoverPositionClass: "sm:left-[3%] sm:top-[44%]",
    path: "M 64 134 L 154 126 L 168 156 L 146 194 L 88 196 L 60 172 Z",
    historicalNote:
      "711'de İslam coğrafyasına katıldı; Kurtuba, Tuleytula ve Gırnata üzerinden Batı Akdeniz'in ilim merkezi oldu.",
  },
  {
    id: "magrib",
    name: "Mağrib ve İfrîkıye",
    classicalName: "Bilâdü'l-Mağrib ve İfrîkıye",
    shortLabel: "Mağrib",
    labelX: 222,
    labelY: 266,
    popoverPositionClass: "sm:left-[10%] sm:bottom-[44%]",
    path: "M 70 218 L 194 206 L 278 206 L 326 248 L 352 256 L 348 352 L 210 356 L 72 328 Z",
    historicalNote:
      "Kayrevan, Fas ve Tanca merkezli Kuzey Afrika hattı; Akdeniz ile Sahra ticaret yollarını birbirine bağladı.",
  },
  {
    id: "balkanlar",
    name: "Balkanlar ve Rumeli",
    classicalName: "Eyâlet-i Rumeli",
    shortLabel: "Balkanlar",
    labelX: 356,
    labelY: 112,
    popoverPositionClass: "sm:left-[24%] sm:top-[32%]",
    path: "M 304 82 L 398 78 L 418 118 L 386 146 L 328 148 L 302 122 Z",
    historicalNote:
      "Osmanlı döneminde Edirne ve Saraybosna ekseninde vakıf şehirleri, köprüler ve medreselerle şekillendi.",
  },
  {
    id: "anadolu",
    name: "Anadolu",
    classicalName: "Diyâr-ı Rûm / Bilâdü'r-Rûm",
    shortLabel: "Anadolu",
    labelX: 454,
    labelY: 158,
    popoverPositionClass: "sm:left-[34%] sm:top-[42%]",
    path: "M 386 146 L 418 118 L 516 124 L 534 158 L 494 188 L 394 186 Z",
    historicalNote:
      "1071 Malazgirt sonrası Selçuklu kervansarayları ve Osmanlı külliyeleriyle Türk-İslam sentezinin ana yurdu oldu.",
  },
  {
    id: "misir",
    name: "Mısır",
    classicalName: "İklîm-i Mısır",
    shortLabel: "Mısır",
    labelX: 410,
    labelY: 298,
    popoverPositionClass: "sm:left-[29%] sm:bottom-[37%]",
    path: "M 352 256 L 456 254 L 470 354 L 348 352 Z",
    historicalNote:
      "Nil havzası ve Kahire; Fatımi, Eyyubi ve Memlük çağlarında el-Ezher ile İslam dünyasının kesintisiz ilim merkeziydi.",
  },
  {
    id: "biladussam",
    name: "Bilâdüşşam (Suriye ve Filistin)",
    classicalName: "Bilâdü'ş-Şâm",
    shortLabel: "Şam",
    labelX: 498,
    labelY: 222,
    popoverPositionClass: "sm:left-[39%] sm:bottom-[55%]",
    path: "M 456 254 L 472 188 L 528 188 L 534 252 L 486 264 Z",
    historicalNote:
      "Şam, Halep ve Kudüs ekseninde Emevi hilafetinin başkenti, Eyyubi ve Memlük dönemlerinin stratejik kalbi oldu.",
  },
  {
    id: "irak",
    name: "Irak (Mezopotamya)",
    classicalName: "Sevâd-ı Irak ve el-Cezîre",
    shortLabel: "Irak",
    labelX: 568,
    labelY: 222,
    popoverPositionClass: "sm:left-[47%] sm:bottom-[55%]",
    path: "M 528 188 L 534 158 L 598 170 L 614 248 L 552 262 L 534 252 Z",
    historicalNote:
      "Kûfe, Basra ve Bağdat ile erken dönem fıkıh meclisleri ve Beytü'l-Hikme bilim hareketinin ana sahnesiydi.",
  },
  {
    id: "hicaz",
    name: "Hicaz ve Arabistan",
    classicalName: "Hicaz ve Haremeyn",
    shortLabel: "Hicaz",
    labelX: 544,
    labelY: 320,
    popoverPositionClass: "sm:left-[44%] sm:bottom-[32%]",
    path: "M 486 264 L 552 262 L 614 248 L 656 322 L 626 376 L 526 374 L 476 312 Z",
    historicalNote:
      "Mekke ve Medine'yi barındıran Haremeyn coğrafyası; İslam'ın doğuş merkezi ve hac rotalarının kavşağıdır.",
  },
  {
    id: "yemen",
    name: "Yemen",
    classicalName: "Bilâdü'l-Yemen",
    shortLabel: "Yemen",
    labelX: 568,
    labelY: 398,
    popoverPositionClass: "sm:left-[47%] sm:bottom-[15%]",
    path: "M 526 374 L 626 376 L 610 418 L 536 416 Z",
    historicalNote:
      "Hint Okyanusu ve Kızıldeniz deniz ticaretinin güney kapısı; erken İslam fetihlerinden Eyyubilere kadar önemli bir vilayetti.",
  },
  {
    id: "iran",
    name: "İran (Fars ve İsfahan)",
    classicalName: "Irak-ı Acem ve Fars",
    shortLabel: "İran",
    labelX: 662,
    labelY: 228,
    popoverPositionClass: "sm:right-[4%] sm:bottom-[53%]",
    path: "M 598 170 L 664 148 L 722 184 L 724 276 L 642 284 L 614 248 Z",
    historicalNote:
      "Rey, İsfahan ve Şiraz merkezli zengin bürokrasi, astronomi, tıp ve dört eyvanlı medrese mimarisinin gelişim alanı.",
  },
  {
    id: "horasan",
    name: "Horasan ve Afganistan",
    classicalName: "İklîm-i Horasan",
    shortLabel: "Horasan",
    labelX: 760,
    labelY: 214,
    popoverPositionClass: "sm:right-[3%] sm:bottom-[56%]",
    path: "M 722 184 L 792 174 L 826 238 L 788 278 L 724 276 Z",
    historicalNote:
      "Nişabur, Merv, Belh ve Herat şehirleriyle hadis, kelam, tarih yazıcılığı ve Timurlu sanatının büyük havzasıydı.",
  },
  {
    id: "maveraunnehir",
    name: "Maveraünnehir (Orta Asya)",
    classicalName: "Mâverâünnehir",
    shortLabel: "Maveraünnehir",
    labelX: 768,
    labelY: 132,
    popoverPositionClass: "sm:right-[3%] sm:top-[36%]",
    path: "M 690 104 L 824 102 L 842 152 L 792 174 L 722 184 L 686 144 Z",
    historicalNote:
      "Buhara ve Semerkand; kâğıt üretimi, İmam Buhârî, İbn Sina ve Uluğ Bey Rasathanesi ile evrensel bilim mirası üretti.",
  },
];

const DYNASTY_REGIONS: Record<string, RegionId[]> = {
  rasidin: ["hicaz", "yemen", "biladussam", "irak", "misir", "iran"],
  emeviler: [
    "endulus",
    "magrib",
    "misir",
    "biladussam",
    "hicaz",
    "yemen",
    "irak",
    "iran",
    "horasan",
    "maveraunnehir",
  ],
  abbasiler: [
    "magrib",
    "misir",
    "biladussam",
    "hicaz",
    "yemen",
    "irak",
    "iran",
    "horasan",
    "maveraunnehir",
  ],
  endulus: ["endulus"],
  fatimiler: ["magrib", "misir", "biladussam", "hicaz"],
  selcuklular: ["anadolu", "biladussam", "irak", "iran", "horasan", "maveraunnehir"],
  eyyubiler: ["misir", "biladussam", "hicaz", "yemen", "irak"],
  memlukler: ["misir", "biladussam", "hicaz"],
  timurlular: ["irak", "iran", "horasan", "maveraunnehir"],
  osmanlilar: [
    "balkanlar",
    "anadolu",
    "biladussam",
    "irak",
    "misir",
    "hicaz",
    "yemen",
    "magrib",
  ],
};

interface DynastyMapPalette {
  fill: string;
  hoverFill: string;
  swatchClass: string;
  textClass: string;
}

const DYNASTY_PALETTE: Record<string, DynastyMapPalette> = {
  rasidin: {
    fill: "#7D5A2A",
    hoverFill: "#64461E",
    swatchClass: "bg-[#7D5A2A]",
    textClass: "text-[#7D5A2A]",
  },
  emeviler: {
    fill: "#8F4A27",
    hoverFill: "#73391C",
    swatchClass: "bg-[#8F4A27]",
    textClass: "text-[#8F4A27]",
  },
  abbasiler: {
    fill: "#1B3B6F",
    hoverFill: "#142D56",
    swatchClass: "bg-[#1B3B6F]",
    textClass: "text-[#1B3B6F]",
  },
  endulus: {
    fill: "#2F5E4E",
    hoverFill: "#23493C",
    swatchClass: "bg-[#2F5E4E]",
    textClass: "text-[#2F5E4E]",
  },
  fatimiler: {
    fill: "#5E3F6B",
    hoverFill: "#492F54",
    swatchClass: "bg-[#5E3F6B]",
    textClass: "text-[#5E3F6B]",
  },
  selcuklular: {
    fill: "#215A66",
    hoverFill: "#184650",
    swatchClass: "bg-[#215A66]",
    textClass: "text-[#215A66]",
  },
  eyyubiler: {
    fill: "#4E6842",
    hoverFill: "#3B5131",
    swatchClass: "bg-[#4E6842]",
    textClass: "text-[#4E6842]",
  },
  memlukler: {
    fill: "#7E3333",
    hoverFill: "#632525",
    swatchClass: "bg-[#7E3333]",
    textClass: "text-[#7E3333]",
  },
  timurlular: {
    fill: "#3C4B8C",
    hoverFill: "#2D396F",
    swatchClass: "bg-[#3C4B8C]",
    textClass: "text-[#3C4B8C]",
  },
  osmanlilar: {
    fill: "#1E4363",
    hoverFill: "#15324B",
    swatchClass: "bg-[#1E4363]",
    textClass: "text-[#1E4363]",
  },
};

const CAPITAL_COORDS: Record<string, { x: number; y: number }> = {
  Medine: { x: 522, y: 318 },
  Kûfe: { x: 562, y: 234 },
  Şam: { x: 498, y: 214 },
  Bağdat: { x: 574, y: 214 },
  Samarra: { x: 568, y: 196 },
  Kurtuba: { x: 112, y: 168 },
  Mehdiye: { x: 266, y: 218 },
  Kahire: { x: 422, y: 274 },
  Nişabur: { x: 734, y: 196 },
  Rey: { x: 654, y: 192 },
  İsfahan: { x: 662, y: 232 },
  Merv: { x: 762, y: 178 },
  Semerkand: { x: 780, y: 136 },
  Herat: { x: 774, y: 222 },
  Bursa: { x: 416, y: 146 },
  Edirne: { x: 386, y: 124 },
  İstanbul: { x: 410, y: 132 },
};

interface CenturySnapshot {
  century: CenturyNumber;
  label: string;
  shortLabel: string;
  miladiRange: string;
  hijriRange: string;
  eraTitle: string;
  summary: string;
  politicalShift: string;
  activeDynastyIds: string[];
  activeCapitals: string[];
  regionRulers: Partial<Record<RegionId, string>>;
}

const CENTURY_SNAPSHOTS: CenturySnapshot[] = [
  {
    century: 7,
    label: "7. Yüzyıl",
    shortLabel: "7. yy",
    miladiRange: "M. 601–700",
    hijriRange: "H. Ö. 22 – H. 81",
    eraTitle: "Asr-ı Saadet, Hulefa-yi Raşidin ve Emevi Kuruluşu",
    summary:
      "Medine İslam Devleti'nin teşekkülü, Hulefa-yi Raşidin fetihleriyle Suriye, Irak, Mısır ve İran'ın İslam yönetimine katılması ve 661'de Şam merkezli Emevi Hilafetinin başlaması.",
    politicalShift:
      "Siyasi ağırlık merkezi Medine ve Kûfe'den Şam'a taşınırken Kayrevan'ın kuruluşuyla Kuzey Afrika hattı açıldı.",
    activeDynastyIds: ["rasidin", "emeviler"],
    activeCapitals: ["Medine", "Kûfe", "Şam"],
    regionRulers: {
      hicaz: "rasidin",
      yemen: "rasidin",
      biladussam: "emeviler",
      irak: "emeviler",
      misir: "emeviler",
      iran: "emeviler",
      magrib: "emeviler",
      horasan: "emeviler",
    },
  },
  {
    century: 8,
    label: "8. Yüzyıl",
    shortLabel: "8. yy",
    miladiRange: "M. 701–800",
    hijriRange: "H. 82 – H. 184",
    eraTitle: "Endülüs, Maveraünnehir ve Bağdat'ın Doğuşu",
    summary:
      "711'de İber Yarımadası ve Orta Asya'nın İslam coğrafyasına katılması, 750 Abbasi İhtilali sonrası Bağdat'ın kurulması ve 756'da Kurtuba merkezli Endülüs Emevi Emirliğinin doğuşu.",
    politicalShift:
      "Tek merkezli Emevi imparatorluğu yerini Bağdat (Abbasi) ve Kurtuba (Endülüs) eksenli iki büyük siyasi kutba bıraktı.",
    activeDynastyIds: ["abbasiler", "endulus", "emeviler"],
    activeCapitals: ["Şam", "Bağdat", "Kurtuba"],
    regionRulers: {
      endulus: "endulus",
      magrib: "abbasiler",
      misir: "abbasiler",
      biladussam: "abbasiler",
      hicaz: "abbasiler",
      yemen: "abbasiler",
      irak: "abbasiler",
      iran: "abbasiler",
      horasan: "abbasiler",
      maveraunnehir: "abbasiler",
    },
  },
  {
    century: 9,
    label: "9. Yüzyıl",
    shortLabel: "9. yy",
    miladiRange: "M. 801–900",
    hijriRange: "H. 185 – H. 287",
    eraTitle: "Beytü'l-Hikme ve Klasik Bilim Çağı",
    summary:
      "Bağdat ve Samarra merkezli Abbasi himayesinde Beytü'l-Hikme tercüme hareketi, cebir, astronomi ve Kütüb-i Sitte hadis külliyatının tedvin edildiği altın ilim yüzyılı.",
    politicalShift:
      "Bağdat'tan Maveraünnehir'e uzanan Abbasi ilmî ağı ile Batı'da Kurtuba emirliği eşzamanlı olarak klasik kurumlarını olgunlaştırdı.",
    activeDynastyIds: ["abbasiler", "endulus"],
    activeCapitals: ["Bağdat", "Samarra", "Kurtuba"],
    regionRulers: {
      endulus: "endulus",
      magrib: "abbasiler",
      misir: "abbasiler",
      biladussam: "abbasiler",
      hicaz: "abbasiler",
      yemen: "abbasiler",
      irak: "abbasiler",
      iran: "abbasiler",
      horasan: "abbasiler",
      maveraunnehir: "abbasiler",
    },
  },
  {
    century: 10,
    label: "10. Yüzyıl",
    shortLabel: "10. yy",
    miladiRange: "M. 901–1000",
    hijriRange: "H. 288 – H. 390",
    eraTitle: "Üç Hilafet Çağı: Bağdat, Kurtuba ve Kahire",
    summary:
      "909'da Fatımilerin Mehdiye'de doğuşu, 929'da Kurtuba Hilafetinin ilanı ve 969'da Kahire ile el-Ezher'in kurulmasıyla İslam dünyasında çok merkezli büyük bir ilim rekabeti yaşandı.",
    politicalShift:
      "Mağrib, Mısır, Bilâdüşşam ve Hicaz Fatımi nüfuzuna geçerken Endülüs Kurtuba'da, Abbasiler ise Bağdat ve Doğu İslam'da varlığını sürdürdü.",
    activeDynastyIds: ["abbasiler", "fatimiler", "endulus"],
    activeCapitals: ["Kurtuba", "Mehdiye", "Kahire", "Bağdat"],
    regionRulers: {
      endulus: "endulus",
      magrib: "fatimiler",
      misir: "fatimiler",
      biladussam: "fatimiler",
      hicaz: "fatimiler",
      yemen: "abbasiler",
      irak: "abbasiler",
      iran: "abbasiler",
      horasan: "abbasiler",
      maveraunnehir: "abbasiler",
    },
  },
  {
    century: 11,
    label: "11. Yüzyıl",
    shortLabel: "11. yy",
    miladiRange: "M. 1001–1100",
    hijriRange: "H. 391 – H. 493",
    eraTitle: "Büyük Selçuklular, Nizamiyeler ve Malazgirt",
    summary:
      "Horasan'dan yükselen Büyük Selçukluların 1055'te Bağdat'a girmesi, Nizamiye Medreselerinin kurulması ve 1071 Malazgirt Zaferiyle Anadolu'nun Türk-İslam yurduna dönüşmesi.",
    politicalShift:
      "Anadolu ilk kez İslam siyasi haritasına kalıcı biçimde katılırken İran, Irak ve Horasan Selçuklu merkezli yeni düzende birleşti.",
    activeDynastyIds: ["selcuklular", "fatimiler", "endulus"],
    activeCapitals: ["Nişabur", "İsfahan", "Bağdat", "Kahire"],
    regionRulers: {
      endulus: "endulus",
      magrib: "fatimiler",
      misir: "fatimiler",
      hicaz: "fatimiler",
      anadolu: "selcuklular",
      biladussam: "selcuklular",
      irak: "selcuklular",
      iran: "selcuklular",
      horasan: "selcuklular",
      maveraunnehir: "selcuklular",
    },
  },
  {
    century: 12,
    label: "12. Yüzyıl",
    shortLabel: "12. yy",
    miladiRange: "M. 1101–1200",
    hijriRange: "H. 494 – H. 596",
    eraTitle: "Eyyubi Birliği ve Kudüs'ün Yeniden Fethi",
    summary:
      "Selahaddin Eyyubi'nin 1171'de Mısır'da Fatımi idaresine son verip Şam-Kahire birliğini kurması ve 1187 Hıttin Zaferiyle Kudüs'ü yeniden İslam yönetimine alması.",
    politicalShift:
      "Doğu Akdeniz'de Eyyubi birliği kurulurken Anadolu, İran ve Horasan'da Selçuklu mirası, Bağdat'ta ise Abbasi hilafeti varlığını korudu.",
    activeDynastyIds: ["eyyubiler", "selcuklular", "abbasiler"],
    activeCapitals: ["Kahire", "Şam", "Merv", "Bağdat"],
    regionRulers: {
      anadolu: "selcuklular",
      iran: "selcuklular",
      horasan: "selcuklular",
      maveraunnehir: "selcuklular",
      misir: "eyyubiler",
      biladussam: "eyyubiler",
      hicaz: "eyyubiler",
      yemen: "eyyubiler",
      irak: "abbasiler",
    },
  },
  {
    century: 13,
    label: "13. Yüzyıl",
    shortLabel: "13. yy",
    miladiRange: "M. 1201–1300",
    hijriRange: "H. 597 – H. 699",
    eraTitle: "Bağdat'ın Düşüşü, Ayn Calut ve Memlük Kalkanı",
    summary:
      "1258 Moğol istilasıyla Bağdat Abbasi Hilafetinin son bulması, 1260'ta Memlüklerin Ayn Calut'ta Moğolları durdurması ve 1299'da Anadolu'da Osmanlı Beyliğinin doğuşu.",
    politicalShift:
      "İslam dünyasının ilmi ve siyasi ağırlık merkezi Bağdat'tan Kahire ve Şam'a kayarken Batı Anadolu'da yeni bir uç beyliği sahneye çıktı.",
    activeDynastyIds: ["memlukler", "abbasiler", "eyyubiler", "osmanlilar"],
    activeCapitals: ["Kahire", "Bağdat", "Bursa"],
    regionRulers: {
      misir: "memlukler",
      biladussam: "memlukler",
      hicaz: "memlukler",
      irak: "abbasiler",
      yemen: "eyyubiler",
      anadolu: "osmanlilar",
    },
  },
  {
    century: 14,
    label: "14. Yüzyıl",
    shortLabel: "14. yy",
    miladiRange: "M. 1301–1400",
    hijriRange: "H. 700 – H. 802",
    eraTitle: "Memlük İlmi Altın Çağı, Rumeli ve Emir Timur",
    summary:
      "Kahire'de İbn Haldun ve ansiklopedik tarihçiliğin yükselişi, Osmanlıların 1361'de Edirne'yi fethederek Balkanlar'a yerleşmesi ve 1370'te Semerkand merkezli Timurlu Devletinin kuruluşu.",
    politicalShift:
      "Balkanlar ilk kez İslam siyasi haritasına girerken Maveraünnehir, Horasan ve İran'da Timurlu egemenliği kuruldu.",
    activeDynastyIds: ["osmanlilar", "memlukler", "timurlular"],
    activeCapitals: ["Bursa", "Edirne", "Kahire", "Semerkand"],
    regionRulers: {
      balkanlar: "osmanlilar",
      anadolu: "osmanlilar",
      misir: "memlukler",
      biladussam: "memlukler",
      hicaz: "memlukler",
      irak: "timurlular",
      iran: "timurlular",
      horasan: "timurlular",
      maveraunnehir: "timurlular",
    },
  },
  {
    century: 15,
    label: "15. Yüzyıl",
    shortLabel: "15. yy",
    miladiRange: "M. 1401–1500",
    hijriRange: "H. 803 – H. 905",
    eraTitle: "İstanbul'un Fethi ve Semerkand Rönesansı",
    summary:
      "Semerkand'da Uluğ Bey Rasathanesi ve Herat sanat ekolünün zirveye çıkması; 1453'te Fatih Sultan Mehmed'in İstanbul'u fethiyle Osmanlı'nın cihan imparatorluğuna dönüşmesi.",
    politicalShift:
      "İstanbul, Semerkand ve Kahire; erken modern İslam dünyasının üç büyük ilim, hukuk ve mimari payitahtı olarak yükseldi.",
    activeDynastyIds: ["osmanlilar", "timurlular", "memlukler"],
    activeCapitals: ["İstanbul", "Edirne", "Semerkand", "Herat", "Kahire"],
    regionRulers: {
      balkanlar: "osmanlilar",
      anadolu: "osmanlilar",
      misir: "memlukler",
      biladussam: "memlukler",
      hicaz: "memlukler",
      iran: "timurlular",
      horasan: "timurlular",
      maveraunnehir: "timurlular",
    },
  },
  {
    century: 16,
    label: "16. Yüzyıl",
    shortLabel: "16. yy",
    miladiRange: "M. 1501–1600",
    hijriRange: "H. 906 – H. 1009",
    eraTitle: "Osmanlı'nın Üç Kıta ve Haremeyn Çağı",
    summary:
      "1516–1517 Mercidabık ve Ridaniye seferleriyle Bilâdüşşam, Mısır ve Hicaz'ın, ardından Irak, Yemen ve Kuzey Afrika'nın İstanbul merkezli Osmanlı çatısında birleşmesi.",
    politicalShift:
      "Balkanlar'dan Yemen'e, Mağrib'den Bağdat'a kadar Akdeniz ve Kızıldeniz havzası tek bir merkezi imparatorluk idaresinde toplandı.",
    activeDynastyIds: ["osmanlilar"],
    activeCapitals: ["İstanbul"],
    regionRulers: {
      balkanlar: "osmanlilar",
      anadolu: "osmanlilar",
      biladussam: "osmanlilar",
      misir: "osmanlilar",
      hicaz: "osmanlilar",
      irak: "osmanlilar",
      yemen: "osmanlilar",
      magrib: "osmanlilar",
    },
  },
];

interface HistoricalMapEvent {
  id: string;
  century: CenturyNumber;
  yearMiladi: string;
  yearHijri: string;
  title: string;
  location: string;
  regionId: RegionId;
  x: number;
  y: number;
  popoverPositionClass: string;
  summary: string;
}

const HISTORICAL_MAP_EVENTS: HistoricalMapEvent[] = [
  {
    id: "map-evt-622",
    century: 7,
    yearMiladi: "M. 622",
    yearHijri: "H. 1",
    title: "Medine'ye Hicret ve Medine Vesikası",
    location: "Medine",
    regionId: "hicaz",
    x: 514,
    y: 334,
    popoverPositionClass: "sm:left-[42%] sm:bottom-[30%]",
    summary:
      "İslam toplumunun Medine'de bağımsız siyasi birlik kurması ve Hicrî takvimin başlangıcı.",
  },
  {
    id: "map-evt-630",
    century: 7,
    yearMiladi: "M. 630",
    yearHijri: "H. 8",
    title: "Mekke'nin Fethi",
    location: "Mekke",
    regionId: "hicaz",
    x: 536,
    y: 356,
    popoverPositionClass: "sm:left-[44%] sm:bottom-[25%]",
    summary:
      "Genel af ilanı ve Kâbe'nin putlardan arındırılmasıyla Hicaz'da İslam hakimiyetinin kesinleşmesi.",
  },
  {
    id: "map-evt-636",
    century: 7,
    yearMiladi: "M. 636",
    yearHijri: "H. 15",
    title: "Yermük ve Kadisiye Muharebeleri",
    location: "Suriye / Irak",
    regionId: "irak",
    x: 538,
    y: 242,
    popoverPositionClass: "sm:left-[44%] sm:bottom-[50%]",
    summary:
      "Hz. Ömer döneminde Bilâdüşşam ve Irak coğrafyalarının İslam yönetimine katılması.",
  },
  {
    id: "map-evt-691",
    century: 7,
    yearMiladi: "M. 691",
    yearHijri: "H. 72",
    title: "Kubbetü's-Sahra ve İlk İslam Sikkesi",
    location: "Kudüs",
    regionId: "biladussam",
    x: 478,
    y: 244,
    popoverPositionClass: "sm:left-[38%] sm:bottom-[50%]",
    summary:
      "Abdülmelik b. Mervan döneminde mimari, mali ve idari kurumsallaşmanın simgesi.",
  },
  {
    id: "map-evt-711",
    century: 8,
    yearMiladi: "M. 711",
    yearHijri: "H. 92",
    title: "Endülüs'ün Fethi",
    location: "Cebelitarık / İberya",
    regionId: "endulus",
    x: 92,
    y: 184,
    popoverPositionClass: "sm:left-[3%] sm:top-[46%]",
    summary:
      "Tarık b. Ziyad ve Musa b. Nusayr komutasındaki birliklerin İber Yarımadası'na geçmesi.",
  },
  {
    id: "map-evt-750",
    century: 8,
    yearMiladi: "M. 750",
    yearHijri: "H. 132",
    title: "Abbasi İhtilali",
    location: "Horasan / Merv",
    regionId: "horasan",
    x: 754,
    y: 240,
    popoverPositionClass: "sm:right-[3%] sm:bottom-[50%]",
    summary:
      "Horasan merkezli hareketle Emevi döneminin kapanması ve Abbasi Hilafetinin başlaması.",
  },
  {
    id: "map-evt-762",
    century: 8,
    yearMiladi: "M. 762",
    yearHijri: "H. 145",
    title: "Bağdat'ın (Medînetü's-Selâm) Kuruluşu",
    location: "Bağdat",
    regionId: "irak",
    x: 582,
    y: 204,
    popoverPositionClass: "sm:left-[48%] sm:bottom-[56%]",
    summary:
      "Halife el-Mansur'un Dicle kıyısında dairesel planlı yeni hilafet başkentini inşa etmesi.",
  },
  {
    id: "map-evt-830",
    century: 9,
    yearMiladi: "M. 830",
    yearHijri: "H. 215",
    title: "Beytü'l-Hikme'nin Kurumsallaşması",
    location: "Bağdat",
    regionId: "irak",
    x: 580,
    y: 238,
    popoverPositionClass: "sm:left-[48%] sm:bottom-[50%]",
    summary:
      "Halife Me'mun döneminde tercüme, astronomi ve yüksek bilim araştırmalarının merkezi haline gelmesi.",
  },
  {
    id: "map-evt-846",
    century: 9,
    yearMiladi: "M. 846",
    yearHijri: "H. 232",
    title: "Sahîh-i Buhârî'nin Tedvini",
    location: "Buhara / Semerkand",
    regionId: "maveraunnehir",
    x: 760,
    y: 146,
    popoverPositionClass: "sm:right-[3%] sm:top-[38%]",
    summary:
      "İmam Buhârî'nin on altı yıllık titiz isnad ve metin tenkidiyle el-Câmiu's-Sahîh'i tamamlaması.",
  },
  {
    id: "map-evt-929",
    century: 10,
    yearMiladi: "M. 929",
    yearHijri: "H. 316",
    title: "Kurtuba Hilafetinin İlanı",
    location: "Kurtuba",
    regionId: "endulus",
    x: 118,
    y: 150,
    popoverPositionClass: "sm:left-[3%] sm:top-[40%]",
    summary:
      "III. Abdurrahman ile Endülüs'ün Batı Akdeniz'in en güçlü siyasi ve ilmi merkezine dönüşmesi.",
  },
  {
    id: "map-evt-970",
    century: 10,
    yearMiladi: "M. 970",
    yearHijri: "H. 359",
    title: "Kahire ve el-Ezher'in Kuruluşu",
    location: "Kahire",
    regionId: "misir",
    x: 416,
    y: 288,
    popoverPositionClass: "sm:left-[30%] sm:bottom-[39%]",
    summary:
      "Fatımiler tarafından Kahire şehrinin ve kesintisiz yükseköğretim kurumu el-Ezher'in tesisi.",
  },
  {
    id: "map-evt-1067",
    century: 11,
    yearMiladi: "M. 1067",
    yearHijri: "H. 459",
    title: "Nizamiye Medreselerinin Açılışı",
    location: "Bağdat / İsfahan",
    regionId: "iran",
    x: 682,
    y: 204,
    popoverPositionClass: "sm:right-[5%] sm:bottom-[56%]",
    summary:
      "Vezir Nizamülmülk'ün burslu ve vakıf destekli kurumsal medrese ağını başlatması.",
  },
  {
    id: "map-evt-1071",
    century: 11,
    yearMiladi: "M. 1071",
    yearHijri: "H. 463",
    title: "Malazgirt Meydan Muharebesi",
    location: "Malazgirt, Anadolu",
    regionId: "anadolu",
    x: 506,
    y: 156,
    popoverPositionClass: "sm:left-[40%] sm:top-[42%]",
    summary:
      "Sultan Alparslan'ın zaferiyle Anadolu'da kalıcı Türk-İslam yerleşiminin ve mimarisinin başlaması.",
  },
  {
    id: "map-evt-1171",
    century: 12,
    yearMiladi: "M. 1171",
    yearHijri: "H. 567",
    title: "Eyyubi Devletinin Kuruluşu",
    location: "Kahire",
    regionId: "misir",
    x: 416,
    y: 292,
    popoverPositionClass: "sm:left-[30%] sm:bottom-[38%]",
    summary:
      "Selahaddin Eyyubi'nin Mısır'da Fatımi idaresini sona erdirerek Mısır-Suriye birliğini kurması.",
  },
  {
    id: "map-evt-1187",
    century: 12,
    yearMiladi: "M. 1187",
    yearHijri: "H. 583",
    title: "Hıttin Zaferi ve Kudüs'ün Fethi",
    location: "Hıttin / Kudüs",
    regionId: "biladussam",
    x: 478,
    y: 242,
    popoverPositionClass: "sm:left-[38%] sm:bottom-[50%]",
    summary:
      "Selahaddin Eyyubi'nin Haçlı ordusunu yenerek 88 yıl sonra Kudüs'ü yeniden İslam idaresine alması.",
  },
  {
    id: "map-evt-1258",
    century: 13,
    yearMiladi: "M. 1258",
    yearHijri: "H. 656",
    title: "Bağdat'ın Düşüşü",
    location: "Bağdat",
    regionId: "irak",
    x: 580,
    y: 234,
    popoverPositionClass: "sm:left-[48%] sm:bottom-[51%]",
    summary:
      "Moğol istilasıyla Bağdat Abbasi Hilafetinin sona ermesi ve ilmi ağırlık merkezinin kayması.",
  },
  {
    id: "map-evt-1260",
    century: 13,
    yearMiladi: "M. 1260",
    yearHijri: "H. 658",
    title: "Ayn Calut Direnişi",
    location: "Filistin",
    regionId: "biladussam",
    x: 476,
    y: 244,
    popoverPositionClass: "sm:left-[38%] sm:bottom-[50%]",
    summary:
      "Memlük ordusunun Moğol ilerleyişini durdurarak Suriye ve Mısır'ı koruma altına alması.",
  },
  {
    id: "map-evt-1299",
    century: 13,
    yearMiladi: "M. 1299",
    yearHijri: "H. 699",
    title: "Osmanlı Beyliğinin Kuruluşu",
    location: "Söğüt / Bursa",
    regionId: "anadolu",
    x: 422,
    y: 158,
    popoverPositionClass: "sm:left-[32%] sm:top-[40%]",
    summary:
      "Osman Gazi öncülüğünde Marmara havzasında üç kıtaya yayılacak imparatorluğun temellerinin atılması.",
  },
  {
    id: "map-evt-1361",
    century: 14,
    yearMiladi: "M. 1361",
    yearHijri: "H. 762",
    title: "Edirne'nin Fethi ve Rumeli'ye Yerleşim",
    location: "Edirne",
    regionId: "balkanlar",
    x: 374,
    y: 120,
    popoverPositionClass: "sm:left-[26%] sm:top-[35%]",
    summary:
      "I. Murad döneminde Edirne'nin fethedilerek Balkanlar'da kalıcı Osmanlı idaresinin kurulması.",
  },
  {
    id: "map-evt-1370",
    century: 14,
    yearMiladi: "M. 1370",
    yearHijri: "H. 771",
    title: "Timurlu Devletinin Kuruluşu",
    location: "Semerkand",
    regionId: "maveraunnehir",
    x: 782,
    y: 152,
    popoverPositionClass: "sm:right-[3%] sm:top-[38%]",
    summary:
      "Emir Timur'un Maveraünnehir'de hakimiyeti kurarak Semerkand'ı yeniden imar etmesi.",
  },
  {
    id: "map-evt-1420",
    century: 15,
    yearMiladi: "M. 1420",
    yearHijri: "H. 823",
    title: "Semerkand Medresesi ve Uluğ Bey Rasathanesi",
    location: "Semerkand",
    regionId: "maveraunnehir",
    x: 784,
    y: 150,
    popoverPositionClass: "sm:right-[3%] sm:top-[38%]",
    summary:
      "Timurlu Rönesansı'nın zirvesinde Zîc-i Uluğ Bey'in hazırlanması ve Ali Kuşçu ekolünün yetişmesi.",
  },
  {
    id: "map-evt-1453",
    century: 15,
    yearMiladi: "M. 1453",
    yearHijri: "H. 857",
    title: "İstanbul'un Fethi",
    location: "İstanbul",
    regionId: "balkanlar",
    x: 406,
    y: 144,
    popoverPositionClass: "sm:left-[30%] sm:top-[38%]",
    summary:
      "Fatih Sultan Mehmed'in İstanbul'u fethi ve Sahn-ı Seman medreseleriyle yeni bir ilim payitahtı kurması.",
  },
  {
    id: "map-evt-1517",
    century: 16,
    yearMiladi: "M. 1517",
    yearHijri: "H. 923",
    title: "Ridaniye Seferi ve Haremeyn Himayesi",
    location: "Kahire / Hicaz",
    regionId: "misir",
    x: 424,
    y: 282,
    popoverPositionClass: "sm:left-[31%] sm:bottom-[40%]",
    summary:
      "Yavuz Sultan Selim'in Mısır ve Hicaz'ı Osmanlı yönetimine katarak Hâdimü'l-Haremeyn unvanını alması.",
  },
  {
    id: "map-evt-1557",
    century: 16,
    yearMiladi: "M. 1557",
    yearHijri: "H. 964",
    title: "Süleymaniye Külliyesinin Açılışı",
    location: "İstanbul",
    regionId: "anadolu",
    x: 422,
    y: 146,
    popoverPositionClass: "sm:left-[31%] sm:top-[39%]",
    summary:
      "Mimar Sinan'ın başyapıtı Süleymaniye Külliyesi ve medreseleriyle klasik Osmanlı mimarisinin zirveye ulaşması.",
  },
];

interface DynastyTerritoryMapProps {
  selectedDynastyId: string;
  dynastyFocusNonce?: number;
  onSelectDynasty: (dynastyId: string) => void;
  onLaunchResearch: (query: string, era?: string, lens?: ResearchLens) => void;
}

export function DynastyTerritoryMap({
  selectedDynastyId,
  dynastyFocusNonce = 0,
  onSelectDynasty,
  onLaunchResearch,
}: DynastyTerritoryMapProps) {
  const [mapMode, setMapMode] = useState<MapMode>("century");
  const [selectedCentury, setSelectedCentury] = useState<CenturyNumber>(10);
  const [showEvents, setShowEvents] = useState<boolean>(true);
  const [inspectedRegionId, setInspectedRegionId] = useState<RegionId | null>(null);
  const [hoveredRegionId, setHoveredRegionId] = useState<RegionId | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [hoveredEventId, setHoveredEventId] = useState<string | null>(null);

  // Switch to single-dynasty view whenever user clicks "Haritada Gör" in catalog below
  useEffect(() => {
    if (dynastyFocusNonce > 0) {
      setMapMode("dynasty");
      setInspectedRegionId(null);
      setSelectedEventId(null);
    }
  }, [dynastyFocusNonce]);

  const dynastyById = useMemo(
    () => new Map<string, DynastyProfile>(DYNASTIES.map((d) => [d.id, d])),
    []
  );

  const selectedDynasty: DynastyProfile =
    dynastyById.get(selectedDynastyId) || DYNASTIES[2];

  const activeCenturySnapshot: CenturySnapshot =
    CENTURY_SNAPSHOTS.find((c) => c.century === selectedCentury) || CENTURY_SNAPSHOTS[3];

  const activeCenturyDynasties = useMemo(
    () =>
      activeCenturySnapshot.activeDynastyIds
        .map((id) => dynastyById.get(id))
        .filter((d): d is DynastyProfile => Boolean(d)),
    [activeCenturySnapshot.activeDynastyIds, dynastyById]
  );

  // Compute ruling dynasty per region based on current mode
  const regionRulerMap = useMemo(() => {
    const map = new Map<RegionId, DynastyProfile>();
    if (mapMode === "century") {
      for (const [regionId, dynId] of Object.entries(activeCenturySnapshot.regionRulers)) {
        const dyn = dynId ? dynastyById.get(dynId) : undefined;
        if (dyn) {
          map.set(regionId as RegionId, dyn);
        }
      }
    } else {
      const regions = DYNASTY_REGIONS[selectedDynasty.id] || [];
      for (const regionId of regions) {
        map.set(regionId, selectedDynasty);
      }
    }
    return map;
  }, [mapMode, activeCenturySnapshot, dynastyById, selectedDynasty]);

  const activeRegions = useMemo(
    () => HISTORICAL_REGIONS.filter((r) => regionRulerMap.has(r.id)),
    [regionRulerMap]
  );

  const activeCapitals = useMemo(
    () =>
      mapMode === "century"
        ? activeCenturySnapshot.activeCapitals
        : selectedDynasty.capitals,
    [mapMode, activeCenturySnapshot.activeCapitals, selectedDynasty.capitals]
  );

  const visibleEvents = useMemo(() => {
    if (!showEvents) return [];
    return HISTORICAL_MAP_EVENTS.filter((evt) => evt.century === selectedCentury);
  }, [showEvents, selectedCentury]);

  const hoveredRegion = useMemo(
    () => HISTORICAL_REGIONS.find((r) => r.id === hoveredRegionId) || null,
    [hoveredRegionId]
  );

  const inspectedRegion = useMemo(
    () => HISTORICAL_REGIONS.find((r) => r.id === (inspectedRegionId || hoveredRegionId)) || null,
    [inspectedRegionId, hoveredRegionId]
  );

  const clickedRegion = useMemo(
    () => HISTORICAL_REGIONS.find((r) => r.id === inspectedRegionId) || null,
    [inspectedRegionId]
  );

  const selectedEvent = useMemo(
    () => visibleEvents.find((evt) => evt.id === selectedEventId) || null,
    [visibleEvents, selectedEventId]
  );

  const rulersOfInspectedRegion = useMemo(() => {
    if (!inspectedRegion) return [];
    return DYNASTIES.filter((dyn) => (DYNASTY_REGIONS[dyn.id] || []).includes(inspectedRegion.id));
  }, [inspectedRegion]);

  const rulersOfClickedRegion = useMemo(() => {
    if (!clickedRegion) return [];
    return DYNASTIES.filter((dyn) => (DYNASTY_REGIONS[dyn.id] || []).includes(clickedRegion.id));
  }, [clickedRegion]);

  useEffect(() => {
    if (!inspectedRegionId && !selectedEventId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setInspectedRegionId(null);
        setSelectedEventId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [inspectedRegionId, selectedEventId]);

  const handleSelectCentury = (nextCentury: CenturyNumber) => {
    setSelectedCentury(nextCentury);
    setSelectedEventId(null);
    setMapMode("century");
  };

  const handleFocusDynasty = (dynastyId: string) => {
    onSelectDynasty(dynastyId);
    setMapMode("dynasty");
    setInspectedRegionId(null);
    setSelectedEventId(null);
  };

  const activeAtlasPlate = useMemo(
    () =>
      resolveAtlasPlate({
        mapMode,
        selectedCentury,
        selectedDynastyId: selectedDynasty.id,
      }),
    [mapMode, selectedCentury, selectedDynasty.id]
  );

  const handleSelectAtlasPlate = (plate: AtlasPlate) => {
    if (plate.centuries.length === 0 || mapMode === "dynasty") {
      handleFocusDynasty(plate.syncDynastyId);
    } else {
      handleSelectCentury(plate.syncCentury);
    }
  };

  const clickedRegionRuler = clickedRegion ? regionRulerMap.get(clickedRegion.id) || null : null;
  const inspectedRegionRuler = inspectedRegion
    ? regionRulerMap.get(inspectedRegion.id) || null
    : null;

  return (
    <section>
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
        <div>
          <p className="font-mono text-xs text-stone-500 tracking-wider mb-1">
            01. DİNAMİK ZAMAN VE HANEDAN COĞRAFYASI
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#1A1918]">
            Hanedan Hakimiyet Alanları Haritası
          </h2>
        </div>

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label="Harita görünüm modu"
          className="inline-flex p-1 bg-[#F3F1EC] border border-stone-200/90 self-start lg:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mapMode === "century"}
            onClick={() => {
              setMapMode("century");
              setSelectedEventId(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mapMode === "century"
                ? "bg-[#1B3B6F] text-white"
                : "text-stone-700 hover:bg-white hover:text-[#1A1918]"
            }`}
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Yüzyıl Kaydırıcısı</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mapMode === "dynasty"}
            onClick={() => {
              setMapMode("dynasty");
              setSelectedEventId(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mapMode === "dynasty"
                ? "bg-[#1B3B6F] text-white"
                : "text-stone-700 hover:bg-white hover:text-[#1A1918]"
            }`}
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hanedan Filtresi</span>
          </button>
        </div>
      </div>

      {/* Dynamic Century Slider & Filter Control Panel */}
      <div className="mb-4 bg-white border border-stone-200 p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-stone-200/80">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-mono text-xs uppercase tracking-wider text-[#1B3B6F] font-semibold tabular-nums">
              {activeCenturySnapshot.label}
            </span>
            <span className="font-mono text-xs text-stone-500 tabular-nums">
              {activeCenturySnapshot.hijriRange} · {activeCenturySnapshot.miladiRange}
            </span>
            <span className="text-xs text-stone-700 font-medium hidden sm:inline">
              — {activeCenturySnapshot.eraTitle}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Quick Century Dropdown Filter */}
            <label htmlFor="century-select-filter" className="sr-only">
              Yüzyıl filtresi seçin
            </label>
            <select
              id="century-select-filter"
              value={selectedCentury}
              onChange={(e) => handleSelectCentury(Number(e.target.value) as CenturyNumber)}
              className="bg-[#FAF9F6] border border-stone-300 px-2.5 py-1 text-xs font-mono text-[#1A1918] focus:border-[#1B3B6F] cursor-pointer tabular-nums"
            >
              {CENTURY_SNAPSHOTS.map((snap) => (
                <option key={snap.century} value={snap.century}>
                  {snap.label} ({snap.miladiRange})
                </option>
              ))}
            </select>

            {/* Historical Events Layer Toggle */}
            <button
              type="button"
              aria-pressed={showEvents}
              onClick={() => {
                setShowEvents((prev) => !prev);
                setSelectedEventId(null);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                showEvents
                  ? "bg-[#8C2D19] text-white border-[#8C2D19]"
                  : "bg-[#FAF9F6] text-stone-600 border-stone-300 hover:border-stone-500"
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                {showEvents ? `Olaylar (${visibleEvents.length})` : "Olaylar Kapalı"}
              </span>
            </button>
          </div>
        </div>

        {/* Interactive Range Slider + Prev/Next Buttons */}
        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            disabled={selectedCentury <= 7}
            onClick={() =>
              handleSelectCentury(Math.max(7, selectedCentury - 1) as CenturyNumber)
            }
            aria-label="Önceki yüzyıl"
            className="p-1.5 border border-stone-300 bg-[#FAF9F6] text-stone-700 hover:border-[#1B3B6F] hover:text-[#1B3B6F] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex-1">
            <label htmlFor="century-range-slider" className="sr-only">
              Yüzyıl zaman kaydırıcısı (7. yüzyıldan 16. yüzyıla)
            </label>
            <input
              id="century-range-slider"
              type="range"
              min={7}
              max={16}
              step={1}
              value={selectedCentury}
              onChange={(e) => handleSelectCentury(Number(e.target.value) as CenturyNumber)}
              className="w-full h-1.5 bg-stone-200 accent-[#1B3B6F] cursor-pointer"
            />
            <div className="mt-2 grid grid-cols-5 sm:grid-cols-10 gap-1">
              {CENTURY_SNAPSHOTS.map((snap) => {
                const isCurrent = snap.century === selectedCentury;
                return (
                  <button
                    key={snap.century}
                    type="button"
                    onClick={() => handleSelectCentury(snap.century)}
                    aria-pressed={isCurrent && mapMode === "century"}
                    className={`py-1 text-[11px] font-mono tabular-nums transition-colors cursor-pointer text-center ${
                      isCurrent && mapMode === "century"
                        ? "bg-[#1B3B6F] text-white font-semibold"
                        : isCurrent
                          ? "bg-stone-200 text-[#1A1918] font-semibold"
                          : "text-stone-600 hover:bg-[#F3F1EC] hover:text-[#1A1918]"
                    }`}
                  >
                    {snap.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={selectedCentury >= 16}
            onClick={() =>
              handleSelectCentury(Math.min(16, selectedCentury + 1) as CenturyNumber)
            }
            aria-label="Sonraki yüzyıl"
            className="p-1.5 border border-stone-300 bg-[#FAF9F6] text-stone-700 hover:border-[#1B3B6F] hover:text-[#1B3B6F] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Dynasty Filter Bar (always accessible to focus a specific dynasty) */}
        <div className="mt-4 pt-3.5 border-t border-stone-200/80">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-stone-500 mr-1.5">
              {mapMode === "century" ? "Hanedana Odaklan:" : "Seçili Hanedan:"}
            </span>
            {DYNASTIES.map((dyn) => {
              const isSelected = mapMode === "dynasty" && dyn.id === selectedDynasty.id;
              const isActiveInCentury =
                mapMode === "century" && activeCenturySnapshot.activeDynastyIds.includes(dyn.id);
              const palette = DYNASTY_PALETTE[dyn.id];

              return (
                <button
                  key={dyn.id}
                  type="button"
                  onClick={() => handleFocusDynasty(dyn.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    isSelected
                      ? "bg-[#1B3B6F] text-white border-[#1B3B6F]"
                      : isActiveInCentury
                        ? "bg-[#FAF9F6] text-[#1A1918] border-stone-400 hover:border-[#1B3B6F]"
                        : "bg-[#F3F1EC] text-stone-600 border-transparent hover:bg-stone-200/70 hover:text-[#1A1918]"
                  }`}
                >
                  {isActiveInCentury && palette && (
                    <span
                      className={`inline-block w-2 h-2 ${palette.swatchClass}`}
                      aria-hidden="true"
                    />
                  )}
                  <span>{dyn.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Interactive SVG Territorial Map */}
        <div className="lg:col-span-8 bg-[#F4F1EA] border border-stone-200 p-4 sm:p-6 flex flex-col justify-between">
          <div>
            {/* Dynamic Map Legend Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-stone-300/70 text-xs">
              <div className="font-mono text-stone-700 tabular-nums">
                {mapMode === "century" ? (
                  <>
                    <span className="font-semibold text-[#1B3B6F]">
                      {activeCenturySnapshot.label} Siyasi Haritası
                    </span>
                    <span className="text-stone-400 mx-2">·</span>
                    <span>{activeCenturySnapshot.miladiRange}</span>
                  </>
                ) : (
                  <>
                    <span className="font-semibold text-[#1B3B6F]">{selectedDynasty.name}</span>
                    <span className="text-stone-400 mx-2">·</span>
                    <span>
                      {selectedDynasty.spanHijri} / M. {selectedDynasty.spanMiladi}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3.5 text-[11px] text-stone-600">
                {mapMode === "century" ? (
                  activeCenturyDynasties.map((dyn) => {
                    const palette = DYNASTY_PALETTE[dyn.id];
                    return (
                      <button
                        key={dyn.id}
                        type="button"
                        onClick={() => handleFocusDynasty(dyn.id)}
                        className="inline-flex items-center gap-1.5 hover:text-[#1B3B6F] transition-colors cursor-pointer"
                      >
                        <span
                          className={`inline-block w-3 h-2.5 border border-stone-900/20 ${
                            palette?.swatchClass || "bg-[#1B3B6F]"
                          }`}
                        />
                        <span>{dyn.name}</span>
                      </button>
                    );
                  })
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-3 h-2.5 bg-[#1B3B6F]/85 border border-[#1B3B6F]" />
                    Hakimiyet Alanı
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#9A6324] border border-[#FAF9F6]" />
                  Başkent
                </span>
                {showEvents && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-2.5 h-2.5 rotate-45 bg-[#8C2D19] border border-[#FAF9F6]" />
                    Tarihsel Olay
                  </span>
                )}
              </div>
            </div>

            <div className="relative">
              <svg
                viewBox="0 0 880 440"
                role="img"
                aria-label={
                  mapMode === "century"
                    ? `${activeCenturySnapshot.label} İslam dünyası hanedan hakimiyet haritası`
                    : `${selectedDynasty.name} hakimiyet bölgeleri haritası`
                }
                onClick={() => {
                  setInspectedRegionId(null);
                  setSelectedEventId(null);
                }}
                className="w-full h-auto select-none"
              >
                <defs>
                  <pattern
                    id="territory-hatch"
                    width="8"
                    height="8"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(35)"
                  >
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="8"
                      stroke="#FFFFFF"
                      strokeOpacity="0.14"
                      strokeWidth="1.5"
                    />
                  </pattern>
                </defs>

                {/* Cartographic Graticule */}
                <g stroke="#DDD7CB" strokeWidth="0.75">
                  {[80, 160, 240, 320, 400].map((y) => (
                    <line
                      key={`lat-${y}`}
                      x1="20"
                      y1={y}
                      x2="860"
                      y2={y}
                      strokeDasharray="3 4"
                    />
                  ))}
                  {[120, 240, 360, 480, 600, 720, 840].map((x) => (
                    <line
                      key={`lon-${x}`}
                      x1={x}
                      y1="20"
                      x2={x}
                      y2="420"
                      strokeDasharray="3 4"
                    />
                  ))}
                </g>

                {/* Subtle Geographic Sea Labels */}
                <g
                  fill="#9A9386"
                  fontSize="10"
                  fontFamily="serif"
                  fontStyle="italic"
                  letterSpacing="2"
                >
                  <text x="218" y="184">
                    AKDENİZ
                  </text>
                  <text x="462" y="388" transform="rotate(64 462 388)">
                    KIZILDENİZ
                  </text>
                  <text x="612" y="114">
                    HAZAR
                  </text>
                  <text x="438" y="96">
                    KARADENİZ
                  </text>
                </g>

                {/* Interactive Historical Region Polygons */}
                {HISTORICAL_REGIONS.map((region) => {
                  const rulingDynasty = regionRulerMap.get(region.id) || null;
                  const isRuled = Boolean(rulingDynasty);
                  const isInspected = inspectedRegionId === region.id;
                  const isHovered = hoveredRegionId === region.id;
                  const palette = rulingDynasty ? DYNASTY_PALETTE[rulingDynasty.id] : null;

                  let fill = "#E8E2D5";
                  let stroke = "#CFC7B8";
                  let strokeWidth = 1.1;

                  if (isRuled) {
                    if (mapMode === "century" && palette) {
                      fill = isInspected || isHovered ? palette.hoverFill : palette.fill;
                    } else {
                      fill = isInspected || isHovered ? "#152E58" : "#1B3B6F";
                    }
                    stroke = isInspected ? "#9A6324" : "#FAF9F6";
                    strokeWidth = isInspected ? 2.2 : 1.3;
                  } else if (isInspected || isHovered) {
                    fill = isInspected ? "#DDD5C4" : "#E1D9C8";
                    stroke = "#7C5329";
                    strokeWidth = isInspected ? 2 : 1.5;
                  }

                  return (
                    <g
                      key={region.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${region.name} — ${
                        rulingDynasty
                          ? `${rulingDynasty.name} hakimiyetinde`
                          : mapMode === "century"
                            ? `${activeCenturySnapshot.label} İslam hanedan sınırları dışında`
                            : `${selectedDynasty.name} sınırları dışında`
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEventId(null);
                        setInspectedRegionId((prev) => (prev === region.id ? null : region.id));
                      }}
                      onMouseEnter={() => setHoveredRegionId(region.id)}
                      onMouseLeave={() => setHoveredRegionId(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedEventId(null);
                          setInspectedRegionId((prev) =>
                            prev === region.id ? null : region.id
                          );
                        }
                      }}
                      className="cursor-pointer transition-opacity duration-150"
                    >
                      <path
                        d={region.path}
                        fill={fill}
                        fillOpacity={isRuled ? (isHovered ? 0.94 : 0.86) : 1}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        className="transition-colors duration-200"
                      />
                      {isRuled && (
                        <path
                          d={region.path}
                          fill="url(#territory-hatch)"
                          pointerEvents="none"
                        />
                      )}
                      <text
                        x={region.labelX}
                        y={region.labelY}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight={isRuled || isHovered ? "600" : "500"}
                        fill={isRuled ? "#FAF9F6" : isHovered ? "#1A1918" : "#57534E"}
                        fontFamily="Plus Jakarta Sans, sans-serif"
                        pointerEvents="none"
                      >
                        {region.shortLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Top-Layer Subtle Hover Border Highlight (unclipped by sibling polygons) */}
                {hoveredRegion && (
                  <g pointerEvents="none">
                    <path
                      d={hoveredRegion.path}
                      fill="none"
                      stroke={regionRulerMap.has(hoveredRegion.id) ? "#D9B37C" : "#9A6324"}
                      strokeOpacity="0.28"
                      strokeWidth="5.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d={hoveredRegion.path}
                      fill="none"
                      stroke={regionRulerMap.has(hoveredRegion.id) ? "#F3E3C3" : "#7C5329"}
                      strokeWidth="2.1"
                      strokeLinejoin="round"
                    />
                  </g>
                )}

                {/* Active Selection Pin Ring on Clicked Region */}
                {clickedRegion && (
                  <g pointerEvents="none">
                    <circle
                      cx={clickedRegion.labelX}
                      cy={clickedRegion.labelY - 12}
                      r={7}
                      fill="#FAF9F6"
                      fillOpacity="0.92"
                      stroke="#9A6324"
                      strokeWidth="1.8"
                    />
                    <circle
                      cx={clickedRegion.labelX}
                      cy={clickedRegion.labelY - 12}
                      r={2.8}
                      fill="#9A6324"
                    />
                  </g>
                )}

                {/* Active Capital Markers (dynamically updated by century or dynasty) */}
                {activeCapitals.map((capitalName) => {
                  const pos = CAPITAL_COORDS[capitalName];
                  if (!pos) return null;
                  return (
                    <g key={capitalName} pointerEvents="none">
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={9}
                        fill="#9A6324"
                        fillOpacity="0.28"
                      />
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={4.5}
                        fill="#9A6324"
                        stroke="#FAF9F6"
                        strokeWidth="1.6"
                      />
                      <rect
                        x={pos.x - capitalName.length * 3.4 - 5}
                        y={pos.y - 23}
                        width={capitalName.length * 6.8 + 10}
                        height={15}
                        rx="2"
                        fill="#1A1918"
                        fillOpacity="0.86"
                      />
                      <text
                        x={pos.x}
                        y={pos.y - 12.5}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="600"
                        fill="#FAF9F6"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {capitalName}
                      </text>
                    </g>
                  );
                })}

                {/* Historical Event Layer Markers (Diamond Symbology) */}
                {visibleEvents.map((evt) => {
                  const isActive = selectedEventId === evt.id;
                  const isEvtHovered = hoveredEventId === evt.id;
                  const yearShort = evt.yearMiladi.replace("M. ", "");
                  return (
                    <g
                      key={evt.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${evt.yearMiladi} — ${evt.title} (${evt.location})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectedRegionId(null);
                        setSelectedEventId((prev) => (prev === evt.id ? null : evt.id));
                      }}
                      onMouseEnter={() => setHoveredEventId(evt.id)}
                      onMouseLeave={() => setHoveredEventId(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setInspectedRegionId(null);
                          setSelectedEventId((prev) => (prev === evt.id ? null : evt.id));
                        }
                      }}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={evt.x}
                        cy={evt.y}
                        r={isActive || isEvtHovered ? 13 : 9}
                        fill="#8C2D19"
                        fillOpacity={isActive || isEvtHovered ? 0.24 : 0.14}
                      />
                      <polygon
                        points={`${evt.x},${evt.y - 6.5} ${evt.x + 6.5},${evt.y} ${evt.x},${evt.y + 6.5} ${evt.x - 6.5},${evt.y}`}
                        fill={isActive ? "#6F2111" : "#8C2D19"}
                        stroke="#FAF9F6"
                        strokeWidth={isActive || isEvtHovered ? 2 : 1.5}
                      />
                      <g pointerEvents="none">
                        <rect
                          x={evt.x - 19}
                          y={evt.y + 9}
                          width={38}
                          height={14}
                          rx="2"
                          fill="#8C2D19"
                          fillOpacity="0.92"
                        />
                        <text
                          x={evt.x}
                          y={evt.y + 19}
                          textAnchor="middle"
                          fontSize="8.5"
                          fontWeight="600"
                          fill="#FAF9F6"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {yearShort}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>

              {/* Floating Archival Region Popover Card */}
              {clickedRegion && !selectedEvent && (
                <div
                  role="dialog"
                  aria-label={`${clickedRegion.name} bölge bilgisi`}
                  onClick={(e) => e.stopPropagation()}
                  className={`mt-2 sm:mt-0 sm:absolute z-20 sm:w-68 bg-[#FAF9F6] border border-stone-300 shadow-md p-3.5 text-xs ${clickedRegion.popoverPositionClass}`}
                >
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-stone-200/90">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#7C5329]">
                        {clickedRegion.classicalName}
                      </p>
                      <h4 className="font-serif text-base font-semibold text-[#1A1918] leading-snug mt-0.5">
                        {clickedRegion.name}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedRegionId(null)}
                      aria-label="Bilgi kartını kapat"
                      className="p-0.5 text-stone-400 hover:text-[#1A1918] transition-colors shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="mt-2.5 space-y-2">
                    {clickedRegionRuler ? (
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-stone-500">
                          {mapMode === "century"
                            ? `${activeCenturySnapshot.label} Hakimi`
                            : "Bağlı Olduğu Hanedan"}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span className="text-xs font-semibold text-[#1B3B6F]">
                            {clickedRegionRuler.name}
                          </span>
                          {mapMode === "century" && (
                            <button
                              type="button"
                              onClick={() => handleFocusDynasty(clickedRegionRuler.id)}
                              className="text-[10.5px] text-[#1B3B6F] hover:underline underline-offset-2 cursor-pointer"
                            >
                              Odaklan
                            </button>
                          )}
                        </div>
                        <p className="font-mono text-[10px] text-stone-500 tabular-nums mt-0.5">
                          {clickedRegionRuler.spanHijri} / M. {clickedRegionRuler.spanMiladi}
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-stone-500">
                          {mapMode === "century"
                            ? `${activeCenturySnapshot.label} Durumu`
                            : "Hanedan Bağlantısı"}
                        </p>
                        <p className="text-[11px] text-stone-600 mt-0.5 leading-snug">
                          {mapMode === "century"
                            ? `${activeCenturySnapshot.label} itibarıyla seçili İslam hanedanlarının sınırları dışında yer alır.`
                            : `${selectedDynasty.name} sınırları dışında yer alır.`}
                        </p>
                      </div>
                    )}

                    {rulersOfClickedRegion.length > 0 && (
                      <div className="pt-2 border-t border-stone-200/70">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-stone-500 mb-1">
                          {clickedRegionRuler
                            ? "Tarih Boyunca Diğer Hakimler"
                            : "Bölgeye Hükmeden Hanedanlar"}
                        </p>
                        <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[11px]">
                          {rulersOfClickedRegion
                            .filter((dyn) =>
                              clickedRegionRuler ? dyn.id !== clickedRegionRuler.id : true
                            )
                            .map((dyn) => (
                              <button
                                key={dyn.id}
                                type="button"
                                onClick={() => handleFocusDynasty(dyn.id)}
                                className="text-stone-700 hover:text-[#1B3B6F] underline decoration-stone-300 hover:decoration-[#1B3B6F] underline-offset-2 cursor-pointer transition-colors"
                              >
                                {dyn.name}
                              </button>
                            ))}
                          {clickedRegionRuler && rulersOfClickedRegion.length === 1 && (
                            <span className="text-stone-500">
                              Atlas kaydında yalnızca {clickedRegionRuler.name}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Floating Archival Historical Event Popover Card */}
              {selectedEvent && (
                <div
                  role="dialog"
                  aria-label={`${selectedEvent.title} tarihsel olay bilgisi`}
                  onClick={(e) => e.stopPropagation()}
                  className={`mt-2 sm:mt-0 sm:absolute z-20 sm:w-68 bg-[#FAF9F6] border border-stone-300 shadow-md p-3.5 text-xs ${selectedEvent.popoverPositionClass}`}
                >
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-stone-200/90">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#8C2D19] tabular-nums">
                        {selectedEvent.yearHijri} / {selectedEvent.yearMiladi} ·{" "}
                        {selectedEvent.location}
                      </p>
                      <h4 className="font-serif text-base font-semibold text-[#1A1918] leading-snug mt-0.5">
                        {selectedEvent.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedEventId(null)}
                      aria-label="Olay kartını kapat"
                      className="p-0.5 text-stone-400 hover:text-[#1A1918] transition-colors shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="mt-2.5 text-[11.5px] text-stone-700 leading-relaxed">
                    {selectedEvent.summary}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      onLaunchResearch(
                        `${selectedEvent.title} (${selectedEvent.yearMiladi}, ${selectedEvent.location}) olayını TDV İslâm Ansiklopedisi ve klasik kaynaklar ışığında incele.`,
                        "all",
                        "chronology"
                      )
                    }
                    className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors cursor-pointer"
                  >
                    <span>Bu Olayı Araştır</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Region Inspection / Active Century Events Strip */}
          <div className="mt-4 pt-3.5 border-t border-stone-300/70 min-h-[60px]">
            {inspectedRegion ? (
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs">
                <div>
                  <p className="font-medium text-[#1A1918]">
                    {inspectedRegion.name}
                    <span className="text-stone-400 mx-1.5">·</span>
                    <span className={inspectedRegionRuler ? "text-[#1B3B6F]" : "text-stone-500"}>
                      {inspectedRegionRuler
                        ? mapMode === "century"
                          ? `${activeCenturySnapshot.label}: ${inspectedRegionRuler.name}`
                          : `${inspectedRegionRuler.name} hakimiyetinde`
                        : mapMode === "century"
                          ? `${activeCenturySnapshot.label} İslam hanedan sınırları dışında`
                          : `${selectedDynasty.name} sınırları dışında`}
                    </span>
                  </p>
                  <p className="text-stone-600 mt-1 leading-relaxed">
                    {inspectedRegion.historicalNote}
                  </p>
                  {rulersOfInspectedRegion.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500">
                      <span>Bu bölgede hüküm sürenler:</span>
                      {rulersOfInspectedRegion.map((dyn) => (
                        <button
                          key={dyn.id}
                          type="button"
                          onClick={() => handleFocusDynasty(dyn.id)}
                          className={`underline underline-offset-2 cursor-pointer transition-colors ${
                            inspectedRegionRuler?.id === dyn.id
                              ? "text-[#1B3B6F] font-semibold decoration-[#1B3B6F]"
                              : "text-stone-700 hover:text-[#1B3B6F] decoration-stone-300"
                          }`}
                        >
                          {dyn.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {inspectedRegionId && (
                  <button
                    type="button"
                    onClick={() => setInspectedRegionId(null)}
                    className="text-[11px] text-stone-500 hover:text-[#1A1918] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Seçimi Kaldır
                  </button>
                )}
              </div>
            ) : visibleEvents.length > 0 ? (
              <div className="text-xs">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#8C2D19] mb-1.5 tabular-nums">
                  {activeCenturySnapshot.label} Dönemindeki İşaretli Tarihsel Olaylar
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {visibleEvents.map((evt) => (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={() => {
                        setInspectedRegionId(null);
                        setSelectedEventId(evt.id);
                      }}
                      className={`text-left transition-colors cursor-pointer ${
                        selectedEventId === evt.id
                          ? "text-[#8C2D19] font-semibold underline underline-offset-2"
                          : "text-stone-700 hover:text-[#8C2D19]"
                      }`}
                    >
                      <span className="font-mono text-[11px] text-stone-500 tabular-nums mr-1">
                        {evt.yearMiladi}
                      </span>
                      <span>{evt.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-stone-500 leading-relaxed">
                Yüzyıl kaydırıcısını hareket ettirerek siyasi sınırların ve başkentlerin çağlar
                boyunca değişimini izleyin; herhangi bir bölgeye tıklayarak ayrıntıları görün.
              </p>
            )}
          </div>
        </div>

        {/* Right Dossier: Dynamic Century Synopsis OR Selected Dynasty Profile */}
        <aside className="lg:col-span-4 bg-white border border-stone-200 p-6 flex flex-col justify-between">
          {mapMode === "century" ? (
            <>
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-stone-500 tabular-nums mb-2">
                  <Clock className="w-3.5 h-3.5 text-[#1B3B6F]" aria-hidden="true" />
                  <span>
                    {activeCenturySnapshot.hijriRange} · {activeCenturySnapshot.miladiRange}
                  </span>
                </div>
                <h3 className="font-serif text-3xl font-semibold text-[#1A1918]">
                  {activeCenturySnapshot.label}
                </h3>
                <p className="mt-1.5 text-xs font-medium text-[#1B3B6F]">
                  {activeCenturySnapshot.eraTitle}
                </p>

                <dl className="mt-5 divide-y divide-stone-200/80 border-t border-stone-200/80 text-sm">
                  <div className="py-3">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1.5">
                      Dönemin Etkin Hanedanları ({activeCenturyDynasties.length})
                    </dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {activeCenturyDynasties.map((dyn) => {
                        const palette = DYNASTY_PALETTE[dyn.id];
                        return (
                          <button
                            key={dyn.id}
                            type="button"
                            onClick={() => handleFocusDynasty(dyn.id)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-[#FAF9F6] border border-stone-200 hover:border-[#1B3B6F] text-[#1A1918] transition-colors cursor-pointer"
                          >
                            <span
                              className={`inline-block w-2 h-2 ${
                                palette?.swatchClass || "bg-[#1B3B6F]"
                              }`}
                              aria-hidden="true"
                            />
                            <span>{dyn.name}</span>
                          </button>
                        );
                      })}
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                      Öne Çıkan Başkentler ({activeCapitals.length})
                    </dt>
                    <dd className="text-[#1A1918] font-medium">
                      {activeCapitals.join(" · ")}
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                      Haritada İşaretli Coğrafyalar ({activeRegions.length})
                    </dt>
                    <dd className="text-stone-700 leading-relaxed">
                      {activeRegions.map((r, idx) => (
                        <span key={r.id}>
                          <button
                            type="button"
                            onClick={() => setInspectedRegionId(r.id)}
                            className={`hover:text-[#1B3B6F] underline-offset-2 cursor-pointer ${
                              inspectedRegionId === r.id
                                ? "text-[#1B3B6F] font-semibold underline"
                                : "hover:underline"
                            }`}
                          >
                            {r.shortLabel}
                          </button>
                          {idx < activeRegions.length - 1 && (
                            <span className="text-stone-400 mx-1.5" aria-hidden="true">
                              ·
                            </span>
                          )}
                        </span>
                      ))}
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                      Tarihsel Özet
                    </dt>
                    <dd className="text-stone-700 leading-relaxed">
                      {activeCenturySnapshot.summary}
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                      Siyasi Dönüşüm
                    </dt>
                    <dd className="text-stone-700 leading-relaxed">
                      {activeCenturySnapshot.politicalShift}
                    </dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() =>
                  onLaunchResearch(
                    `${activeCenturySnapshot.label} (${activeCenturySnapshot.miladiRange}) döneminde İslam dünyasının siyasi haritası, etkin hanedanları (${activeCenturyDynasties.map((d) => d.name).join(", ")}) ve ilmi merkezleri hakkında kapsamlı bir inceleme hazırla.`,
                    "all",
                    "chronology"
                  )
                }
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors cursor-pointer"
              >
                <span>{activeCenturySnapshot.label} Dönemini Araştır</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-stone-500 tabular-nums mb-2">
                  <span className="inline-flex items-center gap-2">
                    <Compass className="w-3.5 h-3.5 text-[#1B3B6F]" aria-hidden="true" />
                    <span>
                      {selectedDynasty.accessionCode} · {selectedDynasty.spanHijri} / M.{" "}
                      {selectedDynasty.spanMiladi}
                    </span>
                  </span>
                </div>
                <h3 className="font-serif text-3xl font-semibold text-[#1A1918]">
                  {selectedDynasty.name}
                </h3>
                <p className="mt-1.5 text-xs text-stone-500">
                  Kurucu: {selectedDynasty.founder}
                </p>

                <dl className="mt-5 divide-y divide-stone-200/80 border-t border-stone-200/80 text-sm">
                  <div className="py-3">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                      Başkentler
                    </dt>
                    <dd className="text-[#1A1918] font-medium">
                      {selectedDynasty.capitals.join(" · ")}
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                      Haritada İşaretli Bölgeler ({activeRegions.length})
                    </dt>
                    <dd className="text-stone-700 leading-relaxed">
                      {activeRegions.map((r, idx) => (
                        <span key={r.id}>
                          <button
                            type="button"
                            onClick={() => setInspectedRegionId(r.id)}
                            className={`hover:text-[#1B3B6F] underline-offset-2 cursor-pointer ${
                              inspectedRegionId === r.id
                                ? "text-[#1B3B6F] font-semibold underline"
                                : "hover:underline"
                            }`}
                          >
                            {r.shortLabel}
                          </button>
                          {idx < activeRegions.length - 1 && (
                            <span className="text-stone-400 mx-1.5" aria-hidden="true">
                              ·
                            </span>
                          )}
                        </span>
                      ))}
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                      Yönetim ve Teşkilat
                    </dt>
                    <dd className="text-stone-700 leading-relaxed">
                      {selectedDynasty.governance}
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                      Tarihsel Kırılma
                    </dt>
                    <dd className="text-stone-700 leading-relaxed">
                      {selectedDynasty.turningPoint}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    onLaunchResearch(
                      `${selectedDynasty.name} (${selectedDynasty.spanMiladi}) devletinin hakimiyet coğrafyası (${selectedDynasty.region}), başkentleri (${selectedDynasty.capitals.join(", ")}) ve eyalet idaresi hakkında kapsamlı bir inceleme hazırla.`,
                      "all",
                      "general"
                    )
                  }
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors cursor-pointer"
                >
                  <span>Coğrafya ve İdaresini Araştır</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMapMode("century")}
                  className="w-full px-4 py-2 text-xs font-medium text-stone-700 bg-[#F3F1EC] hover:bg-stone-200/80 transition-colors cursor-pointer"
                >
                  Yüzyıl Zaman Haritasına Dön
                </button>
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Synchronized AI-Generated Historical Atlas Illustration */}
      <DynastyAtlasIllustration
        activePlate={activeAtlasPlate}
        contextLabel={
          mapMode === "century"
            ? `${activeCenturySnapshot.label} (${activeCenturySnapshot.miladiRange})`
            : `${selectedDynasty.name} (${selectedDynasty.spanMiladi})`
        }
        onSelectPlate={handleSelectAtlasPlate}
        onLaunchResearch={onLaunchResearch}
      />
    </section>
  );
}
