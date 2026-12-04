import { useEffect, useMemo, useState } from "react";
import { ChronologyView } from "./components/ChronologyView";
import { DynastyAtlasView } from "./components/DynastyAtlasView";
import { Header } from "./components/Header";
import { NotebookView } from "./components/NotebookView";
import { OttomanStudioView } from "./components/OttomanStudioView";
import { ResearchDesk } from "./components/ResearchDesk";
import { ScholarsCatalogView } from "./components/ScholarsCatalogView";
import type {
  ActiveSection,
  NotebookEntry,
  ResearchLens,
  ResearchReport,
  ScholarProfile,
  TimelineEvent,
} from "./types/research";

const NOTEBOOK_STORAGE_KEY = "mizan_ut_tarih_notebook_v1";

function loadSavedNotebook(): NotebookEntry[] {
  try {
    const raw = localStorage.getItem(NOTEBOOK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>("research");
  const [notebookEntries, setNotebookEntries] = useState<NotebookEntry[]>(() =>
    loadSavedNotebook()
  );
  const [pendingQuery, setPendingQuery] = useState<{
    query: string;
    era?: string;
    lens?: ResearchLens;
    nonce: number;
  } | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(NOTEBOOK_STORAGE_KEY, JSON.stringify(notebookEntries));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [notebookEntries]);

  const savedIds = useMemo(() => new Set(notebookEntries.map((e) => e.id)), [notebookEntries]);

  const handleLaunchResearch = (query: string, era?: string, lens?: ResearchLens) => {
    setActiveSection("research");
    setPendingQuery({ query, era, lens, nonce: Date.now() });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStartNewResearch = () => {
    setActiveSection("research");
    setFocusTrigger((n) => n + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveReport = (report: ResearchReport) => {
    setNotebookEntries((prev) => {
      if (prev.some((e) => e.id === report.id)) {
        return prev.filter((e) => e.id !== report.id);
      }
      const sources = [
        ...(report.tdvSources || []).map((t) => `TDV İslâm Ansiklopedisi: ${t.title} (${t.uri})`),
        ...(report.meta.classicalSources || []).map((s) => `${s.author}, ${s.work}`),
        ...report.webSources.map((w) => w.title),
      ];
      const next: NotebookEntry = {
        id: report.id,
        kind: "report",
        title: report.meta.title,
        periodLabel: report.meta.periodLabel || "İslam Tarihi",
        content: report.markdown,
        sources,
        userAnnotation: "",
        savedAt: new Date().toISOString(),
        queryRef: report.query,
      };
      return [next, ...prev];
    });
  };

  const handleSaveReportWithNotes = (report: ResearchReport, formattedNotes: string) => {
    setNotebookEntries((prev) => {
      const existing = prev.find((e) => e.id === report.id);
      if (existing) {
        return prev.map((e) =>
          e.id === report.id
            ? {
                ...e,
                userAnnotation: formattedNotes || e.userAnnotation,
              }
            : e
        );
      }
      const sources = [
        ...(report.tdvSources || []).map((t) => `TDV İslâm Ansiklopedisi: ${t.title} (${t.uri})`),
        ...(report.meta.classicalSources || []).map((s) => `${s.author}, ${s.work}`),
        ...report.webSources.map((w) => w.title),
      ];
      const next: NotebookEntry = {
        id: report.id,
        kind: "report",
        title: report.meta.title,
        periodLabel: report.meta.periodLabel || "İslam Tarihi",
        content: report.markdown,
        sources,
        userAnnotation: formattedNotes,
        savedAt: new Date().toISOString(),
        queryRef: report.query,
      };
      return [next, ...prev];
    });
  };

  const handleBookmarkEvent = (event: TimelineEvent) => {
    setNotebookEntries((prev) => {
      if (prev.some((e) => e.id === event.id)) {
        return prev.filter((e) => e.id !== event.id);
      }
      const next: NotebookEntry = {
        id: event.id,
        kind: "event",
        title: event.title,
        periodLabel: `${event.yearHijriLabel} / ${event.yearMiladiLabel} · ${event.location}`,
        content: `${event.summary}\n\nTarihsel Önemi: ${event.significance}`,
        sources: event.primarySources,
        userAnnotation: "",
        savedAt: new Date().toISOString(),
        queryRef: `${event.title} (${event.yearMiladiLabel}) olayını klasik kaynaklar ışığında incele.`,
      };
      return [next, ...prev];
    });
  };

  const handleBookmarkScholar = (scholar: ScholarProfile) => {
    setNotebookEntries((prev) => {
      if (prev.some((e) => e.id === scholar.id)) {
        return prev.filter((e) => e.id !== scholar.id);
      }
      const next: NotebookEntry = {
        id: scholar.id,
        kind: "scholar",
        title: scholar.name,
        periodLabel: `${scholar.lifespanHijri} / M. ${scholar.lifespanMiladi} · ${scholar.originCity}`,
        content: `${scholar.summary}\n\nYöntem ve Katkısı: ${scholar.methodology}`,
        sources:
          scholar.majorWorks.length > 0
            ? scholar.majorWorks.map((w) => `${w.title} — ${w.sourceLabel} (${w.url})`)
            : [scholar.magnumOpus],
        userAnnotation: "",
        savedAt: new Date().toISOString(),
        queryRef: `${scholar.name} ve başyapıtı ${scholar.magnumOpus} hakkında derinlemesine inceleme hazırla.`,
      };
      return [next, ...prev];
    });
  };

  const handleAddCustomNote = (note: {
    title: string;
    periodLabel: string;
    content: string;
    source: string;
  }) => {
    const entry: NotebookEntry = {
      id: `note-${Date.now()}`,
      kind: "custom",
      title: note.title,
      periodLabel: note.periodLabel,
      content: note.content,
      sources: note.source ? [note.source] : [],
      userAnnotation: "",
      savedAt: new Date().toISOString(),
    };
    setNotebookEntries((prev) => [entry, ...prev]);
  };

  const handleUpdateAnnotation = (id: string, annotation: string) => {
    setNotebookEntries((prev) =>
      prev.map((item) => (item.id === id ? { ...item, userAnnotation: annotation } : item))
    );
  };

  const handleDeleteEntry = (id: string) => {
    setNotebookEntries((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1A1918]">
      <Header
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onStartNewResearch={handleStartNewResearch}
        notebookCount={notebookEntries.length}
      />

      <main className="flex-1">
        {activeSection === "research" && (
          <ResearchDesk
            pendingQuery={pendingQuery}
            focusTrigger={focusTrigger}
            savedReportIds={savedIds}
            onSaveReport={handleSaveReport}
            onSaveReportWithNotes={handleSaveReportWithNotes}
            onNavigateSection={(sec) => {
              setActiveSection(sec);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {activeSection === "chronology" && (
          <ChronologyView
            onLaunchResearch={handleLaunchResearch}
            savedIds={savedIds}
            onBookmarkEvent={handleBookmarkEvent}
          />
        )}

        {activeSection === "dynasties" && (
          <DynastyAtlasView onLaunchResearch={handleLaunchResearch} />
        )}

        {activeSection === "scholars" && (
          <ScholarsCatalogView
            onLaunchResearch={handleLaunchResearch}
            savedIds={savedIds}
            onBookmarkScholar={handleBookmarkScholar}
          />
        )}

        {activeSection === "ottoman" && (
          <OttomanStudioView onSaveToNotebook={handleAddCustomNote} />
        )}

        {activeSection === "notebook" && (
          <NotebookView
            entries={notebookEntries}
            onAddCustomNote={handleAddCustomNote}
            onUpdateAnnotation={handleUpdateAnnotation}
            onDeleteEntry={handleDeleteEntry}
            onLaunchResearch={handleLaunchResearch}
          />
        )}
      </main>

      <footer className="border-t border-stone-200 bg-[#FAF9F6] mt-16">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-500">
          <div>
            <span className="font-serif text-base font-semibold text-[#1A1918] mr-2.5">
              Mizanü't-Tarih
            </span>
            <span>İslam Tarihi Araştırma Arşivi ve Kaynak Kütüphanesi</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => {
                setActiveSection("research");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="hover:text-[#1B3B6F] transition-colors cursor-pointer"
            >
              Araştırma Masası
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection("chronology");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="hover:text-[#1B3B6F] transition-colors cursor-pointer"
            >
              Kronoloji
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection("dynasties");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="hover:text-[#1B3B6F] transition-colors cursor-pointer"
            >
              Hanedan Atlası
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection("scholars");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="hover:text-[#1B3B6F] transition-colors cursor-pointer"
            >
              Alimler
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection("ottoman");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="hover:text-[#1B3B6F] transition-colors cursor-pointer"
            >
              Osmanlıca Atölyesi
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
