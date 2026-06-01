import { useState, useRef, useCallback } from 'react';
import './DropZone.css';

const PdfIcon = () => (
  <svg width="48" height="48" viewBox="0 0 16 16" fill="currentColor">
    <path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5L14 4.5zm-3 0A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.5h-2z" />
  </svg>
);

export default function DropZone({ onFile }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  }, [onFile]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleFileInput = useCallback((e) => {
    const file = e.target.files?.[0];
    if (file) onFile(file);
    e.target.value = '';
  }, [onFile]);

  return (
    <div
      className={`drop-zone${isDragging ? ' drop-zone--over' : ''}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragging(false)}
      onClick={() => fileInputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && fileInputRef.current?.click()}
      aria-label="Drop PDF file or click to browse"
    >
      <input ref={fileInputRef} type="file" accept=".pdf" hidden onChange={handleFileInput} />
      <div className="drop-zone-inner">
        <span className="drop-icon"><PdfIcon /></span>
        <p className="drop-title">Drop your PDF here</p>
        <p className="drop-sub">or <span className="drop-link">browse files</span></p>
        <p className="drop-hint">Supports PDF files</p>
      </div>
    </div>
  );
}
