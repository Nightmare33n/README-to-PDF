import { marked } from 'marked';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { invoke } from '@tauri-apps/api/core';

const PRINT_STYLES = `
  *{box-sizing:border-box}
  .pdf-md{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#1f2328}
  .pdf-md h1,.pdf-md h2{border-bottom:1px solid #d0d7de;padding-bottom:.3em;margin-top:1.5em;margin-bottom:.5em;font-weight:600}
  .pdf-md h1{font-size:2em} .pdf-md h2{font-size:1.5em} .pdf-md h3{font-size:1.25em;margin-top:1.2em;margin-bottom:.4em;font-weight:600}
  .pdf-md p{margin:0 0 1em}
  .pdf-md code{background:#f6f8fa;border:1px solid #d0d7de;border-radius:4px;padding:.2em .4em;font-family:monospace;font-size:87%}
  .pdf-md pre{background:#f6f8fa;border:1px solid #d0d7de;border-radius:6px;padding:16px;overflow:hidden;margin-bottom:1em}
  .pdf-md pre code{background:none;border:none;padding:0}
  .pdf-md blockquote{border-left:4px solid #d0d7de;color:#656d76;margin:0 0 1em;padding:0 1em}
  .pdf-md table{border-collapse:collapse;width:100%;margin-bottom:1em}
  .pdf-md th,.pdf-md td{border:1px solid #d0d7de;padding:6px 13px;text-align:left}
  .pdf-md th{background:#f6f8fa;font-weight:600}
  .pdf-md a{color:#0969da}
  .pdf-md img{max-width:100%}
  .pdf-md hr{border:none;border-top:2px solid #d0d7de;margin:1.5em 0}
  .pdf-md ul,.pdf-md ol{padding-left:2em;margin-bottom:1em}
  .pdf-md li{margin:.25em 0}
`;

const nextPaint = () =>
  new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

export async function renderToPDF(markdownContent, filename = 'README.pdf') {
  const wrapper = document.createElement('div');
  wrapper.style.cssText = [
    'position:fixed', 'top:0', 'left:0',
    'width:760px', 'min-height:100px', 'padding:48px 56px',
    'background:#ffffff', 'color:#1f2328',
    'font-size:16px', 'line-height:1.6', 'box-sizing:border-box',
    'z-index:99999', 'pointer-events:none',
  ].join(';');

  const style = document.createElement('style');
  style.textContent = PRINT_STYLES;

  const content = document.createElement('div');
  content.className = 'pdf-md';
  content.innerHTML = marked.parse(markdownContent);

  wrapper.appendChild(style);
  wrapper.appendChild(content);
  document.body.appendChild(wrapper);

  await nextPaint();

  let canvas;
  try {
    canvas = await html2canvas(wrapper, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: wrapper.offsetWidth,
      height: wrapper.scrollHeight,
      windowWidth: wrapper.offsetWidth,
    });
  } finally {
    document.body.removeChild(wrapper);
  }

  if (!canvas.width || !canvas.height) {
    throw new Error(`html2canvas returned empty canvas (${canvas.width}×${canvas.height})`);
  }

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  const mmPerPx = pdfW / canvas.width;
  const pageHeightPx = pdfH / mmPerPx;

  let startY = 0;
  while (startY < canvas.height) {
    if (startY > 0) pdf.addPage();
    const sliceH = Math.min(pageHeightPx, canvas.height - startY);
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = Math.ceil(sliceH);
    slice.getContext('2d').drawImage(
      canvas,
      0, startY, canvas.width, sliceH,
      0, 0, canvas.width, Math.ceil(sliceH),
    );
    pdf.addImage(
      slice.toDataURL('image/jpeg', 0.97),
      'JPEG', 0, 0,
      pdfW, Math.ceil(sliceH) * mmPerPx,
    );
    startY += pageHeightPx;
  }

  // Send raw bytes to Rust → native Save As dialog
  const arrayBuffer = pdf.output('arraybuffer');
  const bytes = Array.from(new Uint8Array(arrayBuffer));
  const saved = await invoke('save_pdf', { bytes, defaultName: filename });
  return saved; // true = saved, false = cancelled
}
