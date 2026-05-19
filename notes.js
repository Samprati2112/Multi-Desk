(() => {
  const noteArea = document.getElementById("noteArea");
  const noteHeading = document.getElementById("noteHeading");
  const fontSizeInput = document.getElementById("fontSize");
  const fontColorInput = document.getElementById("fontColor");
  const highlightColorInput = document.getElementById("highlightColor");
  const captureClipboardBtn = document.getElementById("captureClipboardBtn");
  const saveBtn = document.getElementById("saveNote");
  const saveAsBtn = document.getElementById("saveAsNote");
  const charCount = document.getElementById("charCount");

  const STORAGE_FILE = 'notes.txt';

  function placeCaretAtEnd(element) {
    const range = document.createRange();
    range.selectNodeContents(element);
    range.collapse(false);

    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  // Wrap clipboard text as a single bullet block.
  function textToBulletPoint(text) {
    const cleaned = (text || '').trim();
    if (!cleaned) return null;

    const bulletContainer = document.createElement('div');
    bulletContainer.className = 'my-2 p-3 bg-gray-100 rounded-md border-l-4 border-gray-400';
    
    const ul = document.createElement('ul');
    ul.className = 'list-disc pl-6 text-gray-800';
    
    const li = document.createElement('li');
    li.textContent = cleaned;
    li.className = 'text-sm leading-relaxed text-black';
    ul.appendChild(li);
    
    bulletContainer.appendChild(ul);
    return bulletContainer;
  }

  function insertTopicHeading(text) {
    const cleaned = (text || '').trim();
    if (!cleaned) return;

    const heading = document.createElement('h2');
    heading.textContent = cleaned;
    heading.className = 'my-3 text-lg font-bold text-gray-900';

    noteArea.appendChild(heading);
    noteArea.appendChild(document.createElement('br'));
    placeCaretAtEnd(noteArea);
    noteArea.focus();
    saveNotes();
  }

  function appendClipboardText(text) {
    const bulletElement = textToBulletPoint(text);
    if (!bulletElement) {
      return;
    }

    noteArea.appendChild(bulletElement);
    noteArea.appendChild(document.createElement('br'));
    placeCaretAtEnd(noteArea);
    noteArea.focus();
    updateCharCount();
    saveNotes();
  }

  function serializeNotes() {
    return JSON.stringify({
      title: noteHeading.textContent.trim() || 'My Notes',
      content: noteArea.innerHTML,
    }, null, 2);
  }

  // Load saved note content.
  async function loadNotes() {
    const content = await window.fileAPI.read(STORAGE_FILE);
    if (content) {
      try {
        const parsed = JSON.parse(content);
        if (parsed && typeof parsed === 'object') {
          if (typeof parsed.title === 'string' && parsed.title.trim()) {
            noteHeading.textContent = parsed.title.trim();
          }

          if (typeof parsed.content === 'string') {
            noteArea.innerHTML = parsed.content;
          }
        } else {
          noteArea.innerHTML = content;
        }
      } catch {
        noteArea.innerHTML = content;
      }

      updateCharCount();
    }
  }

  // Refresh character counter.
  function updateCharCount() {
    const text = noteArea.innerText || '';
    charCount.textContent = `${text.length} chars`;
  }

  noteHeading.addEventListener('input', () => {
    if (!noteHeading.textContent.trim()) {
      noteHeading.textContent = 'My Notes';
    }
    saveNotes();
  });

  noteHeading.addEventListener('blur', saveNotes);

  noteHeading.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      noteHeading.blur();
    }
  });

  // Font size control.
  fontSizeInput.addEventListener("input", () => {
    document.execCommand("fontSize", false, "7");
    const fontElements = document.getElementsByTagName("font");
    for (let el of fontElements) {
      el.removeAttribute("size");
      el.style.fontSize = `${fontSizeInput.value}px`;
    }
  });

  // Font color control.
  fontColorInput.addEventListener("input", () => {
    document.execCommand("foreColor", false, fontColorInput.value);
    noteArea.focus();
  });

  // Highlight color control.
  highlightColorInput.addEventListener("input", () => {
    document.execCommand("hiliteColor", false, highlightColorInput.value);
  });

  // Persist the current note.
  async function saveNotes() {
    await window.fileAPI.write(STORAGE_FILE, serializeNotes());
  }

  // Autosave while typing.
  noteArea.addEventListener("input", () => {
    updateCharCount();
    saveNotes();
  });

  noteArea.addEventListener('keydown', (event) => {
    if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'h') {
      event.preventDefault();
      const headingText = prompt('Enter topic heading:');
      if (headingText) {
        insertTopicHeading(headingText);
      }
    }
  });

  captureClipboardBtn.addEventListener('click', async () => {
    const clipboardText = await window.clipboardAPI.readText();
    if (clipboardText && clipboardText.trim()) {
      appendClipboardText(clipboardText);
    }
  });

  // Turn paste input into one bullet block.
  noteArea.addEventListener('paste', (e) => {
    e.preventDefault();
    
    const text = e.clipboardData?.getData('text/plain') || '';
    
    if (!text.trim()) return;

    // Build one bullet from pasted text.
    const bulletElement = textToBulletPoint(text);
    
    if (bulletElement) {
      // Insert the new bullet block.
      noteArea.appendChild(bulletElement);
      
      // Add spacing for the next entry.
      noteArea.appendChild(document.createElement('br'));
      
      // Keep cursor at the end after insert.
      const range = document.createRange();
      range.selectNodeContents(noteArea);
      range.collapse(false);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      
      noteArea.focus();
      saveNotes();
    }
  });

  // Export note text as a local file.
  saveAsBtn.addEventListener("click", () => {
    const title = noteHeading.textContent.trim() || 'My Notes';
    const fileName = `${title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.txt`;
    
    const blob = new Blob([`${title}\n\n${noteArea.innerText}`], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
  });

  // Manual save action.
  saveBtn.addEventListener("click", async () => {
    await saveNotes();
  });

  // Auto-capture clipboard updates as bullet entries.
  if (window.clipboardAPI) {
    window.clipboardAPI.onClipboardUpdate((data) => {
      const text = typeof data === 'object' ? data.text : data;
      if (!text || !text.trim()) {
        return;
      }

      appendClipboardText(text);
    });
  }

  // Initial load.
  loadNotes();
})();
