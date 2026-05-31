import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { marked } from 'marked';
import * as pdfjsLib from 'pdfjs-dist';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import './App.css';

import PDFWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = PDFWorker;

marked.use({ breaks: true, gfm: true });

// ─── PDF text extraction ──────────────────────────────────────────────────────

async function extractMarkdownFromPDF(file, onProgress) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const numPages = pdf.numPages;
  const pages = [];

  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();

    // Group text items by rounded y-coordinate (PDF y=0 is bottom)
    const lineMap = new Map();
    for (const item of textContent.items) {
      if (!item.str || !item.str.trim()) continue;
      const y = Math.round(item.transform[5]);
      if (!lineMap.has(y)) lineMap.set(y, []);
      lineMap.get(y).push({ text: item.str, x: item.transform[4], h: item.height ?? 0 });
    }

    const sortedYs = [...lineMap.keys()].sort((a, b) => b - a);
    const lines = sortedYs.map(y => {
      const items = lineMap.get(y).sort((a, b) => a.x - b.x);
      return {
        text: items.map(i => i.text).join(' ').trim(),
        h: Math.max(...items.map(i => i.h)),
      };
    }).filter(l => l.text);

    pages.push(linesToMarkdown(lines));
    onProgress(Math.round((i / numPages) * 100));
  }

  return pages.join('\n\n---\n\n');
}

function linesToMarkdown(lines) {
  const out = [];
  for (const { text, h } of lines) {
    // Large font height → heading
    if (h >= 18) { out.push(`# ${text}`, ''); continue; }
    if (h >= 14) { out.push(`## ${text}`, ''); continue; }
    if (h >= 12) { out.push(`### ${text}`, ''); continue; }

    // ALL CAPS short line → heading fallback
    if (text === text.toUpperCase() && /[A-Z]{2,}/.test(text) && text.length < 80) {
      out.push(`## ${text}`, ''); continue;
    }

    // Numbered list
    if (/^\d+[\.\)]\s+/.test(text)) { out.push(text); continue; }

    // Bullet list
    if (/^[•·◦▪▸\-\*►➤]\s+/.test(text)) {
      out.push(`- ${text.replace(/^[•·◦▪▸\-\*►➤]\s+/, '')}`); continue;
    }

    out.push(text);
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// ─── PDF generation ───────────────────────────────────────────────────────────

async function renderToPDF(markdownContent) {
  // Build a light-theme off-screen clone for clean PDF output
  const wrapper = document.createElement('div');
  wrapper.style.cssText = [
    'position:fixed', 'left:-9999px', 'top:0',
    'width:760px', 'padding:48px 56px',
    'background:#ffffff', 'color:#1f2328',
    "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif",
    'font-size:16px', 'line-height:1.6', 'box-sizing:border-box',
  ].join(';');

  const inner = document.createElement('div');
  inner.className = 'pdf-markdown';
  inner.innerHTML = marked.parse(markdownContent);
  wrapper.appendChild(inner);
  document.body.appendChild(wrapper);

  // Inject print stylesheet into the wrapper
  injectPrintStyles(inner);

  const canvas = await html2canvas(wrapper, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    width: wrapper.offsetWidth,
    windowWidth: wrapper.offsetWidth,
  });
  document.body.removeChild(wrapper);

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const marginMM = 0;
  const pdfW = pdf.internal.pageSize.getWidth() - marginMM * 2;
  const pdfH = pdf.internal.pageSize.getHeight() - marginMM * 2;
  const scale = pdfW / canvas.width; // mm per pixel
  const pageHeightPx = pdfH / scale;

  let startY = 0;
  while (startY < canvas.height) {
    if (startY > 0) pdf.addPage();
    const sliceH = Math.min(pageHeightPx, canvas.height - startY);
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = sliceH;
    slice.getContext('2d').drawImage(canvas, 0, startY, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
    pdf.addImage(slice.toDataURL('image/jpeg', 0.97), 'JPEG', marginMM, marginMM, pdfW, sliceH * scale);
    startY += pageHeightPx;
  }

  pdf.save('README.pdf');
}

function injectPrintStyles(el) {
  const style = document.createElement('style');
  style.textContent = `
    .pdf-markdown h1,.pdf-markdown h2{border-bottom:1px solid #d0d7de;padding-bottom:.3em;margin-top:1.5em;margin-bottom:.5em}
    .pdf-markdown h1{font-size:2em} .pdf-markdown h2{font-size:1.5em} .pdf-markdown h3{font-size:1.25em}
    .pdf-markdown code{background:#f6f8fa;border:1px solid #d0d7de;border-radius:4px;padding:.2em .4em;font-family:monospace;font-size:87%}
    .pdf-markdown pre{background:#f6f8fa;border:1px solid #d0d7de;border-radius:6px;padding:16px;overflow:auto}
    .pdf-markdown pre code{background:none;border:none;padding:0}
    .pdf-markdown blockquote{border-left:4px solid #d0d7de;color:#656d76;margin:0;padding:0 1em}
    .pdf-markdown table{border-collapse:collapse;width:100%}
    .pdf-markdown th,.pdf-markdown td{border:1px solid #d0d7de;padding:6px 13px}
    .pdf-markdown th{background:#f6f8fa}
    .pdf-markdown a{color:#0969da}
    .pdf-markdown img{max-width:100%}
    .pdf-markdown hr{border:none;border-top:2px solid #d0d7de}
    .pdf-markdown ul,.pdf-markdown ol{padding-left:2em}
    .pdf-markdown li{margin:.25em 0}
  `;
  el.parentNode.insertBefore(style, el);
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [tab, setTab] = useState('md-to-pdf');
  const [mdContent, setMdContent] = useState('');
  const [previewHtml, setPreviewHtml] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [mdOutput, setMdOutput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [toast, setToast] = useState(null);

  const textareaRef = useRef(null);
  const lineNumRef = useRef(null);
  const mdFileRef = useRef(null);
  const pdfFileRef = useRef(null);
  const previewRef = useRef(null);
  const previewTimer = useRef(null);
  const toastTimer = useRef(null);

  // ── toast ──
  const showToast = useCallback((msg, type = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ msg, type });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  // ── live markdown preview (debounced) ──
  useEffect(() => {
    clearTimeout(previewTimer.current);
    previewTimer.current = setTimeout(() => {
      setPreviewHtml(mdContent.trim() ? marked.parse(mdContent) : '');
    }, 200);
    return () => clearTimeout(previewTimer.current);
  }, [mdContent]);

  // ── line numbers ──
  useEffect(() => {
    const ta = textareaRef.current;
    const ln = lineNumRef.current;
    if (!ta || !ln) return;
    const lineCount = (mdContent.match(/\n/g) || []).length + 1;
    ln.textContent = Array.from({ length: lineCount }, (_, i) => i + 1).join('\n');
    ln.scrollTop = ta.scrollTop;
  }, [mdContent]);

  const syncLineScroll = useCallback(() => {
    if (lineNumRef.current && textareaRef.current)
      lineNumRef.current.scrollTop = textareaRef.current.scrollTop;
  }, []);

  const wordCount = useMemo(() => {
    if (!mdContent.trim()) return 0;
    return mdContent.trim().split(/\s+/).length;
  }, [mdContent]);

  // ── handlers: README → PDF tab ──

  const handleMdFileUpload = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setMdContent(ev.target.result);
    reader.readAsText(file);
    e.target.value = '';
  }, []);

  const handleConvertToPDF = useCallback(async () => {
    if (!mdContent.trim()) { showToast('Nothing to convert', 'error'); return; }
    setIsProcessing(true);
    try {
      await renderToPDF(mdContent);
      showToast('PDF downloaded');
    } catch (err) {
      console.error(err);
      showToast('PDF generation failed', 'error');
    } finally {
      setIsProcessing(false);
    }
  }, [mdContent, showToast]);

  // ── handlers: PDF → README tab ──

  const processPDFFile = useCallback(async (file) => {
    if (!file || file.type !== 'application/pdf') {
      showToast('Please drop a PDF file', 'error'); return;
    }
    setPdfFile(file);
    setMdOutput('');
    setProgress(0);
    setIsProcessing(true);
    try {
      // get page count first
      const ab = await file.arrayBuffer();
      const pdfDoc = await pdfjsLib.getDocument({ data: ab }).promise;
      setPageCount(pdfDoc.numPages);

      const result = await extractMarkdownFromPDF(file, setProgress);
      setMdOutput(result);
    } catch (err) {
      console.error(err);
      showToast('Failed to read PDF', 'error');
      setPdfFile(null);
    } finally {
      setIsProcessing(false);
    }
  }, [showToast]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    processPDFFile(file);
  }, [processPDFFile]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => setIsDragging(false), []);

  const handlePDFFileInput = useCallback((e) => {
    const file = e.target.files?.[0];
    if (file) processPDFFile(file);
    e.target.value = '';
  }, [processPDFFile]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(mdOutput);
      showToast('Copied to clipboard');
    } catch {
      showToast('Copy failed', 'error');
    }
  }, [mdOutput, showToast]);

  const handleDownloadMd = useCallback(() => {
    const blob = new Blob([mdOutput], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = pdfFile ? pdfFile.name.replace(/\.pdf$/i, '.md') : 'README.md';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Markdown downloaded');
  }, [mdOutput, pdfFile, showToast]);

  const handleLoadAnother = useCallback(() => {
    setPdfFile(null);
    setMdOutput('');
    setProgress(0);
    setPageCount(0);
  }, []);

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <div className="header-logo">
            <svg width="20" height="20" viewBox="0 0 16 16" fill="#e6edf3" aria-hidden="true">
              <path d="M0 1.75A.75.75 0 0 1 .75 1h4.253c1.227 0 2.317.59 3 1.501A3.743 3.743 0 0 1 11.006 1h4.245a.75.75 0 0 1 .75.75v10.5a.75.75 0 0 1-.75.75h-4.507a2.25 2.25 0 0 0-1.591.659l-.622.621a.75.75 0 0 1-1.06 0l-.622-.621A2.25 2.25 0 0 0 5.258 13H.75a.75.75 0 0 1-.75-.75Zm7.251 10.324.004-5.073-.003-2.253A2.25 2.25 0 0 0 5.003 2.5H1.5v9h3.757a3.75 3.75 0 0 1 1.994.574ZM8.755 4.75l-.004 7.322a3.752 3.752 0 0 1 1.992-.572H14.5v-9h-3.495a2.25 2.25 0 0 0-2.25 2.25Z" />
            </svg>
            <span className="header-title">README-to-PDF</span>
          </div>
          <a
            href="https://github.com/Nightmare33n/README-to-PDF"
            target="_blank"
            rel="noopener noreferrer"
            className="header-link"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
            </svg>
            GitHub
          </a>
        </div>
      </header>

      <main className="main">
        <div className="container">

          {/* Hero */}
          <div className="hero">
            <h1 className="hero-title">README ↔ PDF Converter</h1>
            <p className="hero-sub">Paste markdown or drop a PDF — clean conversion in seconds.</p>
          </div>

          {/* Tabs */}
          <div className="tabs-bar">
            <button
              className={`tab${tab === 'md-to-pdf' ? ' tab--active' : ''}`}
              onClick={() => setTab('md-to-pdf')}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5L14 4.5zm-3 0A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.5h-2z" /></svg>
              README → PDF
            </button>
            <button
              className={`tab${tab === 'pdf-to-md' ? ' tab--active' : ''}`}
              onClick={() => setTab('pdf-to-md')}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M9.293 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4.707A1 1 0 0 0 13.707 4L10 .293A1 1 0 0 0 9.293 0zM9.5 3.5v-2l3 3h-2a1 1 0 0 1-1-1zM4.5 9a.5.5 0 0 1 0-1h7a.5.5 0 0 1 0 1h-7zM4 10.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5zm.5 2.5a.5.5 0 0 1 0-1h4a.5.5 0 0 1 0 1h-4z" /></svg>
              PDF → README
            </button>
          </div>

          {/* ── README → PDF panel ── */}
          {tab === 'md-to-pdf' && (
            <div className="panel">
              <div className="split-layout">
                {/* Editor */}
                <div className="split-pane">
                  <div className="pane-header">
                    <span className="pane-label">Markdown</span>
                    <div className="pane-actions">
                      <button className="btn btn-sm" onClick={() => mdFileRef.current?.click()}>
                        <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" /><path d="M7.646 1.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1-.708.708L8.5 2.707V11.5a.5.5 0 0 1-1 0V2.707L5.354 4.854a.5.5 0 1 1-.708-.708l3-3z" /></svg>
                        Upload .md
                      </button>
                      <input ref={mdFileRef} type="file" accept=".md,.markdown,.txt" hidden onChange={handleMdFileUpload} />
                      <button className="btn btn-sm" onClick={() => setMdContent('')}>Clear</button>
                    </div>
                  </div>
                  <div className="editor-shell">
                    <pre ref={lineNumRef} className="line-numbers" aria-hidden="true">1</pre>
                    <textarea
                      ref={textareaRef}
                      className="md-textarea"
                      value={mdContent}
                      onChange={e => setMdContent(e.target.value)}
                      onScroll={syncLineScroll}
                      placeholder={'# My Project\n\nWrite or paste your README here...\n\n## Features\n\n- Fast conversion\n- GitHub-style output\n- Drag and drop support'}
                      spellCheck={false}
                    />
                  </div>
                </div>

                <div className="split-divider" aria-hidden="true" />

                {/* Preview */}
                <div className="split-pane">
                  <div className="pane-header">
                    <span className="pane-label">Preview</span>
                    <span className="pane-badge">{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
                  </div>
                  <div className="preview-shell">
                    {previewHtml ? (
                      <div
                        ref={previewRef}
                        className="markdown-body"
                        dangerouslySetInnerHTML={{ __html: previewHtml }}
                      />
                    ) : (
                      <div className="preview-empty">
                        <svg width="32" height="32" viewBox="0 0 16 16" fill="#6e7681"><path d="M0 1.75A.75.75 0 0 1 .75 1h4.253c1.227 0 2.317.59 3 1.501A3.743 3.743 0 0 1 11.006 1h4.245a.75.75 0 0 1 .75.75v10.5a.75.75 0 0 1-.75.75h-4.507a2.25 2.25 0 0 0-1.591.659l-.622.621a.75.75 0 0 1-1.06 0l-.622-.621A2.25 2.25 0 0 0 5.258 13H.75a.75.75 0 0 1-.75-.75Zm7.251 10.324.004-5.073-.003-2.253A2.25 2.25 0 0 0 5.003 2.5H1.5v9h3.757a3.75 3.75 0 0 1 1.994.574ZM8.755 4.75l-.004 7.322a3.752 3.752 0 0 1 1.992-.572H14.5v-9h-3.495a2.25 2.25 0 0 0-2.25 2.25Z" /></svg>
                        <p>Preview will appear here</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="action-bar">
                <span className="action-info">
                  {mdContent.trim() ? `${mdContent.split('\n').length} lines` : 'Start typing to preview'}
                </span>
                <button
                  className="btn btn-primary"
                  onClick={handleConvertToPDF}
                  disabled={isProcessing || !mdContent.trim()}
                >
                  {isProcessing ? (
                    <>
                      <span className="spinner" aria-hidden="true" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" /><path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z" /></svg>
                      Download PDF
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ── PDF → README panel ── */}
          {tab === 'pdf-to-md' && (
            <div className="panel">
              {!pdfFile ? (
                <div
                  className={`drop-zone${isDragging ? ' drop-zone--over' : ''}`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => pdfFileRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => e.key === 'Enter' && pdfFileRef.current?.click()}
                  aria-label="Drop PDF file or click to browse"
                >
                  <input ref={pdfFileRef} type="file" accept=".pdf" hidden onChange={handlePDFFileInput} />
                  <div className="drop-zone-inner">
                    <svg className="drop-icon" width="48" height="48" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5L14 4.5zm-3 0A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.5h-2z" />
                    </svg>
                    <p className="drop-title">Drop your PDF here</p>
                    <p className="drop-sub">
                      or <span className="drop-link">browse files</span>
                    </p>
                    <p className="drop-hint">Supports PDF files</p>
                  </div>
                </div>
              ) : (
                <div className="output-panel">
                  {/* File info */}
                  <div className="file-bar">
                    <div className="file-bar-left">
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="#58a6ff"><path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5L14 4.5zm-3 0A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.5h-2z" /></svg>
                      <span className="file-name">{pdfFile.name}</span>
                      {pageCount > 0 && (
                        <span className="file-meta">{pageCount} {pageCount === 1 ? 'page' : 'pages'}</span>
                      )}
                    </div>
                    <button className="btn btn-sm" onClick={handleLoadAnother}>Load another</button>
                  </div>

                  {/* Progress */}
                  {isProcessing && (
                    <div className="progress-wrap">
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${progress}%` }} />
                      </div>
                      <span className="progress-label">Extracting text... {progress}%</span>
                    </div>
                  )}

                  {/* Output */}
                  {!isProcessing && mdOutput && (
                    <>
                      <div className="pane-header pane-header--border">
                        <span className="pane-label">Markdown Output</span>
                        <div className="pane-actions">
                          <button className="btn btn-sm" onClick={handleCopy}>
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z" /><path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z" /></svg>
                            Copy
                          </button>
                          <button className="btn btn-primary btn-sm" onClick={handleDownloadMd}>
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" /><path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z" /></svg>
                            Download .md
                          </button>
                        </div>
                      </div>
                      <div className="editor-shell editor-shell--output">
                        <textarea
                          className="md-textarea md-textarea--output"
                          value={mdOutput}
                          onChange={e => setMdOutput(e.target.value)}
                          spellCheck={false}
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

        </div>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span>README-to-PDF &mdash; open source</span>
        </div>
      </footer>

      {/* Toast */}
      {toast && (
        <div className={`toast toast--${toast.type}`} role="alert">
          {toast.type === 'success' ? (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z" /></svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M4.47.22A.749.749 0 0 1 5 0h6c.199 0 .389.079.53.22l4.25 4.25c.141.14.22.331.22.53v6a.749.749 0 0 1-.22.53l-4.25 4.25A.749.749 0 0 1 11 16H5a.749.749 0 0 1-.53-.22L.22 11.53A.749.749 0 0 1 0 11V5c0-.199.079-.389.22-.53Zm.84 1.28L1.5 5.31v5.38l3.81 3.81h5.38l3.81-3.81V5.31L10.69 1.5ZM8 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4Zm0 8a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" /></svg>
          )}
          {toast.msg}
        </div>
      )}
    </div>
  );
}
