import { useState, useRef, useCallback } from 'react';
import './BatchUpload.css';
import { renderToPDF } from '../lib/pdfRender';

const STATUS = { PENDING: 'pending', CONVERTING: 'converting', DONE: 'done', ERROR: 'error' };

const STATUS_ICON = {
  pending:    <span className="batch-status batch-status--pending">—</span>,
  converting: <span className="batch-status batch-status--converting"><span className="spinner spinner--sm" /></span>,
  done:       <span className="batch-status batch-status--done">✓</span>,
  error:      <span className="batch-status batch-status--error">✗</span>,
};

function FileIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor">
      <path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5L14 4.5zm-3 0A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.5h-2z" />
    </svg>
  );
}

function makeEntry(file) {
  return { id: crypto.randomUUID(), file, status: STATUS.PENDING };
}

export default function BatchUpload({ showToast }) {
  const [entries, setEntries] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const fileInputRef = useRef(null);

  const addFiles = useCallback((files) => {
    const mdFiles = [...files].filter(f =>
      f.name.match(/\.(md|markdown|txt)$/i)
    );
    if (!mdFiles.length) { showToast('No .md files found', 'error'); return; }
    setEntries(prev => [...prev, ...mdFiles.map(makeEntry)]);
  }, [showToast]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const handleFileInput = useCallback((e) => {
    if (e.target.files?.length) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  const removeEntry = useCallback((id) => {
    setEntries(prev => prev.filter(e => e.id !== id));
  }, []);

  const convertAll = useCallback(async () => {
    const pending = entries.filter(e => e.status === STATUS.PENDING);
    if (!pending.length) return;
    setIsRunning(true);

    for (const entry of pending) {
      setEntries(prev => prev.map(e => e.id === entry.id ? { ...e, status: STATUS.CONVERTING } : e));
      try {
        const text = await entry.file.text();
        const pdfName = entry.file.name.replace(/\.(md|markdown|txt)$/i, '.pdf');
        await renderToPDF(text, pdfName);
        setEntries(prev => prev.map(e => e.id === entry.id ? { ...e, status: STATUS.DONE } : e));
        await new Promise(r => setTimeout(r, 150)); // slight delay between downloads
      } catch (err) {
        console.error(err);
        setEntries(prev => prev.map(e => e.id === entry.id ? { ...e, status: STATUS.ERROR } : e));
      }
    }

    setIsRunning(false);
    showToast(`Converted ${pending.length} file${pending.length > 1 ? 's' : ''}`);
  }, [entries, showToast]);

  const pendingCount = entries.filter(e => e.status === STATUS.PENDING).length;
  const doneCount    = entries.filter(e => e.status === STATUS.DONE).length;

  return (
    <div className="batch-wrap">
      {/* Drop zone */}
      <div
        className={`batch-drop${isDragging ? ' batch-drop--over' : ''}`}
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && fileInputRef.current?.click()}
        aria-label="Drop markdown files or click to browse"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".md,.markdown,.txt"
          multiple
          hidden
          onChange={handleFileInput}
        />
        <svg width="24" height="24" viewBox="0 0 16 16" fill="currentColor" className="batch-drop-icon">
          <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" />
          <path d="M7.646 1.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1-.708.708L8.5 2.707V11.5a.5.5 0 0 1-1 0V2.707L5.354 4.854a.5.5 0 1 1-.708-.708l3-3z" />
        </svg>
        <span className="batch-drop-text">
          Drop <strong>.md files</strong> here or <span className="drop-link">browse</span>
        </span>
        <span className="batch-drop-hint">Multiple files supported</span>
      </div>

      {/* File queue */}
      {entries.length > 0 && (
        <>
          <div className="batch-list">
            {entries.map(entry => (
              <div key={entry.id} className={`batch-item batch-item--${entry.status}`}>
                <span className="batch-file-icon"><FileIcon /></span>
                <span className="batch-filename">{entry.file.name}</span>
                <span className="batch-size">{(entry.file.size / 1024).toFixed(1)} KB</span>
                {STATUS_ICON[entry.status]}
                {entry.status === STATUS.PENDING && !isRunning && (
                  <button
                    className="batch-remove"
                    onClick={() => removeEntry(entry.id)}
                    title="Remove"
                    aria-label="Remove file"
                  >
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.042.018.749.749 0 0 1 .018 1.042L9.06 8l3.22 3.22a.749.749 0 0 1-.018 1.042.749.749 0 0 1-1.042.018L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="batch-footer">
            <div className="batch-footer-info">
              {doneCount > 0
                ? <span className="batch-done-text">{doneCount}/{entries.length} converted</span>
                : <span>{entries.length} file{entries.length > 1 ? 's' : ''} queued</span>
              }
            </div>
            <div className="batch-footer-actions">
              {!isRunning && (
                <button
                  className="btn btn-sm"
                  onClick={() => setEntries([])}
                >
                  Clear all
                </button>
              )}
              <button
                className="btn btn-primary"
                onClick={convertAll}
                disabled={isRunning || pendingCount === 0}
              >
                {isRunning ? (
                  <><span className="spinner" aria-hidden="true" /> Converting...</>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" />
                      <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z" />
                    </svg>
                    Convert {pendingCount > 0 ? `${pendingCount} ` : ''}file{pendingCount !== 1 ? 's' : ''}
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
