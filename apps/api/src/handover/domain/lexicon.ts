const HAN = /\p{Script=Han}/u;
const NUMBER = /\d+(?:[:.,]\d+)*/g;
const LATIN_WORD = /[\p{Script=Latin}\d]+/gu;

const NUMBER_WORDS = [
  ['zero'],
  ['one', 'first'],
  ['two', 'second'],
  ['three', 'third'],
  ['four', 'fourth'],
  ['five', 'fifth'],
  ['six', 'sixth'],
  ['seven', 'seventh'],
  ['eight', 'eighth'],
  ['nine', 'ninth'],
  ['ten', 'tenth'],
  ['eleven', 'eleventh'],
  ['twelve', 'twelfth'],
];
const HAN_DIGITS = '零一二三四五六七八九';
const HAN_NUMBER = /[零一二两三四五六七八九十百]+/g;
const HAN_WEEKDAY = /(?:周|星期|礼拜)([一二三四五六日天])/g;
const HAN_WEEKDAYS: Record<string, string> = {
  一: 'monday',
  二: 'tuesday',
  三: 'wednesday',
  四: 'thursday',
  五: 'friday',
  六: 'saturday',
  日: 'sunday',
  天: 'sunday',
};
const MONTHS =
  'january february march april may june july august september october november december'.split(
    ' ',
  );
const CALENDAR_WORDS = [...Object.values(HAN_WEEKDAYS), ...MONTHS];

export function normalize(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hasHan(text: string): boolean {
  return HAN.test(text);
}

function readHanNumbers(digits: string): string[] {
  if (/[十百]/.test(digits)) return [String(readHanNumber(digits))];
  const separate = Array.from(digits.replaceAll('两', '二'), (digit) => HAN_DIGITS.indexOf(digit));
  return separate.length > 2 ? [separate.join('')] : separate.map(String);
}

function readHanNumber(digits: string): number {
  let total = 0;
  let current = 0;
  for (const digit of digits.replaceAll('两', '二')) {
    if (digit === '十' || digit === '百') {
      total += (current || 1) * (digit === '十' ? 10 : 100);
      current = 0;
    } else {
      current = HAN_DIGITS.indexOf(digit);
    }
  }
  return total + current;
}

export function numbersIn(text: string): string[] {
  return text.match(NUMBER) ?? [];
}

const withoutThousands = (number: string) => number.replace(/,(?=\d{3})/g, '');
const isGrouped = (number: string) => /^\d{1,3}(?:,\d{3})+$/.test(number);

export function knownNumbers(source: string): Set<string> {
  const written = numbersIn(source).flatMap((number) => [
    withoutThousands(number),
    ...(isGrouped(number) ? number.split(',') : []),
  ]);
  const words = new Set(source.toLowerCase().match(LATIN_WORD) ?? []);
  const spelled = NUMBER_WORDS.flatMap((names, value) =>
    names.some((name) => words.has(name)) ? [String(value)] : [],
  );
  const han = (source.match(HAN_NUMBER) ?? []).flatMap(readHanNumbers);
  return new Set([...written, ...spelled, ...han]);
}

export function isKnownNumber(number: string, known: ReadonlySet<string>): boolean {
  if (known.has(withoutThousands(number))) return true;
  return isGrouped(number) && number.split(',').every((part) => known.has(part));
}

export function knownWords(source: string): Set<string> {
  const words = source.toLowerCase().match(LATIN_WORD) ?? [];
  const weekdays = [...source.matchAll(HAN_WEEKDAY)].map(([, day]) => HAN_WEEKDAYS[day]);
  const expanded = CALENDAR_WORDS.filter((name) =>
    words.some((word) => word.length >= 3 && name.startsWith(word)),
  );
  return new Set([...words, ...weekdays, ...expanded]);
}

export function containsToken(source: string, token: string): boolean {
  if (token === '') return false;
  const pattern = new RegExp(
    `(?:(?<![A-Za-z\\d])|(?<![A-Za-z])(?:room|rm|r))${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z\\d])`,
    'i',
  );
  return pattern.test(source);
}
