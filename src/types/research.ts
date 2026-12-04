export type ActiveSection =
  | "research"
  | "chronology"
  | "dynasties"
  | "scholars"
  | "ottoman"
  | "notebook";

export type ResearchLens = "general" | "sources" | "comparative" | "chronology";

export interface ResearchKeyDate {
  hijri: string;
  miladi: string;
  label: string;
}

export interface ClassicalSourceRef {
  author: string;
  work: string;
  note: string;
}

export interface ResearchMeta {
  title: string;
  subtitle?: string;
  periodLabel?: string;
  pullQuote?: string;
  keyDates?: ResearchKeyDate[];
  classicalSources?: ClassicalSourceRef[];
  keyFigures?: string[];
  followUpQuestions?: string[];
}

export interface WebSourceRef {
  title: string;
  uri: string;
}

export interface TdvSourceRef {
  title: string;
  uri: string;
  description: string;
}

export interface ResearchReport {
  id: string;
  query: string;
  lens: ResearchLens;
  era: string;
  markdown: string;
  meta: ResearchMeta;
  webSources: WebSourceRef[];
  tdvSources?: TdvSourceRef[];
  tdvSearchUrl?: string;
  generatedAt: string;
}

export interface EraDefinition {
  id: string;
  index: string;
  name: string;
  spanMiladi: string;
  spanHijri: string;
  summary: string;
}

export interface TimelineEvent {
  id: string;
  accessionCode: string;
  yearMiladi: number;
  yearMiladiLabel: string;
  yearHijriLabel: string;
  title: string;
  eraId: string;
  location: string;
  summary: string;
  significance: string;
  keyFigures: string[];
  primarySources: string[];
}

export interface DynastyProfile {
  id: string;
  accessionCode: string;
  name: string;
  spanMiladi: string;
  spanHijri: string;
  capitals: string[];
  founder: string;
  region: string;
  governance: string;
  intellectualLegacy: string;
  architecturalSignature: string;
  turningPoint: string;
  keyFigures: string[];
}

export type ScholarDiscipline =
  | "Tümü"
  | "Dört Mezhep İmamı"
  | "Hadis ve Sünnet"
  | "Tarihçilik"
  | "Felsefe ve Kelam"
  | "Matematik ve Astronomi"
  | "Tıp ve Doğa Bilimleri"
  | "Coğrafya ve Seyahat";

export interface ScholarBookRef {
  title: string;
  note: string;
  url: string;
  sourceLabel: string;
}

export interface ScholarProfile {
  id: string;
  accessionCode: string;
  name: string;
  fullName: string;
  lifespanMiladi: string;
  lifespanHijri: string;
  discipline: Exclude<ScholarDiscipline, "Tümü">;
  originCity: string;
  magnumOpus: string;
  majorWorks: ScholarBookRef[];
  summary: string;
  methodology: string;
  quote: string;
}

export interface CivilizationCenter {
  id: string;
  name: string;
  region: string;
  goldenEra: string;
  x: number;
  y: number;
  institutions: string[];
  notableScholars: string[];
  description: string;
}

export interface DynastyComparisonResult {
  dynastyA: string;
  dynastyB: string;
  headline: string;
  synthesis: string;
  dimensions: Array<{
    criterion: string;
    firstValue: string;
    secondValue: string;
  }>;
  recommendedReading: string[];
}

export interface NotebookEntry {
  id: string;
  kind: "report" | "event" | "scholar" | "custom";
  title: string;
  periodLabel: string;
  content: string;
  sources: string[];
  userAnnotation: string;
  savedAt: string;
  queryRef?: string;
}

export interface OttomanAnalysisResult {
  inputText: string;
  direction: "to-ottoman" | "to-latin";
  ottomanScript: string;
  latinReading: string;
  modernMeaning: string;
  etymologyNote: string;
  letterBreakdown: Array<{
    letter: string;
    name: string;
    role: string;
  }>;
  orthographyNotes: string[];
}

export interface BookOverviewResult {
  bookTitle: string;
  authorName: string;
  summary: string;
  tdvReference?: {
    title: string;
    uri: string;
  };
}

export interface OttomanManuscriptSample {
  title: string;
  documentType: string;
  eraLabel: string;
  scriptStyle: string;
  ottomanManuscript: string;
  archivalNote: string;
}

export interface OttomanTranscriptionResult {
  detectedScript: string;
  ottomanText: string;
  academicTranscription: string;
  modernTurkish: string;
  lineByLine: Array<{
    ottoman: string;
    transcription: string;
    modern: string;
  }>;
  glossary: Array<{
    term: string;
    reading: string;
    meaning: string;
  }>;
  paleographyNotes: string[];
}

export type MarginNoteCategory = "derkenar" | "kaynak" | "mukayese" | "soru";

export interface ManuscriptMarginNote {
  id: string;
  blockId: string | null;
  blockNumber: number | null;
  blockExcerpt: string;
  category: MarginNoteCategory;
  text: string;
  createdAt: string;
}

export interface OttomanDictionaryEntry {
  query: string;
  ottomanScript: string;
  latinReading: string;
  origin: string;
  root?: string;
  partOfSpeech: string;
  contextualMeaning?: string;
  definitions: string[];
  relatedTerms: Array<{
    ottoman: string;
    latin: string;
    gloss: string;
  }>;
  usageExample?: string;
  historicalNote?: string;
  tdvSearchUrl: string;
  sourceKind: "instant" | "contextual";
}




