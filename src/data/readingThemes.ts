export type ReadingPaperTextureId =
  | "modern"
  | "semerkand"
  | "endulus"
  | "aharli"
  | "gece";

export type ReadingFontStyleId =
  | "akademik"
  | "divan"
  | "matbu"
  | "arsiv-fisi";

export type ReadingFontSizeId = "sm" | "md" | "lg";

export interface ReadingThemeConfig {
  paper: ReadingPaperTextureId;
  font: ReadingFontStyleId;
  size: ReadingFontSizeId;
}

export interface PaperThemeTokens {
  id: ReadingPaperTextureId;
  label: string;
  shortLabel: string;
  eraTag: string;
  description: string;
  isDark: boolean;
  swatchClass: string;
  surfaceClass: string;
  outerBackdropClass: string;
  toolbarBgClass: string;
  cedvelOuterClass: string;
  cedvelInnerClass: string;
  borderClass: string;
  dividerClass: string;
  headingClass: string;
  bodyClass: string;
  mutedClass: string;
  strongClass: string;
  emClass: string;
  accentClass: string;
  accentBgClass: string;
  dropCapClass: string;
  quoteClass: string;
  cardBgClass: string;
  hoverSurfaceClass: string;
  selectedSurfaceClass: string;
  inputClass: string;
  btnNeutralClass: string;
  btnActiveClass: string;
  btnPrimaryClass: string;
  listMarkerClass: string;
}

export interface FontStyleTokens {
  id: ReadingFontStyleId;
  label: string;
  eraHint: string;
  previewSample: string;
  headingFontClass: string;
  bodyFontClass: string;
  quoteFontClass: string;
  sizeScale: Record<ReadingFontSizeId, string>;
  manuscriptScale: Record<ReadingFontSizeId, string>;
}

const STORAGE_KEY = "mizan_ut_tarih_reading_theme_v1";

export const DEFAULT_READING_THEME: ReadingThemeConfig = {
  paper: "modern",
  font: "akademik",
  size: "md",
};

export const READING_PAPER_THEMES: Record<ReadingPaperTextureId, PaperThemeTokens> = {
  modern: {
    id: "modern",
    label: "Modern Arşiv",
    shortLabel: "Modern",
    eraTag: "Çağdaş Fildişi",
    description: "Dengeli fildişi arşiv kâğıdı ve lapis mürekkep vurguları",
    isDark: false,
    swatchClass: "bg-[#FAF9F6] border-stone-300",
    surfaceClass: "paper-texture-modern",
    outerBackdropClass: "bg-[#F0EEE9] text-[#1A1918]",
    toolbarBgClass: "bg-[#FAF9F6]/95 border-stone-200",
    cedvelOuterClass: "border-[#1B3B6F]/30",
    cedvelInnerClass: "border-[#1B3B6F]/15",
    borderClass: "border-stone-200/90",
    dividerClass: "border-stone-200",
    headingClass: "text-[#1A1918]",
    bodyClass: "text-stone-700",
    mutedClass: "text-stone-500",
    strongClass: "font-semibold text-[#1A1918]",
    emClass: "italic text-stone-800",
    accentClass: "text-[#1B3B6F]",
    accentBgClass: "bg-[#1B3B6F]",
    dropCapClass: "first-letter:text-[#1B3B6F]",
    quoteClass: "text-stone-800",
    cardBgClass: "bg-white border-stone-200",
    hoverSurfaceClass: "hover:bg-[#F3F1EC]",
    selectedSurfaceClass: "bg-[#EFF2F7]/85 border-[#1B3B6F]/35",
    inputClass:
      "bg-white border-stone-300 text-[#1A1918] placeholder:text-stone-400 focus:border-[#1B3B6F]",
    btnNeutralClass:
      "bg-white text-stone-700 border-stone-300 hover:border-[#1B3B6F] hover:text-[#1B3B6F]",
    btnActiveClass: "bg-[#1B3B6F] text-white border-[#1B3B6F]",
    btnPrimaryClass: "bg-[#1B3B6F] text-white hover:bg-[#152E58]",
    listMarkerClass: "marker:text-[#1B3B6F]/65",
  },
  semerkand: {
    id: "semerkand",
    label: "Semerkand Kâğıdı",
    shortLabel: "Semerkand",
    eraTag: "Abbâsî · VIII–XII. yy.",
    description: "İnce suyolları taşıyan pamuklu keten Semerkand el kâğıdı dokusu",
    isDark: false,
    swatchClass: "bg-[#F6EFE1] border-[#C9B796]",
    surfaceClass: "paper-texture-semerkand",
    outerBackdropClass: "bg-[#EAE0CC] text-[#231D15]",
    toolbarBgClass: "bg-[#F4ECDC]/95 border-[#D6C7AA]",
    cedvelOuterClass: "border-[#2B4A78]/45",
    cedvelInnerClass: "border-[#9C7B49]/35",
    borderClass: "border-[#D8CAB0]",
    dividerClass: "border-[#DDD0B6]",
    headingClass: "text-[#1E1912]",
    bodyClass: "text-[#332B21]",
    mutedClass: "text-[#73644F]",
    strongClass: "font-semibold text-[#1B160F]",
    emClass: "italic text-[#403425]",
    accentClass: "text-[#1F3F73]",
    accentBgClass: "bg-[#1F3F73]",
    dropCapClass: "first-letter:text-[#1F3F73]",
    quoteClass: "text-[#2A2218]",
    cardBgClass: "bg-[#FBF7EE]/90 border-[#D9CCB2]",
    hoverSurfaceClass: "hover:bg-[#EFE5D2]/80",
    selectedSurfaceClass: "bg-[#ECE2CE] border-[#2B4A78]/45",
    inputClass:
      "bg-[#FCF9F1] border-[#CEBEA0] text-[#231D15] placeholder:text-[#8E7F68] focus:border-[#1F3F73]",
    btnNeutralClass:
      "bg-[#FAF5EA] text-[#493D2D] border-[#CEBEA0] hover:border-[#1F3F73] hover:text-[#1F3F73]",
    btnActiveClass: "bg-[#1F3F73] text-[#FAF6EC] border-[#1F3F73]",
    btnPrimaryClass: "bg-[#1F3F73] text-white hover:bg-[#17315A]",
    listMarkerClass: "marker:text-[#1F3F73]/70",
  },
  endulus: {
    id: "endulus",
    label: "Endülüs Parşömeni",
    shortLabel: "Endülüs",
    eraTag: "Endülüs · VIII–XV. yy.",
    description: "Kurtuba ve Gırnata yazmalarını andıran sıcak parşömen ve sürh mürekkep",
    isDark: false,
    swatchClass: "bg-[#EFE5CF] border-[#BA9B76]",
    surfaceClass: "paper-texture-endulus",
    outerBackdropClass: "bg-[#E2D4B9] text-[#281E17]",
    toolbarBgClass: "bg-[#ECE1C9]/95 border-[#CEBC9D]",
    cedvelOuterClass: "border-[#8C3420]/50",
    cedvelInnerClass: "border-[#9C7A49]/35",
    borderClass: "border-[#D2BFA0]",
    dividerClass: "border-[#D5C3A5]",
    headingClass: "text-[#231912]",
    bodyClass: "text-[#382B20]",
    mutedClass: "text-[#78614B]",
    strongClass: "font-semibold text-[#1E150F]",
    emClass: "italic text-[#4A3628]",
    accentClass: "text-[#8C3420]",
    accentBgClass: "bg-[#8C3420]",
    dropCapClass: "first-letter:text-[#8C3420]",
    quoteClass: "text-[#2E2118]",
    cardBgClass: "bg-[#F5ECD9]/90 border-[#D2BFA0]",
    hoverSurfaceClass: "hover:bg-[#E7DAC0]/85",
    selectedSurfaceClass: "bg-[#E7D7B9] border-[#8C3420]/45",
    inputClass:
      "bg-[#F8F1E2] border-[#C9B390] text-[#281E17] placeholder:text-[#8E775F] focus:border-[#8C3420]",
    btnNeutralClass:
      "bg-[#F5ECD9] text-[#4C3A2B] border-[#C9B390] hover:border-[#8C3420] hover:text-[#8C3420]",
    btnActiveClass: "bg-[#8C3420] text-[#FAF5EB] border-[#8C3420]",
    btnPrimaryClass: "bg-[#8C3420] text-white hover:bg-[#712817]",
    listMarkerClass: "marker:text-[#8C3420]/70",
  },
  aharli: {
    id: "aharli",
    label: "Osmanlı Âharlı",
    shortLabel: "Âharlı",
    eraTag: "Osmanlı · XV–XIX. yy.",
    description: "Mührelenmiş sıcak krem âharlı kâğıt ve yaldız bronz cedvel çerçevesi",
    isDark: false,
    swatchClass: "bg-[#F7F1E2] border-[#C5AF88]",
    surfaceClass: "paper-texture-aharli",
    outerBackdropClass: "bg-[#EAE3D2] text-[#221D16]",
    toolbarBgClass: "bg-[#F3EDE0]/95 border-[#D6C9B0]",
    cedvelOuterClass: "border-[#9C7A49]/60",
    cedvelInnerClass: "border-[#9C7A49]/32",
    borderClass: "border-[#D9CCB3]",
    dividerClass: "border-[#DCD0B8]",
    headingClass: "text-[#1F1912]",
    bodyClass: "text-[#2F281F]",
    mutedClass: "text-[#746652]",
    strongClass: "font-semibold text-[#1A150E]",
    emClass: "italic text-[#3D3326]",
    accentClass: "text-[#8B5E2B]",
    accentBgClass: "bg-[#8B5E2B]",
    dropCapClass: "first-letter:text-[#8B5E2B]",
    quoteClass: "text-[#251E15]",
    cardBgClass: "bg-[#FBF7EC]/90 border-[#D8CBB2]",
    hoverSurfaceClass: "hover:bg-[#F1E9D6]/85",
    selectedSurfaceClass: "bg-[#EFE5CE] border-[#9C7A49]/50",
    inputClass:
      "bg-[#FBF8F0] border-[#CFC1A4] text-[#221D16] placeholder:text-[#8D7F6A] focus:border-[#8B5E2B]",
    btnNeutralClass:
      "bg-[#F8F3E6] text-[#4C4030] border-[#CFC1A4] hover:border-[#8B5E2B] hover:text-[#221D16]",
    btnActiveClass: "bg-[#7C5223] text-[#FBF8F0] border-[#7C5223]",
    btnPrimaryClass: "bg-[#1B3B6F] text-white hover:bg-[#152E58]",
    listMarkerClass: "marker:text-[#8B5E2B]/70",
  },
  gece: {
    id: "gece",
    label: "Gece Kandili",
    shortLabel: "Gece",
    eraTag: "Koyu Mürekkep",
    description: "Uzun gece okumaları için gözü yormayan koyu mürekkep ve tezhip altın tonları",
    isDark: true,
    swatchClass: "bg-[#1A1714] border-[#66543B]",
    surfaceClass: "paper-texture-gece",
    outerBackdropClass: "bg-[#13110F] text-[#EBE4D6]",
    toolbarBgClass: "bg-[#181512]/95 border-[#332C24]",
    cedvelOuterClass: "border-[#6B563A]/80",
    cedvelInnerClass: "border-[#6B563A]/45",
    borderClass: "border-[#352E26]",
    dividerClass: "border-[#352E26]",
    headingClass: "text-[#F5EFE2]",
    bodyClass: "text-[#DCD4C4]",
    mutedClass: "text-[#A59A89]",
    strongClass: "font-semibold text-[#F7F1E3]",
    emClass: "italic text-[#E9DFC9]",
    accentClass: "text-[#D4AF72]",
    accentBgClass: "bg-[#D4AF72]",
    dropCapClass: "first-letter:text-[#D4AF72]",
    quoteClass: "text-[#EFE7D8]",
    cardBgClass: "bg-[#211D19] border-[#383027]",
    hoverSurfaceClass: "hover:bg-[#25201B]",
    selectedSurfaceClass: "bg-[#28221A] border-[#7A613E]/70",
    inputClass:
      "bg-[#141210] border-[#3F372D] text-[#F2ECE0] placeholder:text-[#847A6C] focus:border-[#C9A66B]",
    btnNeutralClass:
      "bg-[#221E1A] text-[#E6DEC8] border-[#3E362B] hover:border-[#C9A66B]",
    btnActiveClass: "bg-[#C9A66B] text-[#171411] border-[#C9A66B]",
    btnPrimaryClass: "bg-[#C9A66B] text-[#171411] hover:bg-[#D8B87E]",
    listMarkerClass: "marker:text-[#D4AF72]/75",
  },
};

export const READING_PAPER_LIST: PaperThemeTokens[] = [
  READING_PAPER_THEMES.modern,
  READING_PAPER_THEMES.semerkand,
  READING_PAPER_THEMES.endulus,
  READING_PAPER_THEMES.aharli,
  READING_PAPER_THEMES.gece,
];

export const READING_FONT_STYLES: Record<ReadingFontStyleId, FontStyleTokens> = {
  akademik: {
    id: "akademik",
    label: "Çağdaş Akademik",
    eraHint: "Ansiklopedi",
    previewSample: "Aa",
    headingFontClass: "font-serif",
    bodyFontClass: "font-reading-sans",
    quoteFontClass: "font-serif",
    sizeScale: {
      sm: "text-[14.5px] leading-[1.78]",
      md: "text-[15.5px] leading-[1.82]",
      lg: "text-[17px] leading-[1.86]",
    },
    manuscriptScale: {
      sm: "text-[15px] leading-[1.8]",
      md: "text-[16.5px] leading-[1.85]",
      lg: "text-[18.5px] leading-[1.88]",
    },
  },
  divan: {
    id: "divan",
    label: "Klasik Yazma",
    eraHint: "EB Garamond",
    previewSample: "Aa",
    headingFontClass: "font-serif",
    bodyFontClass: "font-reading-garamond",
    quoteFontClass: "font-reading-garamond",
    sizeScale: {
      sm: "text-[17px] leading-[1.78]",
      md: "text-[18.5px] leading-[1.82]",
      lg: "text-[20.5px] leading-[1.86]",
    },
    manuscriptScale: {
      sm: "text-[17.5px] leading-[1.82]",
      md: "text-[19.5px] leading-[1.86]",
      lg: "text-[22px] leading-[1.9]",
    },
  },
  matbu: {
    id: "matbu",
    label: "Matbu Risale",
    eraHint: "Crimson Pro",
    previewSample: "Aa",
    headingFontClass: "font-reading-spectral",
    bodyFontClass: "font-reading-crimson",
    quoteFontClass: "font-reading-spectral",
    sizeScale: {
      sm: "text-[17px] leading-[1.76]",
      md: "text-[18.5px] leading-[1.82]",
      lg: "text-[20.5px] leading-[1.86]",
    },
    manuscriptScale: {
      sm: "text-[17.5px] leading-[1.8]",
      md: "text-[19.5px] leading-[1.85]",
      lg: "text-[21.5px] leading-[1.9]",
    },
  },
  "arsiv-fisi": {
    id: "arsiv-fisi",
    label: "Arşiv Fişi",
    eraHint: "IBM Plex Mono",
    previewSample: "Aa",
    headingFontClass: "font-reading-garamond",
    bodyFontClass: "font-reading-mono",
    quoteFontClass: "font-reading-garamond",
    sizeScale: {
      sm: "text-[13px] leading-[1.8]",
      md: "text-[14px] leading-[1.84]",
      lg: "text-[15.5px] leading-[1.88]",
    },
    manuscriptScale: {
      sm: "text-[13.5px] leading-[1.82]",
      md: "text-[14.5px] leading-[1.86]",
      lg: "text-[16px] leading-[1.9]",
    },
  },
};

export const READING_FONT_LIST: FontStyleTokens[] = [
  READING_FONT_STYLES.akademik,
  READING_FONT_STYLES.divan,
  READING_FONT_STYLES.matbu,
  READING_FONT_STYLES["arsiv-fisi"],
];

export function loadReadingTheme(): ReadingThemeConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_READING_THEME;
    const parsed = JSON.parse(raw) as Partial<ReadingThemeConfig>;
    const paper =
      parsed.paper && parsed.paper in READING_PAPER_THEMES
        ? parsed.paper
        : DEFAULT_READING_THEME.paper;
    const font =
      parsed.font && parsed.font in READING_FONT_STYLES
        ? parsed.font
        : DEFAULT_READING_THEME.font;
    const size =
      parsed.size === "sm" || parsed.size === "md" || parsed.size === "lg"
        ? parsed.size
        : DEFAULT_READING_THEME.size;
    return { paper, font, size };
  } catch {
    return DEFAULT_READING_THEME;
  }
}

export function saveReadingTheme(config: ReadingThemeConfig) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function suggestThemeForReport(
  eraId?: string,
  periodLabel?: string,
  title?: string
): { paper: ReadingPaperTextureId; font: ReadingFontStyleId; reason: string } | null {
  const haystack = `${eraId || ""} ${periodLabel || ""} ${title || ""}`.toLocaleLowerCase("tr-TR");

  if (
    haystack.includes("endülüs") ||
    haystack.includes("endulus") ||
    haystack.includes("kurtuba") ||
    haystack.includes("gırnata") ||
    haystack.includes("mağrib") ||
    haystack.includes("emev")
  ) {
    return {
      paper: "endulus",
      font: "divan",
      reason: "Endülüs ve erken dönem yazma geleneği",
    };
  }

  if (
    haystack.includes("abbasi") ||
    haystack.includes("abbâsî") ||
    haystack.includes("bağdat") ||
    haystack.includes("beytü'l-hikme") ||
    haystack.includes("selçuk") ||
    haystack.includes("semerkand") ||
    haystack.includes("buhara") ||
    haystack.includes("horasan") ||
    haystack.includes("nizamiye")
  ) {
    return {
      paper: "semerkand",
      font: "divan",
      reason: "Abbâsî ve Selçuklu Semerkand kâğıdı geleneği",
    };
  }

  if (
    haystack.includes("osmanlı") ||
    haystack.includes("osmanli") ||
    haystack.includes("istanbul") ||
    haystack.includes("süleymaniye") ||
    haystack.includes("tanzimat") ||
    haystack.includes("matbaa") ||
    haystack.includes("fatih") ||
    haystack.includes("kanuni")
  ) {
    return {
      paper: "aharli",
      font: "matbu",
      reason: "Osmanlı âharlı kâğıt ve matbu risale geleneği",
    };
  }

  if (
    haystack.includes("asrı saadet") ||
    haystack.includes("asr-ı saadet") ||
    haystack.includes("raşid") ||
    haystack.includes("hulefa") ||
    haystack.includes("medine") ||
    haystack.includes("mekke")
  ) {
    return {
      paper: "endulus",
      font: "divan",
      reason: "Erken İslam dönemi parşömen yazma atmosferi",
    };
  }

  return {
    paper: "semerkand",
    font: "divan",
    reason: "Klasik İslam tarihçiliği yazma atmosferi",
  };
}
