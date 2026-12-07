export const STOP_WORDS = new Set([
  'a', 'an', 'the',
  'and', 'or', 'but', 'nor', 'so', 'yet',
  'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'from', 'up', 'down',
  'into', 'onto', 'upon', 'out', 'off', 'over', 'under', 'through', 'between',
  'about', 'after', 'before', 'during', 'without', 'within', 'along', 'across',
  'i', 'me', 'my', 'you', 'your', 'he', 'him', 'his', 'she', 'her', 'it', 'its',
  'we', 'us', 'our', 'they', 'them', 'their', 'who', 'what', 'which', 'this', 'that',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
  'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must',
  'can', 'get', 'got', 'go', 'goes', 'went', 'come', 'came',
  'as', 'if', 'when', 'than', 'because', 'while', 'where', 'how', 'all', 'each',
  'every', 'both', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'not',
  'only', 'same', 'too', 'very', 'just', 'also', 'now', 'here', 'there', 'then',
  'game', 'games', 'edition', 'version', 'vol', 'part',
]);

export const MIN_WORD_LENGTH = 3;

export const parseSearchTerms = (searchString: string): string[] => {
  const rawWords = searchString.toLowerCase().split(/\s+/);
  const result = new Set<string>();

  for (const word of rawWords) {
    const stripped = word.replace(/[^\w]/g, '');
    if (stripped.length < MIN_WORD_LENGTH || STOP_WORDS.has(stripped)) {
      continue;
    }

    if (word.length >= MIN_WORD_LENGTH) {
      result.add(word);
    }

    if (stripped !== word) {
      result.add(stripped);
    }
  }

  return [...result];
};
