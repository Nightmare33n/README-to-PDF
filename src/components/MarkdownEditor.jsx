import { useRef, useEffect, useCallback } from 'react';
import './MarkdownEditor.css';

const UploadIcon = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
    <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" />
    <path d="M7.646 1.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1-.708.708L8.5 2.707V11.5a.5.5 0 0 1-1 0V2.707L5.354 4.854a.5.5 0 1 1-.708-.708l3-3z" />
  </svg>
);

export default function MarkdownEditor({ value, onChange, onClear }) {
  const textareaRef = useRef(null);
  const lineNumRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const ta = textareaRef.current;
    const ln = lineNumRef.current;
    if (!ta || !ln) return;
    const count = (value.match(/\n/g) || []).length + 1;
    ln.textContent = Array.from({ length: count }, (_, i) => i + 1).join('\n');
    ln.scrollTop = ta.scrollTop;
  }, [value]);

  const syncScroll = useCallback(() => {
    if (lineNumRef.current && textareaRef.current)
      lineNumRef.current.scrollTop = textareaRef.current.scrollTop;
  }, []);

  const handleFileUpload = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => onChange(ev.target.result);
    reader.readAsText(file);
    e.target.value = '';
  }, [onChange]);

  return (
    <div className="split-pane">
      <div className="pane-header">
        <span className="pane-label">Markdown</span>
        <div className="pane-actions">
          <button className="btn btn-sm" onClick={() => fileInputRef.current?.click()}>
            <UploadIcon /> Upload .md
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.markdown,.txt"
            hidden
            onChange={handleFileUpload}
          />
          <button className="btn btn-sm" onClick={onClear}>Clear</button>
        </div>
      </div>
      <div className="editor-shell">
        <pre ref={lineNumRef} className="line-numbers" aria-hidden="true">1</pre>
        <textarea
          ref={textareaRef}
          className="md-textarea"
          value={value}
          onChange={e => onChange(e.target.value)}
          onScroll={syncScroll}
          placeholder={'# My Project\n\nWrite or paste your README here...\n\n## Features\n\n- Fast conversion\n- GitHub-style output\n- Drag and drop support'}
          spellCheck={false}
        />
      </div>
    </div>
  );
}
