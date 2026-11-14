const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

function firstGrapheme(word: string): string {
  const [first] = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(word);
  return first?.segment ?? "";
}

/**
 * Avatar text. CJK names get one character ("照合事務局 デモ" → "照"): two characters from
 * different words read as a fragment. Other names (Latin, Vietnamese) get the first letters of the
 * first and the last word ("Jane Q Doe" → "JD"), one letter for a single word. Graphemes, not
 * code units, so a letter written with combining diacritics stays whole.
 */
export function avatarInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (CJK.test(words[0])) return firstGrapheme(words[0]);
  const last = words.length > 1 ? firstGrapheme(words[words.length - 1]) : "";
  return `${firstGrapheme(words[0])}${last}`.toUpperCase();
}
