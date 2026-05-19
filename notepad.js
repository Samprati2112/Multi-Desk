(() => {
  const editor = document.getElementById('editor');
  const colorFont = document.getElementById('colorFont');
  const sliderFontSize = document.getElementById('sliderFontSize');
  const labelFontSize = document.getElementById('labelFontSize');
  const fontSelect = document.getElementById('fontSelect');
  const btnBold = document.getElementById('btnBold');
  const btnItalic = document.getElementById('btnItalic');
  const btnUnderline = document.getElementById('btnUnderline');
  const btnNew = document.getElementById('btnNew');
  const btnSave = document.getElementById('btnSave');
  const btnSaveAs = document.getElementById('btnSaveAs');
  const statusLabel = document.getElementById('statusLabel');

  const STORAGE_FILE = 'notepad.txt';

  // Load saved note content.
  async function loadNotepad() {
    const content = await window.fileAPI.read(STORAGE_FILE);
    if (content) {
      editor.innerHTML = content;
    }
  }

  // Show unsaved state briefly before autosave.
  let timeout;
  function markUnsaved() {
    statusLabel.textContent = 'Unsaved changes...';
    clearTimeout(timeout);
    timeout = setTimeout(autoSave, 1500);
  }

  // Save editor contents to storage.
  async function autoSave() {
    await window.fileAPI.write(STORAGE_FILE, editor.innerHTML);
    statusLabel.textContent = 'Saved';
  }

  editor.addEventListener('input', markUnsaved);

  // Start a blank page.
  btnNew.addEventListener('click', () => {
    if (confirm('Start a new page? Unsaved work will be lost.')) {
      editor.innerHTML = '';
      window.fileAPI.delete(STORAGE_FILE);
      statusLabel.textContent = 'New page created';
    }
  });

  // Manual save.
  btnSave.addEventListener('click', autoSave);

  // Export as text file.
  btnSaveAs.addEventListener('click', () => {
    const blob = new Blob([editor.innerText], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'MultideskNote.txt';
    link.click();
    statusLabel.textContent = 'File saved to Downloads';
  });

  // Text color.
  colorFont.addEventListener('input', (e) => {
    document.execCommand('foreColor', false, e.target.value);
  });

  // Text size.
  sliderFontSize.addEventListener('input', (e) => {
    const size = e.target.value;
    labelFontSize.textContent = size;
    document.execCommand('fontSize', false, "7");
    document.querySelectorAll("font[size='7']").forEach(el => {
      el.removeAttribute('size');
      el.style.fontSize = `${size}px`;
    });
  });

  // Font family.
  fontSelect.addEventListener('change', (e) => {
    document.execCommand('fontName', false, e.target.value);
  });

  // Inline style actions.
  btnBold.addEventListener('click', () => document.execCommand('bold'));
  btnItalic.addEventListener('click', () => document.execCommand('italic'));
  btnUnderline.addEventListener('click', () => document.execCommand('underline'));

  // Initial load.
  loadNotepad();
})();
