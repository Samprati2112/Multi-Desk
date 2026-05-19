// Summarizer utility - generates summaries from text
class Summarizer {
  constructor() {
    // Common stop words to ignore
    this.stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
      'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be',
      'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
      'would', 'could', 'should', 'may', 'might', 'can', 'this', 'that',
      'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'what',
      'which', 'who', 'when', 'where', 'why', 'how', 'all', 'each', 'every',
      'both', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor',
      'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just'
    ]);
  }

  // Extract sentences from text
  extractSentences(text) {
    const sentences = text
      .match(/[^.!?]+[.!?]+/g) || [text];
    return sentences
      .map(s => s.trim())
      .filter(s => s.length > 0);
  }

  // Get important words from text
  getKeywords(text, limit = 15) {
    const words = text
      .toLowerCase()
      .match(/\b\w+\b/g) || [];

    const wordFreq = {};
    words.forEach(word => {
      if (!this.stopWords.has(word) && word.length > 3) {
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
    });

    return Object.entries(wordFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([word]) => word);
  }

  // Score sentences based on keywords
  scoreSentences(sentences, keywords) {
    return sentences.map((sentence, index) => {
      let score = 0;
      const lowerSentence = sentence.toLowerCase();

      keywords.forEach(keyword => {
        const count = (lowerSentence.match(new RegExp(keyword, 'g')) || []).length;
        score += count;
      });

      // Boost first and last sentences
      if (index === 0) score += keywords.length * 2;
      if (index === sentences.length - 1) score += keywords.length;

      return { sentence, score, index };
    });
  }

  // Generate summary
  summarize(text, bulletCount = 5) {
    if (!text || text.trim().length === 0) {
      return { bullets: [], keywords: [] };
    }

    const sentences = this.extractSentences(text);
    if (sentences.length === 0) return { bullets: [], keywords: [] };

    const keywords = this.getKeywords(text);
    const scoredSentences = this.scoreSentences(sentences, keywords);

    // Sort by score and get top sentences
    const topSentences = scoredSentences
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.min(bulletCount, sentences.length))
      .sort((a, b) => a.index - b.index) // Re-sort by original order
      .map(item => item.sentence.trim());

    return {
      bullets: topSentences,
      keywords: keywords.slice(0, 8)
    };
  }

  // Generate smart heading from keywords
  generateHeading(keywords, text) {
    if (keywords.length === 0) return 'Summary';

    // Get top 2-3 keywords to form heading
    const topKeywords = keywords.slice(0, 3);
    
    // Find the most frequently appearing phrase
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    const firstSentence = sentences[0]?.trim() || '';
    
    // Extract subject from first sentence (usually first 3-4 words)
    const words = firstSentence.split(/\s+/).slice(0, 4).join(' ');
    
    // If we have a good subject, use it; otherwise use keywords
    if (words.length > 5 && words.length < 50) {
      return words.replace(/[,;:]+$/, ''); // Remove trailing punctuation
    }

    // Fallback: Create heading from keywords
    return topKeywords.map(k => k.charAt(0).toUpperCase() + k.slice(1)).join(' & ');
  }

  // Generate summary with heading
  summarizeWithHeading(text, bulletCount = 5) {
    const summary = this.summarize(text, bulletCount);
    const heading = this.generateHeading(summary.keywords, text);

    return {
      heading,
      bullets: summary.bullets,
      keywords: summary.keywords
    };
  }
}

module.exports = Summarizer;
