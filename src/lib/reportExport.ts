import type { ResearchReport } from "../types/research";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function markdownToSimpleHtml(md: string): string {
  return md
    .split("\n\n")
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";
      if (trimmed.startsWith("### ")) {
        return `<h3 style="font-size:15px;color:#1B3B6F;margin-top:16px;">${escapeHtml(trimmed.slice(4))}</h3>`;
      }
      if (trimmed.startsWith("## ")) {
        return `<h2 style="font-size:18px;color:#1B3B6F;border-bottom:1px solid #d6d3d1;padding-bottom:4px;margin-top:20px;">${escapeHtml(trimmed.slice(3))}</h2>`;
      }
      if (trimmed.startsWith("- ")) {
        const items = trimmed
          .split("\n")
          .map((line) => `<li>${escapeHtml(line.replace(/^- /, ""))}</li>`)
          .join("");
        return `<ul>${items}</ul>`;
      }
      return `<p style="line-height:1.65;margin:10px 0;">${escapeHtml(trimmed)}</p>`;
    })
    .join("\n");
}

function buildReportHtmlDocument(report: ResearchReport): string {
  const datesHtml =
    report.meta.keyDates && report.meta.keyDates.length > 0
      ? `<h3>Önemli Tarihler</h3><ul>${report.meta.keyDates
          .map((d) => `<li><strong>${escapeHtml(d.hijri)} / M. ${escapeHtml(d.miladi)}:</strong> ${escapeHtml(d.label)}</li>`)
          .join("")}</ul>`
      : "";

  const sourcesHtml =
    report.meta.classicalSources && report.meta.classicalSources.length > 0
      ? `<h3>Klasik ve Akademik Kaynaklar</h3><ul>${report.meta.classicalSources
          .map((s) => `<li><strong>${escapeHtml(s.author)}</strong> — <em>${escapeHtml(s.work)}</em>${s.note ? `: ${escapeHtml(s.note)}` : ""}</li>`)
          .join("")}</ul>`
      : "";

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(report.meta.title)}</title>
<style>
  body { font-family: Georgia, "Times New Roman", serif; color: #1A1918; max-width: 780px; margin: 32px auto; padding: 0 20px; }
  h1 { font-size: 26px; color: #1B3B6F; margin-bottom: 6px; }
  .meta { font-size: 12px; color: #57534e; border-bottom: 1px solid #d6d3d1; padding-bottom: 12px; margin-bottom: 18px; }
  blockquote { border-left: 3px solid #1B3B6F; padding-left: 14px; font-style: italic; color: #44403c; margin: 16px 0; }
</style>
</head>
<body>
  <h1>${escapeHtml(report.meta.title)}</h1>
  <div class="meta">Mizanü't-Tarih Araştırma Dosyası · ${escapeHtml(report.meta.periodLabel || "İslam Tarihi")}</div>
  ${report.meta.pullQuote ? `<blockquote>“${escapeHtml(report.meta.pullQuote)}”</blockquote>` : ""}
  ${markdownToSimpleHtml(report.markdown)}
  ${datesHtml}
  ${sourcesHtml}
</body>
</html>`;
}

export function downloadReportAsWord(report: ResearchReport): void {
  const html = buildReportHtmlDocument(report);
  const blob = new Blob(["\ufeff", html], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const slug = (report.meta.title || "arastirma-dosyasi")
    .toLocaleLowerCase("tr-TR")
    .replace(/[^a-z0-9ğüşıöç]+/gi, "-")
    .replace(/^-|-$/g, "");
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug || "mizan-arastirma"}.doc`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printReportAsPdf(report: ResearchReport): void {
  const html = buildReportHtmlDocument(report);
  const win = window.open("", "_blank");
  if (!win) {
    window.print();
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 350);
}