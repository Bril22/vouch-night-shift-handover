import type { Entry } from './entry.js';
import type { Fact, Topic } from './fact.js';
import { hasOtherGuest, isAside, signalOf } from './track.js';
import { countShared, hasSubject } from './words.js';

export interface Report {
  facts: Fact[];
  current: Fact[];
  isClosed: boolean;
}

export interface Matter {
  facts: Fact[];
  reports: Report[];
  openedOn: string | null;
  closedOn: string | null;
  closedBy: Fact | null;
  reopenedAfter: string | null;
  unconfirmedClose: Fact | null;
}

interface Match {
  matter: Matter;
  report: Report;
}

const MIXED_TOPICS = new Set<Topic>([
  'room_fault',
  'equipment_fault',
  'charge',
  'guest_request',
  'service_complaint',
  'security',
  'parcel',
  'keycard',
]);

export function splitMatters(facts: Fact[], forcedOpen: ReadonlySet<Fact>): Matter[] {
  const matters: Matter[] = [];
  const isOpening = (fact: Fact) => signalOf(fact) === 'open' || forcedOpen.has(fact);

  for (const morning of new Set(facts.map(({ entry }) => entry.morning))) {
    const tonight = facts.filter(({ entry }) => entry.morning === morning);
    for (const fact of tonight.filter(isOpening)) addOpenFact(matters, fact);
    for (const fact of tonight.filter((found) => !isOpening(found))) addSettledFact(matters, fact);
  }
  return matters;
}

function newMatter(fact: Fact, change: Partial<Matter>): Matter {
  return {
    facts: [fact],
    reports: [],
    openedOn: null,
    closedOn: null,
    closedBy: null,
    reopenedAfter: null,
    unconfirmedClose: null,
    ...change,
  };
}

const newReport = (fact: Fact): Report => ({ facts: [fact], current: [fact], isClosed: false });

function addOpenFact(matters: Matter[], fact: Fact): void {
  const reports = reportsFor(fact, matters);
  const known = bestMatches(fact, reports.filter(isOpen)).at(-1);
  const closed = bestMatches(
    fact,
    reports.filter(({ matter }) => matter.closedOn !== null),
  ).at(-1);
  const single = reports.filter(isOpen);

  if (known) {
    addToMatter(known, fact);
  } else if (!hasSubject(fact.subject) && fact.effect !== 'opens' && single.length === 1) {
    const [{ matter, report }] = single;
    matter.facts.push(fact);
    report.facts.push(fact);
    report.current.push(fact);
  } else if (closed) {
    reopen(closed.matter, fact);
  } else {
    matters.push(newMatter(fact, { reports: [newReport(fact)], openedOn: fact.entry.morning }));
  }
}

function addToMatter({ matter, report }: Match, fact: Fact): void {
  matter.facts.push(fact);
  matter.unconfirmedClose = null;
  if (MIXED_TOPICS.has(fact.topic) && fact.effect === 'opens') {
    matter.reports.push(newReport(fact));
  } else {
    report.facts.push(fact);
    report.current = [fact];
  }
}

function reopen(matter: Matter, fact: Fact): void {
  matter.facts.push(fact);
  matter.reports = [newReport(fact)];
  matter.openedOn = fact.entry.morning;
  matter.reopenedAfter = matter.closedOn;
  matter.closedOn = null;
  matter.closedBy = null;
}

function addSettledFact(matters: Matter[], fact: Fact): void {
  const open = reportsFor(fact, matters, { anyTopic: true })
    .filter(isOpen)
    .filter(({ report }) => !isAside(fact) || !isReportedIn(fact.entry, report));
  const matches = bestMatches(fact, open);
  const owners = new Set(matches.map(({ matter }) => matter));
  const [owner] = owners;
  const isClosing = signalOf(fact) === 'closed';

  if (owners.size === 1 && (!isClosing || closeReports(owner, matches, fact))) {
    owner.facts.push(fact);
  } else if (isClosing && soundsFinished(fact) && open.length > 0) {
    const doubtful = owners.size > 0 ? owners : new Set(open.map(({ matter }) => matter));
    for (const matter of doubtful) {
      matter.facts.push(fact);
      matter.unconfirmedClose = fact;
    }
  } else {
    matters.push(newMatter(fact, {}));
  }
}

function closeReports(matter: Matter, matches: Match[], closing: Fact): boolean {
  const reports = matches.map(({ report }) => report);
  const finished = reports.filter((report) => isLastWord(closing, report));
  for (const report of finished) report.isClosed = true;

  if (matter.reports.every((report) => report.isClosed)) {
    matter.closedOn = closing.entry.morning;
    matter.closedBy = closing;
    matter.unconfirmedClose = null;
  }
  return finished.length > 0 || reports.some((report) => cameBack(closing, report));
}

const isOpen = ({ report }: Match) => !report.isClosed;

function isReportedIn(entry: Entry, { facts }: Report): boolean {
  return facts.some((fact) => fact.entry.id === entry.id);
}

function reportsFor(fact: Fact, matters: Matter[], { anyTopic = false } = {}): Match[] {
  return matters
    .filter(({ facts }) => !facts.some(({ entry }) => hasOtherGuest(entry, fact.entry)))
    .flatMap((matter) => matter.reports.map((report) => ({ matter, report })))
    .filter(({ report }) => anyTopic || report.facts[0].topic === fact.topic);
}

function bestMatches(fact: Fact, candidates: Match[]): Match[] {
  const scored = candidates
    .map((match) => ({ match, score: similarity(fact, match.report) }))
    .filter(({ score }) => score > 0);
  const best = Math.max(...scored.map(({ score }) => score));
  return scored.filter(({ score }) => score === best).map(({ match }) => match);
}

function similarity(fact: Fact, { facts }: Report): number {
  if (facts[0].topic !== fact.topic) return 0;
  if (!MIXED_TOPICS.has(fact.topic)) return isAside(fact) ? 0 : 1;
  return countShared(facts.map(({ subject }) => subject).join(' '), fact.subject);
}

function msAfter(closing: Fact, { entry }: Fact): number | null {
  if (closing.entry.timestamp === null || entry.timestamp === null) return null;
  return Date.parse(entry.timestamp) - Date.parse(closing.entry.timestamp);
}

function gapsTonight(closing: Fact, { facts }: Report): (number | null)[] {
  return facts
    .filter(({ entry }) => entry.morning === closing.entry.morning)
    .map((fact) => msAfter(closing, fact));
}

function isLastWord(closing: Fact, report: Report): boolean {
  return gapsTonight(closing, report).every((gap) => gap !== null && gap <= 0);
}

function cameBack(closing: Fact, report: Report): boolean {
  return gapsTonight(closing, report).some((gap) => gap !== null && gap > 0);
}

function soundsFinished({ effect, topic }: Fact): boolean {
  return effect === 'resolves' || topic === 'check_out';
}
