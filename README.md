![alt text](image-1.png)

# README-to-PDF

Desktop app to convert Markdown/README files to PDF and back.
Built with Tauri v2 + React + Rust.

**Aplicación de escritorio para convertir archivos Markdown/README a PDF y viceversa.**
Construida con Tauri v2 + React + Rust.

---

## Features / Funcionalidades

| EN | ES |
|---|---|
| Write or paste Markdown in the editor | Escribe o pega Markdown en el editor |
| Live preview on the right | Vista previa en tiempo real a la derecha |
| Export to PDF via native Save As dialog | Exporta a PDF con diálogo nativo "Guardar como" |
| Drag & drop a PDF to extract its text | Arrastra un PDF para extraer su texto |
| Batch convert multiple `.md` files at once | Convierte múltiples archivos `.md` en lote |
| Resizable editor panel | Panel de editor redimensionable |

---

## Tech Stack / Tecnologías

- **Tauri v2** — desktop shell (Rust + WebView2 on Windows)
- **React 19** — UI
- **Vite 7** — bundler
- **marked** — Markdown → HTML parsing
- **jsPDF + html2canvas** — HTML → PDF rendering
- **pdfjs-dist** — PDF → text extraction
- **tauri-plugin-dialog** — native Save As dialog

---

## Dev Setup / Configuración de desarrollo

**Requirements / Requisitos:**
- [Node.js](https://nodejs.org) 18+
- [Rust](https://rustup.rs)
- WebView2 on Windows (usually pre-installed on Windows 10/11)

```bash
# Install dependencies / Instalar dependencias
npm install

# Run in dev mode / Ejecutar en modo dev
npm run tauri dev

# Build production app / Compilar para producción
npm run tauri build
```

---

## Project Structure / Estructura del proyecto

```
src/
  components/
    MdToPdfPanel.jsx    — README → PDF tab
    PdfToMdPanel.jsx    — PDF → README tab
    MarkdownEditor.jsx  — code editor with line numbers
    MarkdownPreview.jsx — live rendered preview
    BatchUpload.jsx     — drag & drop batch converter
    Header.jsx / TabBar.jsx / Toast.jsx
  lib/
    pdfRender.js        — Markdown → PDF pipeline (html2canvas + jsPDF + Tauri save dialog)
    pdfExtract.js       — PDF → text extraction (pdfjs-dist)
src-tauri/
  src/lib.rs            — Rust: save_pdf command (native dialog + file write)
  capabilities/         — Tauri permission scopes
```

---

## Architecture / Arquitectura

```mermaid
graph TD
    subgraph Frontend ["Frontend (React + Vite)"]
        A[MarkdownEditor] -->|mdContent| B[MdToPdfPanel]
        B -->|marked.parse| C[MarkdownPreview]
        B -->|click Download| D[pdfRender.js]
        D -->|html2canvas + jsPDF| E[PDF bytes]
        E -->|invoke save_pdf| F[Tauri IPC Bridge]

        G[DropZone] -->|PDF file| H[PdfToMdPanel]
        H -->|pdfjs-dist| I[Extracted text]
        H -->|batch .md files| J[BatchUpload]
        J -->|renderToPDF loop| F
    end

    subgraph Backend ["Backend (Rust / Tauri)"]
        F -->|bytes + filename| K[save_pdf command]
        K -->|tauri-plugin-dialog| L[Native Save As Dialog]
        L -->|chosen path| M[std::fs::write]
        M --> N[(PDF file on disk)]
    end

    subgraph Plugins ["Tauri Plugins"]
        L
        O[tauri-plugin-opener]
    end
```

---

## How it works / Cómo funciona

### README → PDF
1. Type or paste Markdown in the editor / Escribe o pega Markdown en el editor
2. Click **Download PDF** / Haz clic en **Download PDF**
3. App renders Markdown → HTML → canvas → PDF, then opens native "Save As" dialog / La app renderiza Markdown → HTML → canvas → PDF y abre el diálogo nativo "Guardar como"

### PDF → README
1. Switch to **PDF → README** tab / Cambia a la pestaña **PDF → README**
2. Drag & drop a PDF or click to browse / Arrastra un PDF o haz clic para buscar
3. Extracted text is shown and can be copied / El texto extraído se muestra y puede copiarse

---

Made by **Andre Aguirre**
