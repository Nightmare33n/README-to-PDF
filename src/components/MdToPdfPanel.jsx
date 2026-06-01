import { useState, useEffect, useMemo, useRef } from 'react';
import { marked } from 'marked';
import MarkdownEditor from './MarkdownEditor';
import MarkdownPreview from './MarkdownPreview';
import BatchUpload from './BatchUpload';
import { renderToPDF } from '../lib/pdfRender';
import './MdToPdfPanel.css';

marked.use({ breaks: true, gfm: true });

const DownloadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
    <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" />
    <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z" />
  </svg>
);

export default function MdToPdfPanel({ showToast }) {
  const [mode, setMode] = useState('editor');
  const [mdContent, setMdContent] = useState('');
  const [previewHtml, setPreviewHtml] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const debounceTimer = useRef(null);

  useEffect(() => {
    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setPreviewHtml(mdContent.trim() ? marked.parse(mdContent) : '');
    }, 200);
    return () => clearTimeout(debounceTimer.current);
  }, [mdContent]);

  const wordCount = useMemo(() => {
    if (!mdContent.trim()) return 0;
    return mdContent.trim().split(/\s+/).length;
  }, [mdContent]);

  async function handleDownload() {
    console.log('[download] click fired, content length:', mdContent.length);

    if (!mdContent.trim()) {
      console.log('[download] empty content — aborting');
      showToast('Nothing to convert', 'error');
      return;
    }

    setIsGenerating(true);
    try {
      console.log('[download] calling renderToPDF...');
      const result = await renderToPDF(mdContent, 'README.pdf');
      console.log('[download] renderToPDF result:', result);
      if (result) showToast('PDF saved');
    } catch (err) {
      console.error('[download] error:', err);
      showToast('PDF generation failed: ' + err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="panel">
      <div className="mode-toggle-bar">
        <div className="mode-toggle">
          <button
            className={`mode-btn${mode === 'editor' ? ' mode-btn--active' : ''}`}
            onClick={() => setMode('editor')}
          >
            Editor
          </button>
          <button
            className={`mode-btn${mode === 'batch' ? ' mode-btn--active' : ''}`}
            onClick={() => setMode('batch')}
          >
            Batch
          </button>
        </div>
        {mode === 'batch' && (
          <span className="mode-hint">Drop multiple .md files — convert all at once</span>
        )}
      </div>

      {mode === 'editor' ? (
        <>
          <div className="split-layout">
            <MarkdownEditor
              value={mdContent}
              onChange={setMdContent}
              onClear={() => setMdContent('')}
            />
            <div className="split-divider" aria-hidden="true" />
            <MarkdownPreview html={previewHtml} wordCount={wordCount} />
          </div>

          <div className="action-bar">
            <span className="action-info">
              {mdContent.trim() ? `${mdContent.split('\n').length} lines` : 'Start typing to preview'}
            </span>
            <button
              className="btn btn-primary"
              onClick={handleDownload}
              disabled={isGenerating}
            >
              {isGenerating
                ? <><span className="spinner" aria-hidden="true" /> Generating...</>
                : <><DownloadIcon /> Download PDF</>
              }
            </button>
          </div>
        </>
      ) : (
        <BatchUpload showToast={showToast} />
      )}
    </div>
  );
}
