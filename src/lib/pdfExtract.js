import * as pdfjsLib from 'pdfjs-dist';
import PDFWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = PDFWorker;

export async function extractMarkdownFromPDF(file, onProgress) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const numPages = pdf.numPages;
  const pages = [];

  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const lines = groupItemsIntoLines(textContent.items);
    pages.push(linesToMarkdown(lines));
    onProgress(Math.round((i / numPages) * 100));
  }

  return pages.join('\n\n---\n\n');
}

export async function getPDFPageCount(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  return pdf.numPages;
}

function groupItemsIntoLines(items) {
  const lineMap = new Map();

  for (const item of items) {
    if (!item.str || !item.str.trim()) continue;
    const y = Math.round(item.transform[5]);
    if (!lineMap.has(y)) lineMap.set(y, []);
    lineMap.get(y).push({ text: item.str, x: item.transform[4], h: item.height ?? 0 });
  }

  return [...lineMap.keys()]
    .sort((a, b) => b - a)
    .map(y => {
      const sorted = lineMap.get(y).sort((a, b) => a.x - b.x);
      return {
        text: sorted.map(i => i.text).join(' ').trim(),
        h: Math.max(...sorted.map(i => i.h)),
      };
    })
    .filter(l => l.text);
}

function linesToMarkdown(lines) {
  const out = [];

  for (const { text, h } of lines) {
    if (h >= 18) { out.push(`# ${text}`, ''); continue; }
    if (h >= 14) { out.push(`## ${text}`, ''); continue; }
    if (h >= 12) { out.push(`### ${text}`, ''); continue; }

    if (text === text.toUpperCase() && /[A-Z]{2,}/.test(text) && text.length < 80) {
      out.push(`## ${text}`, ''); continue;
    }

    if (/^\d+[\.\)]\s+/.test(text)) { out.push(text); continue; }

    if (/^[•·◦▪▸\-\*►➤]\s+/.test(text)) {
      out.push(`- ${text.replace(/^[•·◦▪▸\-\*►➤]\s+/, '')}`); continue;
    }

    out.push(text);
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
