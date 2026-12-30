const STOP_WORDS = new Set(
  `a about after again all also an and any are as asked at back be been before being broken but by
  call called came can charge charged charges check checked closed come completed confirm confirmed
  could cost desk did do done down during evening fault faulty fee fees few fine finished first fix
  fixed for from front get got guest guests had has have he her him his hotel how if in into is
  issue it its last late left manager matter may might more morning must need needed needs new next
  night no not now of off ok okay on one only open opened or other out over paid pay payment problem
  ready repair repaired replaced replacement report reported resolved room rooms said says she
  should so some sorted staff still team than that the their them then there these they this those
  to today told tomorrow tonight two until up very wanted wants was went were what when where which
  while who will with working works would yesterday yet`.split(/\s+/),
);
const STEM_LENGTH = 5;

function subjectStems(text: string): Set<string> {
  const words = text.toLowerCase().match(/[a-z]{2,}/g) ?? [];
  return new Set(
    words.filter((word) => !STOP_WORDS.has(word)).map((word) => word.slice(0, STEM_LENGTH)),
  );
}

export function shareSubject(a: string, b: string): boolean {
  const known = subjectStems(a);
  return [...subjectStems(b)].some((stem) => known.has(stem));
}
