import { useState } from 'react';
import { useToast } from './hooks/useToast';
import Header from './components/Header';
import TabBar from './components/TabBar';
import Toast from './components/Toast';
import MdToPdfPanel from './components/MdToPdfPanel';
import PdfToMdPanel from './components/PdfToMdPanel';
import './App.css';

export default function App() {
  const [tab, setTab] = useState('md-to-pdf');
  const { toast, showToast } = useToast();

  return (
    <div className="app">
      <Header />

      <main className="main">
        <div className="container">

          <div className="hero">
            <div className="hero-visual">
              <img src="/image/README.png" alt="README" className="hero-img" />
              <svg className="hero-arrow" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
              <img src="/image/PDF.png" alt="PDF" className="hero-img hero-img--pdf" />
            </div>
            <h1 className="hero-title">Conversion&nbsp;</h1>
            <p className="hero-sub">Markdown to PDF and back — drag, drop, done.</p>
          </div>

          <TabBar active={tab} onChange={setTab} />

          {/* Slide animation — both panels always mounted so state persists */}
          <div className="panels-viewport">
            <div className={`panels-track${tab === 'pdf-to-md' ? ' panels-track--right' : ''}`}>
              <div className="panels-slide">
                <MdToPdfPanel showToast={showToast} />
              </div>
              <div className="panels-slide">
                <PdfToMdPanel showToast={showToast} />
              </div>
            </div>
          </div>

        </div>
      </main>

      <footer className="footer">
        <span>Made by <strong>Andre Aguirre</strong></span>
      </footer>

      <Toast toast={toast} />
    </div>
  );
}
