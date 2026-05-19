# MultiDesk

MultiDesk is a desktop productivity suite built with Electron. It combines multiple tools in one app: Notepad, To-Do, Calculator, Notes, Summarizer, and Whiteboard.

## Features

- Unified sidebar navigation across all tools
- Local file-based persistence for user data
- Clipboard-aware Notes workflow (single-bullet capture)
- AI-assisted Summarizer (Gemini key optional) with local fallback
- Modern To-Do dashboard with filters and progress tracking
- Whiteboard with pen, eraser, shapes, text, undo, and redo

## Modules

- `notepad.html` + `notepad.js` - rich text notepad with autosave
- `todo.html` + `todo.js` - modern to-do manager
- `calculator.html` + `calculator.js` - calculator utility
- `notes.html` + `notes.js` - clipboard-driven notes workspace
- `summary.html` + `summerizer.js` - summary generation UI
- `whiteboard.html` + `whiteboard.js` - drawing board
- `main.js` - Electron main process and IPC wiring
- `preload.js` - secure renderer bridge APIs
- `storage.js` - local storage helpers
- `summarizer-util.js` - local summarization logic

## Tech Stack

- Electron
- JavaScript (Vanilla)
- Tailwind CSS (CDN)
- Font Awesome

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Install

```bash
npm install
```

### Run

```bash
npm start
```

## Keyboard Shortcuts

- `Ctrl + N` -> Open Notes page
- `Ctrl + S` -> Open Summarizer page
- In Notes: `Ctrl + Shift + H` -> Insert a topic heading

## Data Storage

App data is stored locally under Electron user data path:

- Folder: `multidesk-data`
- Typical files:
  - `notepad.txt`
  - `todo.txt`
  - `notes.txt`
  - `summary-history.json`
  - `saved-summaries.txt`
  - `gemini-api-key.txt` (only if configured)

## Summarizer Mode

The summarizer works in hybrid mode:

- Local summarizer is always available
- Gemini is used when an API key is saved and network is available

## Notes

- This project is a local desktop app and does not require a backend server.
- If Windows shows cache permission warnings on launch, app logic still runs; this is usually an environment permission issue.
