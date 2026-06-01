import './MdOutput.css';

const CopyIcon = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
    <path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z" />
    <path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z" />
  </svg>
);

const DownloadIcon = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
    <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" />
    <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z" />
  </svg>
);

const PdfIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="#58a6ff">
    <path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5L14 4.5zm-3 0A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.5h-2z" />
  </svg>
);

export default function MdOutput({
  pdfFile,
  pageCount,
  mdOutput,
  setMdOutput,
  isProcessing,
  progress,
  onCopy,
  onDownload,
  onLoadAnother,
}) {
  return (
    <div className="output-panel">
      <div className="file-bar">
        <div className="file-bar-left">
          <PdfIcon />
          <span className="file-name">{pdfFile.name}</span>
          {pageCount > 0 && (
            <span className="file-meta">{pageCount} {pageCount === 1 ? 'page' : 'pages'}</span>
          )}
        </div>
        <button className="btn btn-sm" onClick={onLoadAnother}>Load another</button>
      </div>

      {isProcessing && (
        <div className="progress-wrap">
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <span className="progress-label">Extracting text... {progress}%</span>
        </div>
      )}

      {!isProcessing && mdOutput && (
        <>
          <div className="pane-header pane-header--border">
            <span className="pane-label">Markdown Output</span>
            <div className="pane-actions">
              <button className="btn btn-sm" onClick={onCopy}>
                <CopyIcon /> Copy
              </button>
              <button className="btn btn-primary btn-sm" onClick={onDownload}>
                <DownloadIcon /> Download .md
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
  );
}
