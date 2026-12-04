import { useEffect, useState } from "react";
import { KeyRound, Menu, X } from "lucide-react";
import { getStoredApiKey, promptApiKeyModal } from "../lib/clientApi";
import type { ActiveSection } from "../types/research";

interface HeaderProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  onStartNewResearch: () => void;
  notebookCount: number;
}

const NAV_ITEMS: Array<{ id: ActiveSection; label: string }> = [
  { id: "research", label: "Araştırma" },
  { id: "chronology", label: "Kronoloji" },
  { id: "dynasties", label: "Hanedanlar" },
  { id: "scholars", label: "Alimler" },
  { id: "ottoman", label: "Osmanlıca" },
  { id: "notebook", label: "Notlarım" },
];

export function Header({
  activeSection,
  onSelectSection,
  onStartNewResearch,
  notebookCount,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hasApiKey, setHasApiKey] = useState<boolean>(() => Boolean(getStoredApiKey()));

  useEffect(() => {
    const syncKeyState = () => setHasApiKey(Boolean(getStoredApiKey()));
    window.addEventListener("mizan-api-key-changed", syncKeyState);
    window.addEventListener("storage", syncKeyState);
    return () => {
      window.removeEventListener("mizan-api-key-changed", syncKeyState);
      window.removeEventListener("storage", syncKeyState);
    };
  }, []);

  const handleNavClick = (section: ActiveSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenApiSettings = () => {
    setMobileMenuOpen(false);
    promptApiKeyModal()
      .then(() => setHasApiKey(Boolean(getStoredApiKey())))
      .catch(() => setHasApiKey(Boolean(getStoredApiKey())));
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/90">
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick("research")}
          className="font-serif text-2xl font-semibold tracking-tight text-[#1A1918] hover:text-[#1B3B6F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Mizanü't-Tarih
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav
          aria-label="Ana gezinme"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium text-stone-600"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            const label =
              item.id === "notebook" && notebookCount > 0
                ? `${item.label} (${notebookCount})`
                : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? "text-[#1B3B6F] font-semibold"
                    : "text-stone-600 hover:text-[#1A1918]"
                }`}
              >
                {label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-[17px] h-[2px] transition-opacity duration-150 ${
                    isActive ? "bg-[#1B3B6F] opacity-100" : "opacity-0"
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: API Key button + primary action + mobile menu button */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={handleOpenApiSettings}
            title="Gemini API Anahtarını Görüntüle / Değiştir"
            aria-label="Gemini API Anahtarını Görüntüle veya Değiştir"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-200 hover:border-[#1B3B6F] hover:text-[#1B3B6F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#1B3B6F]"/>
            <span className="hidden sm:inline">API Anahtarı</span>
            <span
              aria-hidden="true"
              className={`w-2 h-2 rounded-full ${
                hasApiKey ? "bg-emerald-600" : "bg-amber-500"
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onStartNewResearch();
            }}
            className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#152E58] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Yeni Araştırma
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? "Menüyü kapat" : "Menüyü aç"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 text-stone-700 hover:text-[#1A1918] border border-stone-200 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5"/> : <Menu className="w-5 h-5"/>}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobil gezinme"
          className="md:hidden border-t border-stone-200 bg-[#FAF9F6] px-5 py-3 flex flex-col divide-y divide-stone-200/70"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            const label =
              item.id === "notebook" && notebookCount > 0
                ? `${item.label} (${notebookCount})`
                : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`py-3 text-left text-sm font-medium cursor-pointer ${
                  isActive ? "text-[#1B3B6F] font-semibold" : "text-stone-700"
                }`}
              >
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleOpenApiSettings}
            className="py-3 text-left text-sm font-medium text-[#1B3B6F] flex items-center justify-between cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <KeyRound className="w-4 h-4"/>
              <span>Gemini API Anahtarı Ayarları</span>
            </span>
            <span className="text-xs font-mono text-stone-500">
              {hasApiKey ? "Tanımlı" : "Eksik"}
            </span>
          </button>
        </nav>
      )}
    </header>
  );
}