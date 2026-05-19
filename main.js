const { app, BrowserWindow, clipboard, ipcMain, globalShortcut } = require("electron");
const path = require("path");
const storage = require("./storage");
const Summarizer = require("./summarizer-util");

let win;
let lastText = "";
const summarizer = new Summarizer();
const GEMINI_KEY_FILE = "gemini-api-key.txt";

function createGeminiPrompt(text) {
  return [
    "You are a strict summarization assistant.",
    "Summarize the text into 3 to 5 concise bullet points.",
    "Preserve the key meaning, names, numbers, and keywords.",
    "Also generate a short, accurate heading.",
    "Return output in this exact plain text format:",
    "TITLE: <short heading>",
    "BULLETS:",
    "- <point 1>",
    "- <point 2>",
    "- <point 3>",
    "KEYWORDS: <comma-separated keywords>",
    "Do not return JSON.",
    "Text to summarize:",
    text,
  ].join("\n\n");
}

function extractJson(text) {
  const cleaned = text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const match = cleaned.match(/\{[\s\S]*\}/);
  return match ? match[0] : cleaned;
}

function parseKeywordsLine(line) {
  return line
    .split(/[;,]/)
    .map((word) => word.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function buildRobustFallbackBullets(text, maxCount = 5) {
  const fromSentenceRegex = (text.match(/[^.!?\n]+[.!?]?/g) || [])
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => line.length > 25)
    .slice(0, maxCount);

  if (fromSentenceRegex.length >= maxCount) {
    return fromSentenceRegex.slice(0, maxCount);
  }

  const clauseFallback = text
    .split(/\n+|;\s+|:\s+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => line.length > 25);

  const merged = [...fromSentenceRegex];
  const seen = new Set(merged.map((line) => line.toLowerCase()));
  for (const item of clauseFallback) {
    if (merged.length >= maxCount) break;
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      merged.push(item);
      seen.add(key);
    }
  }

  return merged.slice(0, maxCount);
}

function buildMinimumBullets(primaryBullets, fallbackBullets, minCount = 3, maxCount = 5) {
  const normalizedPrimary = (primaryBullets || [])
    .map((point) => point.trim())
    .filter(Boolean);
  const normalizedFallback = (fallbackBullets || [])
    .map((point) => point.trim())
    .filter(Boolean);

  const merged = [...normalizedPrimary];
  const seen = new Set(merged.map((point) => point.toLowerCase()));

  for (const point of normalizedFallback) {
    if (merged.length >= maxCount) break;
    const key = point.toLowerCase();
    if (!seen.has(key)) {
      merged.push(point);
      seen.add(key);
    }
  }

  if (merged.length === 0) {
    return normalizedFallback.slice(0, maxCount);
  }

  if (merged.length < minCount) {
    return normalizedFallback.slice(0, maxCount);
  }

  return merged.slice(0, maxCount);
}

function parseGeminiResponse(rawText, originalText) {
  const localFromOriginal = summarizer.summarizeWithHeading(originalText, 5);
  const robustFallbackBullets = buildMinimumBullets(
    localFromOriginal.bullets,
    buildRobustFallbackBullets(originalText, 5),
    5,
    5
  );

  // First try strict JSON parsing.
  try {
    const parsed = JSON.parse(extractJson(rawText));
    const bullets = Array.isArray(parsed.bullets) ? parsed.bullets.filter(Boolean).slice(0, 5) : [];
    const keywords = Array.isArray(parsed.keywords) ? parsed.keywords.filter(Boolean).slice(0, 8) : [];
    const heading = parsed.heading || summarizer.generateHeading(keywords, originalText);
    const finalBullets = buildMinimumBullets(bullets, robustFallbackBullets, 5, 5);

    if (finalBullets.length > 0) {
      return {
        heading,
        bullets: finalBullets,
        keywords: keywords.length > 0 ? keywords : localFromOriginal.keywords,
        source: "gemini",
        sourceReason: finalBullets.length > bullets.length
          ? "Gemini API response (JSON + local enrichment)"
          : "Gemini API response (JSON)",
      };
    }
  } catch {
    // Fall through to tolerant text parser.
  }

  const cleaned = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
  const lines = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  let heading = "";
  const bullets = [];
  let keywords = [];

  for (const line of lines) {
    const keywordMatch = line.match(/^(keywords?|key terms?)\s*:\s*(.+)$/i);
    if (keywordMatch) {
      keywords = parseKeywordsLine(keywordMatch[2]);
      continue;
    }

    const bulletMatch = line.match(/^(?:\d+[\).]\s+|[-*•]\s+)(.+)$/);
    if (bulletMatch) {
      bullets.push(bulletMatch[1].trim());
      continue;
    }

    const headingMatch = line.match(/^(?:title|heading)\s*:\s*(.+)$/i);
    if (headingMatch && !heading) {
      heading = headingMatch[1].trim();
      continue;
    }

    if (
      !heading &&
      line.length > 5 &&
      line.length < 90 &&
      !line.startsWith("{") &&
      !line.includes('"bullets"') &&
      !line.includes('"heading"')
    ) {
      heading = line.replace(/^#+\s*/, "").trim();
    }
  }

  const cleanBullets = bullets
    .map((point) => point.trim())
    .filter((point) => point.length > 0)
    .filter((point) => !point.includes('"heading"') && !point.includes('"bullets"') && !point.startsWith("{"));

  const fallbackBullets = buildMinimumBullets(cleanBullets, robustFallbackBullets, 5, 5);

  if (fallbackBullets.length === 0) {
    const sentenceBullets = summarizer
      .extractSentences(cleaned)
      .slice(0, 5)
      .map((sentence) => sentence.trim())
      .filter(Boolean)
      .filter((point) => !point.includes('"heading"') && !point.includes('"bullets"'));

    if (sentenceBullets.length > 0) {
      const finalSentenceBullets = buildMinimumBullets(sentenceBullets, robustFallbackBullets, 5, 5);
      return {
        heading: heading || localFromOriginal.heading,
        bullets: finalSentenceBullets,
        keywords: keywords.length > 0 ? keywords : localFromOriginal.keywords,
        source: "gemini",
        sourceReason: finalSentenceBullets.length > sentenceBullets.length
          ? "Gemini API response (text parsed + local enrichment)"
          : "Gemini API response (text parsed)",
      };
    }
  }

  if (fallbackBullets.length === 0) {
    throw new Error("Gemini response could not be parsed into summary bullets");
  }

  const finalKeywords = keywords.length > 0 ? keywords : localFromOriginal.keywords;
  const finalHeading = heading || summarizer.generateHeading(finalKeywords, originalText);

  return {
    heading: finalHeading,
    bullets: fallbackBullets,
    keywords: finalKeywords,
    source: "gemini",
    sourceReason: "Gemini API response (text parsed)",
  };
}

async function summarizeWithGemini(text, apiKey) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: createGeminiPrompt(text) }],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 512,
          },
        }),
      }
    );

          if (!response.ok) {
            const errorBody = await response.text();
            throw new Error(`Gemini request failed with status ${response.status}: ${errorBody.slice(0, 300)}`);
    }

    const data = await response.json();
    const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!candidateText) {
      throw new Error("Gemini returned an empty response");
    }

    return parseGeminiResponse(candidateText, text);
  } finally {
    clearTimeout(timeoutId);
  }
}

async function getSmartSummary(text) {
  const localSummary = summarizer.summarizeWithHeading(text, 5);
  const savedKey = storage.readFile(GEMINI_KEY_FILE)?.trim();

  if (!savedKey) {
    return { ...localSummary, source: "local", sourceReason: "No Gemini API key configured" };
  }

  try {
    return await summarizeWithGemini(text, savedKey);
  } catch (error) {
    console.error("Gemini summarization failed, falling back to local summarizer:", error);
    return {
      ...localSummary,
      source: "local",
      sourceReason: error instanceof Error ? error.message : "Gemini request failed",
    };
  }
}

async function handleClipboardText(text) {
  if (text.length > 50) {
    const summary = await getSmartSummary(text);
    if (win && !win.isDestroyed()) {
      win.webContents.send("clipboard-update", {
        text,
        summary,
      });
    }
    return;
  }

  if (win && !win.isDestroyed()) {
    win.webContents.send("clipboard-update", text);
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile("index.html");
}

app.whenReady().then(() => {
  createWindow();

  // Register global keyboard shortcuts
  globalShortcut.register("Control+N", () => {
    if (win && !win.isDestroyed()) {
      win.webContents.loadFile("notes.html");
    }
  });

  globalShortcut.register("Control+S", () => {
    if (win && !win.isDestroyed()) {
      win.webContents.loadFile("summary.html");
    }
  });

  // Clipboard monitor with automatic summarization
  setInterval(() => {
    const text = clipboard.readText();
    if (text && text !== lastText) {
      lastText = text;

      void handleClipboardText(text);
    }
  }, 1000);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  globalShortcut.unregisterAll();
  if (process.platform !== "darwin") app.quit();
});

// ==================== IPC HANDLERS FOR FILE STORAGE ====================

// Read clipboard text
ipcMain.handle("clipboard-read", () => {
  return clipboard.readText();
});

// Read file
ipcMain.handle("file-read", (event, filename) => {
  return storage.readFile(filename);
});

// Write file
ipcMain.handle("file-write", (event, filename, content) => {
  return storage.writeFile(filename, content);
});

// Delete file
ipcMain.handle("file-delete", (event, filename) => {
  return storage.deleteFile(filename);
});

// List files
ipcMain.handle("file-list", (event) => {
  return storage.listFiles();
});

// ==================== IPC HANDLERS FOR SUMMARIZATION ====================

// Summarize text
ipcMain.handle("summarize-text", (event, text) => {
  return getSmartSummary(text);
});
