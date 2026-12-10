export interface BionicSegment {
  leadingPunctuation: string;
  boldPart: string;
  restPart: string;
  trailingPunctuation: string;
  isWhitespace: boolean;
  raw: string;
}

const TOKEN_SPLIT_REGEX = /(\s+)/;
const WORD_PARTS_REGEX = /^([^\p{L}\p{N}]*)([\p{L}\p{N}'’-]+)([^\p{L}\p{N}]*)$/u;

/**
 * Computes the number of leading characters to bold in a word (40-50% fixation point).
 */
export function getFixationLength(word: string): number {
  const len = word.length;
  if (len <= 1) return len;
  if (len <= 3) return 1;
  if (len === 4) return 2;
  return Math.max(2, Math.ceil(len * 0.45));
}

/**
 * Splits a single word token into punctuation and bionic bold/rest segments.
 */
export function toBionicToken(token: string): BionicSegment {
  if (/^\s+$/.test(token)) {
    return {
      leadingPunctuation: "",
      boldPart: "",
      restPart: token,
      trailingPunctuation: "",
      isWhitespace: true,
      raw: token,
    };
  }

  const match = token.match(WORD_PARTS_REGEX);
  if (!match) {
    return {
      leadingPunctuation: "",
      boldPart: "",
      restPart: token,
      trailingPunctuation: "",
      isWhitespace: false,
      raw: token,
    };
  }

  const [, leadingPunctuation, coreWord, trailingPunctuation] = match;
  const fixation = getFixationLength(coreWord);

  return {
    leadingPunctuation,
    boldPart: coreWord.slice(0, fixation),
    restPart: coreWord.slice(fixation),
    trailingPunctuation,
    isWhitespace: false,
    raw: token,
  };
}

/**
 * Converts a string into an array of Bionic Reading segments preserving whitespace and punctuation.
 */
export function parseBionicText(text: string): BionicSegment[] {
  if (!text) return [];
  return text
    .split(TOKEN_SPLIT_REGEX)
    .filter((part) => part.length > 0)
    .map(toBionicToken);
}
