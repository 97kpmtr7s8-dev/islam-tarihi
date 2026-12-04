import type { Content, TDocumentDefinitions, TVirtualFileSystem } from "pdfmake/interfaces";
import type { NotebookEntry } from "../types/research";

export const NOTEBOOK_KIND_LABELS: Record<NotebookEntry["kind"], string> = {
  report: "Araştırma Dosyası",
  event: "Kronoloji Kaydı",
  scholar: "Alim Profili",
  custom: "Kişisel Not",
};

interface ExportOptions {
  scopeLabel?: string;
  fileBaseName?: string;
}

function slugifyTurkish(input: string): string {
  const map: Record<string, string> = {
    ç: "c",
    Ç: "c",
    ğ: "g",
    Ğ: "g",
    ı: "i",
    İ: "i",
    ö: "o",
    Ö: "o",
    ş: "s",
    Ş: "s",
    ü: "u",
    Ü: "u",
    â: "a",
    Â: "a",
    î: "i",
    Î: "i",
    û: "u",
    Û: "u",
  };
  const replaced = input.replace(/[çÇğĞıİöÖşŞüÜâÂîÎûÛ]/g, (ch) => map[ch] ?? ch);
  const cleaned = replaced
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return cleaned || "arastirma-kaydi";
}

function getDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function resolveFileBaseName(entries: NotebookEntry[], customBase?: string): string {
  if (customBase) return slugifyTurkish(customBase);
  if (entries.length === 1) {
    return `mizan-ut-tarih-${slugifyTurkish(entries[0].title)}`;
  }
  return `mizan-ut-tarih-arastirma-defteri-${getDateStamp()}`;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates and downloads a Markdown (.md) file for one or more notebook entries.
 */
export function exportEntriesToMarkdown(
  entries: NotebookEntry[],
  options: ExportOptions = {}
): void {
  if (entries.length === 0) return;

  const exportDate = new Date().toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const isSingle = entries.length === 1;
  const lines: string[] = isSingle
    ? [
        `# ${entries[0].title}`,
        `> Mizanü't-Tarih Araştırma Defteri · Dışa Aktarım: ${exportDate}`,
        "",
      ]
    : [
        "# Mizanü't-Tarih — Kişisel Araştırma Defteri",
        `Dışa Aktarım Tarihi: ${exportDate}`,
        `Kayıt Sayısı: ${entries.length}${options.scopeLabel ? ` (${options.scopeLabel})` : ""}`,
        "",
        "---",
        "",
      ];

  entries.forEach((entry, index) => {
    const savedDate = new Date(entry.savedAt).toLocaleDateString("tr-TR");
    if (!isSingle) {
      lines.push(`## ${index + 1}. ${entry.title}`);
    }
    lines.push(`- **Tür:** ${NOTEBOOK_KIND_LABELS[entry.kind]}`);
    lines.push(`- **Dönem:** ${entry.periodLabel}`);
    lines.push(`- **Kayıt Tarihi:** ${savedDate}`);
    if (entry.sources.length > 0) {
      lines.push(`- **Kaynaklar:** ${entry.sources.join("; ")}`);
    }
    lines.push("");
    lines.push(entry.content.trim());
    if (entry.userAnnotation.trim()) {
      lines.push("");
      lines.push(`> **Kişisel Dipnot:** ${entry.userAnnotation.trim()}`);
    }
    if (!isSingle && index < entries.length - 1) {
      lines.push("");
      lines.push("---");
      lines.push("");
    }
  });

  const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
  const filename = `${resolveFileBaseName(entries, options.fileBaseName)}.md`;
  triggerBlobDownload(blob, filename);
}

type InlineRun = {
  text: string;
  bold?: boolean;
  italics?: boolean;
  color?: string;
};

/**
 * Parses inline markdown (**bold**, *italic*, [label](url), `code`) into pdfmake text segments.
 */
function parseInlineMarkdown(text: string): string | { text: InlineRun[] } {
  const cleaned = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  const parts = cleaned.split(tokenRegex).filter((part) => part.length > 0);

  if (parts.length <= 1) {
    return cleaned.replace(/\*\*|\*|`/g, "");
  }

  return {
    text: parts.map((part): InlineRun => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return { text: part.slice(2, -2), bold: true };
      }
      if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
        return { text: part.slice(1, -1), italics: true };
      }
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return { text: part.slice(1, -1), color: "#1B3B6F" };
      }
      return { text: part };
    }),
  };
}

/**
 * Converts Markdown prose stored in notebook entries into structured pdfmake blocks.
 */
function markdownToPdfBlocks(markdown: string): Content[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: Content[] = [];
  let bulletBuffer: Content[] = [];
  let paragraphBuffer: string[] = [];

  const flushParagraph = () => {
    if (paragraphBuffer.length === 0) return;
    const joined = paragraphBuffer.join(" ").trim();
    paragraphBuffer = [];
    if (!joined) return;
    const parsed = parseInlineMarkdown(joined);
    if (typeof parsed === "string") {
      blocks.push({ text: parsed, style: "bodyText", margin: [0, 0, 0, 6] });
    } else {
      blocks.push({ text: parsed.text, style: "bodyText", margin: [0, 0, 0, 6] });
    }
  };

  const flushBullets = () => {
    if (bulletBuffer.length === 0) return;
    blocks.push({
      ul: bulletBuffer,
      style: "bodyText",
      margin: [6, 2, 0, 8],
    });
    bulletBuffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushBullets();
      continue;
    }

    if (/^---+$|^\*\*\*+$/.test(line)) {
      flushParagraph();
      flushBullets();
      blocks.push({
        canvas: [
          {
            type: "line",
            x1: 0,
            y1: 0,
            x2: 499,
            y2: 0,
            lineWidth: 0.5,
            lineColor: "#E5E2DC",
          },
        ],
        margin: [0, 4, 0, 8],
      });
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushBullets();
      const level = headingMatch[1].length;
      const headingText = headingMatch[2].replace(/\*\*/g, "").trim();
      blocks.push({
        text: headingText,
        style: level <= 2 ? "subHeading" : "minorHeading",
        margin: [0, 8, 0, 4],
      });
      continue;
    }

    const quoteMatch = line.match(/^>\s*(.+)$/);
    if (quoteMatch) {
      flushParagraph();
      flushBullets();
      const parsedQuote = parseInlineMarkdown(quoteMatch[1]);
      blocks.push({
        table: {
          widths: ["*"],
          body: [
            [
              {
                text: typeof parsedQuote === "string" ? parsedQuote : parsedQuote.text,
                style: "quoteText",
                margin: [8, 4, 6, 4],
              },
            ],
          ],
        },
        layout: {
          hLineWidth: () => 0,
          vLineWidth: (i: number) => (i === 0 ? 2 : 0),
          vLineColor: () => "#9A6324",
          paddingLeft: () => 2,
          paddingRight: () => 2,
          paddingTop: () => 0,
          paddingBottom: () => 0,
        },
        margin: [0, 2, 0, 8],
      });
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/) || line.match(/^\d+\.\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      bulletBuffer.push(parseInlineMarkdown(bulletMatch[1]));
      continue;
    }

    flushBullets();
    paragraphBuffer.push(line);
  }

  flushParagraph();
  flushBullets();

  return blocks;
}

type PdfMakeInstance = {
  addVirtualFileSystem?: (vfs: TVirtualFileSystem) => void;
  vfs?: TVirtualFileSystem;
  createPdf: (docDefinition: TDocumentDefinitions) => {
    getBlob: () => Promise<Blob>;
  };
};

let cachedPdfMake: PdfMakeInstance | null = null;

async function loadPdfMake(): Promise<PdfMakeInstance> {
  if (cachedPdfMake) return cachedPdfMake;

  const [pdfMakeMod, vfsMod] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);

  const pdfMakeInstance = (
    "default" in pdfMakeMod && pdfMakeMod.default ? pdfMakeMod.default : pdfMakeMod
  ) as unknown as PdfMakeInstance;

  const rawVfs = (
    "default" in vfsMod && vfsMod.default ? vfsMod.default : vfsMod
  ) as Record<string, unknown>;

  const vfs = (
    rawVfs.pdfMake &&
    typeof rawVfs.pdfMake === "object" &&
    "vfs" in (rawVfs.pdfMake as Record<string, unknown>)
      ? (rawVfs.pdfMake as { vfs: TVirtualFileSystem }).vfs
      : rawVfs
  ) as TVirtualFileSystem;

  if (typeof pdfMakeInstance.addVirtualFileSystem === "function") {
    pdfMakeInstance.addVirtualFileSystem(vfs);
  } else {
    pdfMakeInstance.vfs = vfs;
  }

  cachedPdfMake = pdfMakeInstance;
  return pdfMakeInstance;
}

/**
 * Generates and downloads a formatted, Turkish-character-safe archival PDF (.pdf)
 * for one or more notebook entries.
 */
export async function exportEntriesToPdf(
  entries: NotebookEntry[],
  options: ExportOptions = {}
): Promise<void> {
  if (entries.length === 0) return;

  const pdfMake = await loadPdfMake();
  const exportDate = new Date().toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const isSingle = entries.length === 1;

  const docContent: Content[] = [
    {
      text: "MİZANÜ'T-TARİH · İSLAM TARİHİ ARAŞTIRMA ARŞİVİ",
      fontSize: 8,
      bold: true,
      color: "#9A6324",
      characterSpacing: 1.2,
      margin: [0, 0, 0, 4],
    },
    {
      text: isSingle ? entries[0].title : "Kişisel Araştırma Defteri",
      fontSize: 20,
      bold: true,
      color: "#1B3B6F",
      margin: [0, 0, 0, 4],
    },
    {
      text: isSingle
        ? `${NOTEBOOK_KIND_LABELS[entries[0].kind]}  ·  ${entries[0].periodLabel}  ·  Dışa Aktarım: ${exportDate}`
        : `Dışa Aktarım: ${exportDate}  ·  ${entries.length} Kayıt${
            options.scopeLabel ? ` (${options.scopeLabel})` : ""
          }`,
      fontSize: 9,
      color: "#57534E",
      margin: [0, 0, 0, 12],
    },
    {
      canvas: [
        {
          type: "line",
          x1: 0,
          y1: 0,
          x2: 499,
          y2: 0,
          lineWidth: 1.2,
          lineColor: "#1B3B6F",
        },
      ],
      margin: [0, 0, 0, 16],
    },
  ];

  entries.forEach((entry, index) => {
    const savedDate = new Date(entry.savedAt).toLocaleDateString("tr-TR");
    const entryBlocks: Content[] = [];

    if (!isSingle) {
      entryBlocks.push({
        text: `${String(index + 1).padStart(2, "0")}  ·  ${NOTEBOOK_KIND_LABELS[
          entry.kind
        ].toUpperCase()}  ·  ${entry.periodLabel}  ·  ${savedDate}`,
        fontSize: 8,
        bold: true,
        color: "#9A6324",
        margin: [0, index === 0 ? 0 : 12, 0, 3],
      });
      entryBlocks.push({
        text: entry.title,
        fontSize: 14,
        bold: true,
        color: "#1A1918",
        margin: [0, 0, 0, 8],
      });
    }

    entryBlocks.push(...markdownToPdfBlocks(entry.content));

    if (entry.sources.length > 0) {
      entryBlocks.push({
        text: [
          { text: "Kaynaklar: ", bold: true, color: "#44403C" },
          { text: entry.sources.join(" · "), italics: true, color: "#57534E" },
        ],
        fontSize: 8.5,
        lineHeight: 1.4,
        margin: [0, 4, 0, 6],
      });
    }

    if (entry.userAnnotation.trim()) {
      entryBlocks.push({
        table: {
          widths: ["*"],
          body: [
            [
              {
                stack: [
                  {
                    text: "KİŞİSEL DİPNOT",
                    fontSize: 7.5,
                    bold: true,
                    color: "#1B3B6F",
                    characterSpacing: 0.8,
                    margin: [0, 0, 0, 3],
                  },
                  {
                    text: entry.userAnnotation.trim(),
                    fontSize: 9.5,
                    color: "#292524",
                    lineHeight: 1.45,
                  },
                ],
                fillColor: "#F7F5F0",
                margin: [8, 7, 8, 7],
              },
            ],
          ],
        },
        layout: {
          hLineWidth: () => 0.5,
          hLineColor: () => "#E5E2DC",
          vLineWidth: (i: number) => (i === 0 ? 2.5 : 0.5),
          vLineColor: (i: number) => (i === 0 ? "#1B3B6F" : "#E5E2DC"),
        },
        margin: [0, 4, 0, 8],
      });
    }

    if (!isSingle && index < entries.length - 1) {
      entryBlocks.push({
        canvas: [
          {
            type: "line",
            x1: 0,
            y1: 0,
            x2: 499,
            y2: 0,
            lineWidth: 0.6,
            lineColor: "#D6D3CD",
          },
        ],
        margin: [0, 8, 0, 6],
      });
    }

    docContent.push(...entryBlocks);
  });

  const docDefinition: TDocumentDefinitions = {
    pageSize: "A4",
    pageMargins: [48, 56, 48, 52],
    info: {
      title: isSingle ? entries[0].title : "Mizanü't-Tarih — Kişisel Araştırma Defteri",
      author: "Mizanü't-Tarih Araştırma Arşivi",
      subject: "İslam Tarihi Araştırma Notları",
      creator: "Mizanü't-Tarih",
    },
    header: (currentPage: number) => {
      if (currentPage === 1) return { text: "" };
      return {
        columns: [
          {
            text: "MİZANÜ'T-TARİH · ARAŞTIRMA DEFTERİ",
            fontSize: 7.5,
            color: "#78716C",
            characterSpacing: 0.8,
          },
          {
            text: isSingle ? entries[0].title : exportDate,
            fontSize: 7.5,
            color: "#78716C",
            alignment: "right",
          },
        ],
        margin: [48, 24, 48, 0],
      };
    },
    footer: (currentPage: number, pageCount: number) => ({
      columns: [
        {
          text: `Mizanü't-Tarih Arşivi · ${exportDate}`,
          fontSize: 8,
          color: "#78716C",
        },
        {
          text: `Sayfa ${currentPage} / ${pageCount}`,
          fontSize: 8,
          color: "#78716C",
          alignment: "right",
        },
      ],
      margin: [48, 16, 48, 0],
    }),
    content: docContent,
    defaultStyle: {
      font: "Roboto",
      fontSize: 10,
      color: "#292524",
      lineHeight: 1.5,
    },
    styles: {
      bodyText: {
        fontSize: 10,
        color: "#292524",
        lineHeight: 1.5,
      },
      subHeading: {
        fontSize: 11.5,
        bold: true,
        color: "#1B3B6F",
      },
      minorHeading: {
        fontSize: 10.5,
        bold: true,
        color: "#44403C",
      },
      quoteText: {
        fontSize: 9.5,
        italics: true,
        color: "#57534E",
        lineHeight: 1.45,
      },
    },
  };

  const pdfDoc = pdfMake.createPdf(docDefinition);
  const blob = await pdfDoc.getBlob();
  const filename = `${resolveFileBaseName(entries, options.fileBaseName)}.pdf`;
  triggerBlobDownload(blob, filename);
}
