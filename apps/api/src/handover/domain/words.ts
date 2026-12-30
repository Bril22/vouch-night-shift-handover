const SAME_THING: [RegExp, string][] = [
  [/\bair[- ]?con(?:s|ditioners?|ditioning)?\b|\ba\/?c\b/g, 'aircon'],
  [/\bwi-?fi\b/g, 'wifi'],
  [/\btelevisions?\b/g, 'tv'],
  [/\bkey[- ]cards?\b/g, 'keycard'],
];
const GENERIC_WORDS = new Set(
  `a an and at bill card charge claim cost dispute fault fee for from guest hotel in issue item
  matter missing new no not of on one payment problem repair replacement report request room service
  staff the to two unit with`.split(/\s+/),
);
const STEM_LENGTH = 5;

function stemsOf(text: string): Set<string> {
  const plain = SAME_THING.reduce(
    (rest, [pattern, name]) => rest.replace(pattern, name),
    text.toLowerCase(),
  );
  const words = (plain.match(/[a-z]{2,}/g) ?? []).map((word) => word.replace(/s$/, ''));
  return new Set(
    words.filter((word) => !GENERIC_WORDS.has(word)).map((word) => word.slice(0, STEM_LENGTH)),
  );
}

export function hasSubject(subject: string): boolean {
  return stemsOf(subject).size > 0;
}

export function countShared(a: string, b: string): number {
  const known = stemsOf(a);
  return [...stemsOf(b)].filter((stem) => known.has(stem)).length;
}

export function isNamedIn(subject: string, summary: string): boolean {
  return hasSubject(subject) && countShared(subject, summary) === stemsOf(subject).size;
}
