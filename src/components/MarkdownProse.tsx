import React from "react";
import {
  DEFAULT_READING_THEME,
  READING_FONT_STYLES,
  READING_PAPER_THEMES,
  type ReadingThemeConfig,
} from "../data/readingThemes";

interface MarkdownProseProps {
  content: string;
  dropCapFirstParagraph?: boolean;
  readingTheme?: ReadingThemeConfig;
}

function renderInlineFormatting(
  text: string,
  strongClass: string,
  emClass: string
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIndex = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={`b-${keyIndex++}`} className={strongClass}>
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={`i-${keyIndex++}`} className={emClass}>
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function MarkdownProse({
  content,
  dropCapFirstParagraph = true,
  readingTheme = DEFAULT_READING_THEME,
}: MarkdownProseProps) {
  const paper = READING_PAPER_THEMES[readingTheme.paper];
  const font = READING_FONT_STYLES[readingTheme.font];
  const bodySizeClass = font.sizeScale[readingTheme.size];

  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let paragraphBuffer: string[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];
  let hasRenderedFirstParagraph = false;
  let blockKey = 0;

  const flushParagraph = () => {
    if (paragraphBuffer.length === 0) return;
    const text = paragraphBuffer.join(" ").trim();
    paragraphBuffer = [];
    if (!text) return;

    const applyDropCap = dropCapFirstParagraph && !hasRenderedFirstParagraph && text.length > 60;
    hasRenderedFirstParagraph = true;

    blocks.push(
      <p
        key={`p-${blockKey++}`}
        className={`${font.bodyFontClass} ${bodySizeClass} ${paper.bodyClass} mb-5 ${
          applyDropCap ? `reading-dropcap ${paper.dropCapClass}` : ""
        }`}
      >
        {renderInlineFormatting(text, paper.strongClass, paper.emClass)}
      </p>
    );
  };

  const flushUnorderedList = () => {
    if (listItems.length === 0) return;
    const items = [...listItems];
    listItems = [];
    blocks.push(
      <ul
        key={`ul-${blockKey++}`}
        className={`space-y-2.5 mb-6 pl-5 list-disc ${paper.listMarkerClass}`}
      >
        {items.map((item, idx) => (
          <li
            key={idx}
            className={`${font.bodyFontClass} ${bodySizeClass} ${paper.bodyClass} pl-1`}
          >
            {renderInlineFormatting(item, paper.strongClass, paper.emClass)}
          </li>
        ))}
      </ul>
    );
  };

  const flushOrderedList = () => {
    if (orderedItems.length === 0) return;
    const items = [...orderedItems];
    orderedItems = [];
    blocks.push(
      <ol
        key={`ol-${blockKey++}`}
        className={`space-y-2.5 mb-6 pl-5 list-decimal marker:font-mono marker:text-xs ${paper.listMarkerClass}`}
      >
        {items.map((item, idx) => (
          <li
            key={idx}
            className={`${font.bodyFontClass} ${bodySizeClass} ${paper.bodyClass} pl-1`}
          >
            {renderInlineFormatting(item, paper.strongClass, paper.emClass)}
          </li>
        ))}
      </ol>
    );
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushUnorderedList();
      flushOrderedList();
      continue;
    }

    if (line.startsWith("### ")) {
      flushParagraph();
      flushUnorderedList();
      flushOrderedList();
      blocks.push(
        <h3
          key={`h3-${blockKey++}`}
          className={`${font.headingFontClass} text-xl font-semibold ${paper.headingClass} mt-8 mb-3 tracking-tight`}
        >
          {renderInlineFormatting(line.slice(4), paper.strongClass, paper.emClass)}
        </h3>
      );
      continue;
    }

    if (line.startsWith("## ") || line.startsWith("# ")) {
      flushParagraph();
      flushUnorderedList();
      flushOrderedList();
      const headingText = line.replace(/^#{1,2}\s+/, "");
      blocks.push(
        <h2
          key={`h2-${blockKey++}`}
          className={`${font.headingFontClass} text-2xl sm:text-[26px] font-semibold ${paper.headingClass} mt-9 mb-3.5 pt-5 border-t ${paper.dividerClass} tracking-tight`}
        >
          {renderInlineFormatting(headingText, paper.strongClass, paper.emClass)}
        </h2>
      );
      continue;
    }

    if (/^[-*•]\s+/.test(line)) {
      flushParagraph();
      flushOrderedList();
      listItems.push(line.replace(/^[-*•]\s+/, ""));
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      flushParagraph();
      flushUnorderedList();
      orderedItems.push(line.replace(/^\d+\.\s+/, ""));
      continue;
    }

    if (line.startsWith("> ")) {
      flushParagraph();
      flushUnorderedList();
      flushOrderedList();
      blocks.push(
        <blockquote
          key={`bq-${blockKey++}`}
          className={`my-7 py-5 border-y ${paper.dividerClass} ${font.quoteFontClass} italic text-xl ${paper.quoteClass} leading-relaxed`}
        >
          {renderInlineFormatting(line.slice(2), paper.strongClass, paper.emClass)}
        </blockquote>
      );
      continue;
    }

    flushUnorderedList();
    flushOrderedList();
    paragraphBuffer.push(line);
  }

  flushParagraph();
  flushUnorderedList();
  flushOrderedList();

  return <div className="max-w-[68ch]">{blocks}</div>;
}
