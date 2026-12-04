import { Palette, Sparkles, Type as TypeIcon } from "lucide-react";
import {
  READING_FONT_LIST,
  READING_FONT_STYLES,
  READING_PAPER_LIST,
  READING_PAPER_THEMES,
  suggestThemeForReport,
  type ReadingFontSizeId,
  type ReadingThemeConfig,
} from "../data/readingThemes";

interface ReadingThemeBarProps {
  theme: ReadingThemeConfig;
  onChange: (next: ReadingThemeConfig) => void;
  reportEra?: string;
  reportPeriodLabel?: string;
  reportTitle?: string;
}

export function ReadingThemeBar({
  theme,
  onChange,
  reportEra,
  reportPeriodLabel,
  reportTitle,
}: ReadingThemeBarProps) {
  const paper = READING_PAPER_THEMES[theme.paper];
  const font = READING_FONT_STYLES[theme.font];
  const suggestion = suggestThemeForReport(reportEra, reportPeriodLabel, reportTitle);
  const alreadyMatchesSuggestion =
    suggestion !== null &&
    theme.paper === suggestion.paper &&
    theme.font === suggestion.font;

  return (
    <div
      className={`border ${paper.borderClass} ${paper.cardBgClass} px-4 sm:px-5 py-3.5 transition-colors`}
    >
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* Left: Historical Paper Texture Picker */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between sm:justify-start gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider ${paper.mutedClass}`}
            >
              <Palette className={`w-3.5 h-3.5 ${paper.accentClass}`} aria-hidden="true" />
              <span>Tarihsel Kâğıt Dokusu</span>
            </span>
            <span className={`font-mono text-[10.5px] ${paper.accentClass}`}>
              {paper.label} · {paper.eraTag}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Tarihsel kâğıt dokusu seçimi"
            className="flex flex-wrap items-center gap-1.5"
          >
            {READING_PAPER_LIST.map((item) => {
              const active = theme.paper === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={`${item.label} (${item.eraTag}) — ${item.description}`}
                  onClick={() => onChange({ ...theme, paper: item.id })}
                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    active ? paper.btnActiveClass : paper.btnNeutralClass
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-3 h-3 border shrink-0 ${item.swatchClass}`}
                  />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Font Style + Size Scale + Period Suggestion */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between xl:justify-end gap-3.5">
          {/* Font Style Picker */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider ${paper.mutedClass}`}
              >
                <TypeIcon className={`w-3.5 h-3.5 ${paper.accentClass}`} aria-hidden="true" />
                <span>Font Stili</span>
              </span>
              <span className={`font-mono text-[10.5px] ${paper.mutedClass}`}>
                · {font.label}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Okuma font stili seçimi"
              className="flex flex-wrap items-center gap-1.5"
            >
              {READING_FONT_LIST.map((f) => {
                const active = theme.font === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    title={`${f.label} (${f.eraHint})`}
                    onClick={() => onChange({ ...theme, font: f.id })}
                    className={`inline-flex items-baseline gap-1.5 px-2.5 py-1.5 text-xs border transition-colors whitespace-nowrap cursor-pointer ${
                      active ? paper.btnActiveClass : paper.btnNeutralClass
                    }`}
                  >
                    <span className={`${f.bodyFontClass} text-sm font-semibold leading-none`}>
                      {f.previewSample}
                    </span>
                    <span>{f.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Size + Era Auto-Match */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Yazı boyutu"
              className={`inline-flex items-center border ${paper.dividerClass}`}
            >
              {(
                [
                  { id: "sm", label: "A-" },
                  { id: "md", label: "A" },
                  { id: "lg", label: "A+" },
                ] as Array<{ id: ReadingFontSizeId; label: string }>
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onChange({ ...theme, size: s.id })}
                  className={`px-2 py-1.5 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                    theme.size === s.id ? paper.btnActiveClass : paper.mutedClass
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {suggestion && !alreadyMatchesSuggestion && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...theme,
                    paper: suggestion.paper,
                    font: suggestion.font,
                  })
                }
                title={suggestion.reason}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${paper.btnNeutralClass}`}
              >
                <Sparkles className={`w-3.5 h-3.5 ${paper.accentClass}`} aria-hidden="true" />
                <span>Döneme Uyarla</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
