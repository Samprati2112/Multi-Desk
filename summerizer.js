(() => {
  const setGeminiKeyBtn = document.getElementById('setGeminiKeyBtn');
  const clearGeminiKeyBtn = document.getElementById('clearGeminiKeyBtn');
  const aiModeBadge = document.getElementById('aiModeBadge');
  const geminiKeyPanel = document.getElementById('geminiKeyPanel');
  const geminiKeyInput = document.getElementById('geminiKeyInput');
  const saveGeminiKeyBtn = document.getElementById('saveGeminiKeyBtn');
  const cancelGeminiKeyBtn = document.getElementById('cancelGeminiKeyBtn');
  const summaryHeading = document.getElementById('summaryHeading');
  const summaryBullets = document.getElementById('summaryBullets');
  const keywordsTags = document.getElementById('keywordsTags');
  const statusBox = document.getElementById('statusBox');
  const statusText = document.getElementById('statusText');
  const historyContainer = document.getElementById('historyContainer');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');
  const saveCurrentBtn = document.getElementById('saveCurrentBtn');
  const saveAsFileBtn = document.getElementById('saveAsFileBtn');
  const saveToNotesBtn = document.getElementById('saveToNotesBtn');

  const HISTORY_FILE = 'summary-history.json';
  const SAVED_SUMMARIES_FILE = 'saved-summaries.txt';
  const GEMINI_KEY_FILE = 'gemini-api-key.txt';
  let summaryHistory = [];
  let currentSummary = null;
  let currentText = null;
  let hasGeminiKey = false;

  function updateAiBadge() {
    if (!hasGeminiKey) {
      aiModeBadge.textContent = 'Local mode';
      aiModeBadge.className = 'px-3 py-1 rounded-full text-xs font-semibold bg-slate-700 text-slate-100';
      return;
    }

    if (!navigator.onLine) {
      aiModeBadge.textContent = 'Gemini saved, offline';
      aiModeBadge.className = 'px-3 py-1 rounded-full text-xs font-semibold bg-amber-700 text-amber-100';
      return;
    }

    aiModeBadge.textContent = 'Gemini ready';
    aiModeBadge.className = 'px-3 py-1 rounded-full text-xs font-semibold bg-emerald-700 text-emerald-100';
  }

  async function loadGeminiKeyState() {
    const content = await window.fileAPI.read(GEMINI_KEY_FILE);
    hasGeminiKey = Boolean(content && content.trim());
    updateAiBadge();
  }

  async function saveGeminiKey(value) {
    const trimmed = value.trim();
    if (!trimmed) {
      await window.fileAPI.delete(GEMINI_KEY_FILE);
      hasGeminiKey = false;
      updateAiBadge();
      return;
    }

    const saved = await window.fileAPI.write(GEMINI_KEY_FILE, trimmed);
    if (!saved) {
      throw new Error('Could not write Gemini API key to local storage');
    }
    hasGeminiKey = true;
    updateAiBadge();
  }

  setGeminiKeyBtn.addEventListener('click', async () => {
    geminiKeyPanel.classList.remove('hidden');
    geminiKeyInput.focus();
  });

  saveGeminiKeyBtn.addEventListener('click', async () => {
    try {
      await saveGeminiKey(geminiKeyInput.value);
      geminiKeyPanel.classList.add('hidden');
      geminiKeyInput.value = '';
      statusBox.classList.remove('hidden');
      statusText.textContent = hasGeminiKey
        ? 'Gemini API key saved. Gemini will be used automatically when online.'
        : 'Gemini API key was not saved.';
    } catch (error) {
      console.error('Failed to save Gemini key:', error);
      statusBox.classList.remove('hidden');
      statusText.textContent = 'Could not save the Gemini API key. Check file permissions and try again.';
    }
  });

  cancelGeminiKeyBtn.addEventListener('click', () => {
    geminiKeyInput.value = '';
    geminiKeyPanel.classList.add('hidden');
  });

  clearGeminiKeyBtn.addEventListener('click', async () => {
    if (!confirm('Remove the saved Gemini API key from this device?')) {
      return;
    }

    try {
      await saveGeminiKey('');
      geminiKeyPanel.classList.add('hidden');
      geminiKeyInput.value = '';
      statusBox.classList.remove('hidden');
      statusText.textContent = 'Gemini API key removed. Local summarizer is active.';
    } catch (error) {
      console.error('Failed to remove Gemini key:', error);
      statusBox.classList.remove('hidden');
      statusText.textContent = 'Could not remove the Gemini API key.';
    }
  });

  window.addEventListener('online', updateAiBadge);
  window.addEventListener('offline', updateAiBadge);

  // Load summary history from storage.
  async function loadHistory() {
    const content = await window.fileAPI.read(HISTORY_FILE);
    if (content) {
      try {
        summaryHistory = JSON.parse(content);
        renderHistory();
      } catch (error) {
        console.error('Error loading history:', error);
        summaryHistory = [];
      }
    }
  }

  // Persist history.
  async function saveHistory() {
    await window.fileAPI.write(HISTORY_FILE, JSON.stringify(summaryHistory, null, 2));
  }

  // Store the current summary in history.
  async function addToHistory(text, summary) {
    const timestamp = new Date().toLocaleString();
    const preview = summary.bullets[0]?.substring(0, 50) + '...' || 'Summary generated';
    
    summaryHistory.unshift({
      timestamp,
      heading: summary.heading || 'Summary',
      preview,
      fullText: text,
      bullets: summary.bullets,
      keywords: summary.keywords,
      source: summary.source || 'local',
      sourceReason: summary.sourceReason || ''
    });

    // Keep history compact.
    if (summaryHistory.length > 20) {
      summaryHistory = summaryHistory.slice(0, 20);
    }

    await saveHistory();
    renderHistory();
  }

  // Render history cards.
  function renderHistory() {
    if (summaryHistory.length === 0) {
      historyContainer.innerHTML = '<p class="text-gray-500 italic text-sm">No summaries yet...</p>';
      return;
    }

    historyContainer.innerHTML = summaryHistory.map((item, idx) => `
      <div class="bg-[#0f172a] p-4 rounded border border-gray-600 cursor-pointer hover:border-blue-500 transition-colors" data-index="${idx}">
        <div class="text-xs text-gray-400">${item.timestamp}</div>
        <div class="text-sm font-semibold text-blue-400 mt-1">${item.heading}</div>
        <div class="text-xs text-gray-500 mt-1 line-clamp-1">${item.preview}</div>
        <div class="mt-2 text-[11px] inline-flex items-center px-2 py-0.5 rounded-full ${item.source === 'gemini' ? 'bg-emerald-900 text-emerald-200' : 'bg-slate-700 text-slate-200'}">
          ${item.source === 'gemini' ? 'Gemini AI' : 'Local summarizer'}
        </div>
      </div>
    `).join('');

    // Open an item when a history card is clicked.
    historyContainer.querySelectorAll('[data-index]').forEach(el => {
      el.addEventListener('click', () => {
        const idx = parseInt(el.dataset.index);
        displaySummary(summaryHistory[idx].fullText, {
          heading: summaryHistory[idx].heading,
          bullets: summaryHistory[idx].bullets,
          keywords: summaryHistory[idx].keywords,
          source: summaryHistory[idx].source,
          sourceReason: summaryHistory[idx].sourceReason
        });
      });
    });
  }

  // Basic text stats helper.
  function updateStats(text) {
    const chars = text.length;
    const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
    return { chars, words };
  }

  // Paint summary data in the UI.
  function displaySummary(text, summaryData) {
    // Heading line
    const heading = summaryData.heading || 'Summary';
    summaryHeading.innerHTML = `
      <i class="fa-solid fa-sparkles mr-3 text-yellow-400"></i>
      <span>${heading}</span>
    `;

    // Bullet list
    if (summaryData.bullets && summaryData.bullets.length > 0) {
      summaryBullets.innerHTML = summaryData.bullets.map((bullet, idx) => `
        <li class="bg-green-900 bg-opacity-30 p-4 rounded border-l-4 border-green-500">
          <div class="flex items-start gap-3">
            <span class="flex-shrink-0 bg-green-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">${idx + 1}</span>
            <span class="text-gray-200 text-sm leading-relaxed">${bullet}</span>
          </div>
        </li>
      `).join('');
    } else {
      summaryBullets.innerHTML = '<li class="text-gray-500 italic text-sm">No summary available</li>';
    }

    // Keyword chips
    if (summaryData.keywords && summaryData.keywords.length > 0) {
      keywordsTags.innerHTML = summaryData.keywords.map(keyword => `
        <span class="bg-purple-900 text-purple-200 px-3 py-1 rounded text-xs font-medium">
          ${keyword}
        </span>
      `).join('');
    } else {
      keywordsTags.innerHTML = '<span class="bg-purple-900 text-purple-200 px-2 py-1 rounded text-xs">None</span>';
    }

    // Cache the currently displayed summary.
    currentSummary = summaryData;
    currentText = text;

    // Enable actions now that data is available.
    saveCurrentBtn.disabled = false;
    saveAsFileBtn.disabled = false;
    saveToNotesBtn.disabled = false;

    // Status text under the toolbar.
    statusBox.classList.remove('hidden');
    const sourceLabel = summaryData.source === 'gemini' ? 'Gemini AI' : 'Local summarizer';
    const reasonSuffix = summaryData.sourceReason ? ` | ${summaryData.sourceReason}` : '';
    statusText.textContent = `✨ ${sourceLabel} generated this summary (${summaryData.bullets?.length || 0} key points)${reasonSuffix}`;
  }

  // Build plain text output for file save/export.
  function formatSummaryForSave(text, summary) {
    const timestamp = new Date().toLocaleString();
    const heading = summary.heading || 'Summary';
    return `
════════════════════════════════════════════════════════════════
${heading}
📅 ${timestamp}
════════════════════════════════════════════════════════════════

📝 KEY POINTS:
${summary.bullets.map((bullet, i) => `${i + 1}. ${bullet}`).join('\n')}

🏷️  KEY TERMS: ${summary.keywords.join(', ')}

════════════════════════════════════════════════════════════════
`;
  }

  // Append current summary to saved summaries file.
  saveCurrentBtn.addEventListener('click', async () => {
    if (!currentSummary || !currentText) return;

    const formatted = formatSummaryForSave(currentText, currentSummary);
    
    // Read existing content first.
    let existing = await window.fileAPI.read(SAVED_SUMMARIES_FILE) || '';
    
    // Append latest summary.
    const updated = existing + '\n' + formatted;
    await window.fileAPI.write(SAVED_SUMMARIES_FILE, updated);
    
    statusText.textContent = '✅ Summary saved successfully!';
    statusBox.classList.remove('hidden');
    
    setTimeout(() => {
      statusBox.classList.add('hidden');
    }, 3000);
  });

  // Download the current summary as a text file.
  saveAsFileBtn.addEventListener('click', () => {
    if (!currentSummary || !currentText) return;

    const formatted = formatSummaryForSave(currentText, currentSummary);
    const blob = new Blob([formatted], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `summary-${new Date().getTime()}.txt`;
    link.click();
    
    statusText.textContent = '✅ Summary exported to Downloads!';
    statusBox.classList.remove('hidden');
    
    setTimeout(() => {
      statusBox.classList.add('hidden');
    }, 3000);
  });

  // Append current summary to notes storage.
  saveToNotesBtn.addEventListener('click', async () => {
    if (!currentSummary || !currentText) return;

    const formatted = formatSummaryForSave(currentText, currentSummary);
    
    // Read existing notes first.
    let existing = await window.fileAPI.read('notes.txt') || '';
    
    // Append this summary block.
    const updated = existing + '\n' + formatted;
    await window.fileAPI.write('notes.txt', updated);
    
    statusText.textContent = '✅ Summary added to Notes!';
    statusBox.classList.remove('hidden');
    
    setTimeout(() => {
      statusBox.classList.add('hidden');
    }, 3000);
  });

  // Receive clipboard summaries from the main process.
  if (window.clipboardAPI) {
    window.clipboardAPI.onClipboardUpdate((data) => {
      // payload shape: { text, summary }
      if (typeof data === 'object' && data.text && data.summary) {
        displaySummary(data.text, data.summary);
        addToHistory(data.text, data.summary);
      }
    });
  }

  // Clear history list.
  clearHistoryBtn.addEventListener('click', () => {
    if (confirm('Clear all summaries from history?')) {
      summaryHistory = [];
      saveHistory();
      renderHistory();
      statusText.textContent = 'History cleared!';
    }
  });

  // Initial load.
  updateAiBadge();
  loadGeminiKeyState();
  loadHistory();
})();