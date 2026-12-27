/**
 * Nearly-right spelling, for searches over a known list of names: places and
 * names in the admin panel, and the lists of the form kit. (The public
 * searches correct words from `search_words`, in the API's SpellingService.)
 */

/** How many letters of a typed word may be wrong: none in a short one, more in a long one. */
export function typosAllowed(letters: number): number {
  if (letters < 4) return 0;
  if (letters < 6) return 1;
  return letters < 12 ? 2 : 3;
}

const words = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);

/**
 * Letters added, dropped or changed between `typed` and the start of `word`
 * that fits it best, so a name can be found while it is still being typed.
 * Two swapped neighbours count as one.
 */
function typosToStart(typed: string, word: string): number {
  let before: number[] = [];
  let last = Array.from({ length: word.length + 1 }, (_, j) => j);
  for (let i = 1; i <= typed.length; i++) {
    const row = [i];
    for (let j = 1; j <= word.length; j++) {
      const same = typed[i - 1] === word[j - 1];
      let n = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (same ? 0 : 1));
      if (i > 1 && j > 1 && typed[i - 1] === word[j - 2] && typed[i - 2] === word[j - 1]) {
        n = Math.min(n, before[j - 2]! + 1);
      }
      row.push(n);
    }
    before = last;
    last = row;
  }
  return Math.min(...last);
}

/** Typos between a typed word and a name's word; null = another word. Numbers and Malayalam must match as typed. */
function wordTypos(typed: string, word: string): number | null {
  if (word.startsWith(typed)) return 0;
  const allowed = typosAllowed(typed.length);
  if (allowed === 0 || !/^[a-z]+$/.test(typed)) return null;
  const n = typosToStart(typed, word);
  // People rarely miss the first letter, so with two typos it has to be right.
  if (n > allowed || (n > 1 && typed[0] !== word[0])) return null;
  return n;
}

/**
 * How many letters of `typed` are wrong for it to be (the start of) `name`,
 * word by word in any order, or run together ("tamilnadu"). 0 = it fits as
 * typed; null = not this name.
 */
export function typosIn(typed: string, name: string): number | null {
  const typedWords = words(typed);
  const nameWords = words(name);
  if (typedWords.length === 0 || nameWords.length === 0) return null;
  const together = wordTypos(typedWords.join(''), nameWords.join(''));
  let apart: number | null = 0;
  for (const t of typedWords) {
    const fits = nameWords.map((w) => wordTypos(t, w)).filter((n) => n !== null);
    if (fits.length === 0) {
      apart = null;
      break;
    }
    apart += Math.min(...fits);
  }
  if (together === null || apart === null) return together ?? apart;
  return Math.min(together, apart);
}

/** What is left when vowels and doubled letters go: "kolam" and "Kollam" → "klm". */
const sound = (text: string) =>
  words(text)
    .join('')
    .replace(/[aeiouy]/g, '')
    .replace(/(.)\1+/g, '$1');

/**
 * The items whose name is nearly `typed`: fewest typos first, then those that
 * sound the same ("kolam": Kollam before Kolar), else in the list's own order.
 */
export function closestTo<T>(typed: string, items: readonly T[], nameOf: (item: T) => string): T[] {
  const typedSound = sound(typed);
  return items
    .flatMap((item) => {
      const name = nameOf(item);
      const typos = typosIn(typed, name);
      return typos === null ? [] : [{ item, typos, other: !sound(name).startsWith(typedSound) }];
    })
    .sort((a, b) => a.typos - b.typos || Number(a.other) - Number(b.other))
    .map((c) => c.item);
}
