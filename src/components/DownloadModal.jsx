import { useState, useEffect, useRef, useCallback } from 'react';
import { renderToPDF } from '../lib/pdfRender';
import './DownloadModal.css';

const CloseIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
    <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.042.018.749.749 0 0 1 .018 1.042L9.06 8l3.22 3.22a.749.749 0 0 1-.018 1.042.749.749 0 0 1-1.042.018L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z" />
  </svg>
);

const PdfIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="#e03e2d">
    <path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5L14 4.5zm-3 0A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.5h-2z" />
  </svg>
);

export default function DownloadModal({ mdContent, onClose, showToast }) {
  const [filename, setFilename] = useState('README');
  const [isGenerating, setIsGenerating] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.select(); }, []);

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleDownload = useCallback(async () => {
    const name = (filename.trim() || 'README').replace(/\.pdf$/i, '');
    setIsGenerating(true);
    try {
      const saved = await renderToPDF(mdContent, `${name}.pdf`);
      if (saved) { showToast('PDF saved'); onClose(); }
    } catch (err) {
      console.error(err);
      showToast('PDF generation failed', 'error');
    } finally {
      setIsGenerating(false);
    }
  }, [filename, mdContent, onClose, showToast]);

  const handleEnter = useCallback((e) => {
    if (e.key === 'Enter' && !isGenerating) handleDownload();
  }, [handleDownload, isGenerating]);

  const displayName = (filename.trim() || 'README').replace(/\.pdf$/i, '');

  return (
    <div className="dl-panel" role="dialog" aria-modal="true" aria-label="Export as PDF">
      <div className="dl-header">
        <span className="dl-title">
          <PdfIcon size={15} />
          Export as PDF
        </span>
        <button className="dl-close" onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>
      </div>

      <div className="dl-body">
        <div className="dl-file-row">
          <span className="dl-file-icon"><PdfIcon size={22} /></span>
          <div className="dl-file-info">
            <div className="dl-file-name">{displayName}.pdf</div>
            <div className="dl-file-meta">PDF document</div>
          </div>
        </div>

        <div className="dl-input-wrap">
          <input
            ref={inputRef}
            className="dl-input"
            value={filename}
            onChange={e => setFilename(e.target.value)}
            onKeyDown={handleEnter}
            placeholder="README"
            aria-label="Filename"
            spellCheck={false}
          />
          <span className="dl-ext">.pdf</span>
        </div>

        <div className="dl-actions">
          <button className="btn btn-sm" onClick={onClose} disabled={isGenerating}>
            Cancel
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={handleDownload}
            disabled={isGenerating || !filename.trim()}
          >
            {isGenerating ? (
              <><span className="spinner" aria-hidden="true" />Generating...</>
            ) : (
              <>
                <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" style={{marginRight:3}}>
                  <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" />
                  <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z" />
                </svg>
                Download
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
