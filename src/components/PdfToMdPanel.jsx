import { useState, useCallback } from 'react';
import './PdfToMdPanel.css';
import { extractMarkdownFromPDF, getPDFPageCount } from '../lib/pdfExtract';
import DropZone from './DropZone';
import MdOutput from './MdOutput';

export default function PdfToMdPanel({ showToast }) {
  const [pdfFile, setPdfFile] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [mdOutput, setMdOutput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFile = useCallback(async (file) => {
    if (file.type !== 'application/pdf') {
      showToast('Please select a PDF file', 'error'); return;
    }
    setPdfFile(file);
    setMdOutput('');
    setProgress(0);
    setIsProcessing(true);

    try {
      const count = await getPDFPageCount(file);
      setPageCount(count);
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

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(mdOutput);
      showToast('Copied to clipboard');
    } catch {
      showToast('Copy failed', 'error');
    }
  }, [mdOutput, showToast]);

  const handleDownload = useCallback(() => {
    const blob = new Blob([mdOutput], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = pdfFile.name.replace(/\.pdf$/i, '.md');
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

  return (
    <div className="panel">
      {!pdfFile ? (
        <DropZone onFile={handleFile} />
      ) : (
        <MdOutput
          pdfFile={pdfFile}
          pageCount={pageCount}
          mdOutput={mdOutput}
          setMdOutput={setMdOutput}
          isProcessing={isProcessing}
          progress={progress}
          onCopy={handleCopy}
          onDownload={handleDownload}
          onLoadAnother={handleLoadAnother}
        />
      )}
    </div>
  );
}
