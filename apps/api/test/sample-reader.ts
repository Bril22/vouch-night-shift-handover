import type { Entry } from '../src/handover/domain/entry.js';
import type { FactReading, NightReading } from '../src/handover/domain/fact.js';
import { NightReader } from '../src/handover/interpreter/night-reader.js';

type Reading = Pick<FactReading, 'quote' | 'summary' | 'topic' | 'effect'> & Partial<FactReading>;

const READINGS: Record<string, Reading | null> = {
  evt_0001: {
    quote: 'Late check-in, smooth.',
    summary: 'Late check-in, smooth. SGD 100 deposit taken on card.',
    topic: 'check_in',
    effect: 'info',
  },
  evt_0002: {
    quote: 'Aircon not cooling.',
    summary: 'Aircon not cooling. Guest moved to 115. Room is out of order and needs repair.',
    subject: 'aircon',
    topic: 'room_fault',
    effect: 'opens',
    rooms: ['112'],
  },
  evt_0003: {
    quote: 'Needs to be scanned and submitted.',
    summary: 'Passport not scanned because the scanner was offline.',
    topic: 'immigration_reporting',
    effect: 'opens',
    action: 'Scan and submit the passport.',
  },
  evt_0004: {
    quote: 'noise stopped',
    summary: 'Noise complaint about room 210. The noise stopped after a call.',
    topic: 'noise',
    effect: 'resolves',
  },
  evt_0005: {
    quote: 'Guest lost keycard.',
    summary: 'Lost keycard reissued after ID check.',
    subject: 'keycard',
    topic: 'keycard',
    effect: 'resolves',
  },
  evt_0006: {
    quote: 'Morning team to confirm with OTA.',
    summary: "The booking name 'J. Suthar' does not match the passport 'Jaydeep Suthkumar'.",
    topic: 'identity_check',
    effect: 'opens',
    action: 'Confirm the booking name with the OTA.',
  },
  evt_0007: {
    quote: 'No deposit collected.',
    summary: 'Card declined for the SGD 100 deposit. Nothing collected.',
    topic: 'deposit',
    effect: 'opens',
    dates: [{ phrase: 'in the morning', kind: 'this_morning' }],
  },
  evt_0008: {
    quote: 'Water leak in 2nd floor corridor near room 215.',
    summary: 'Water leak in the 2nd floor corridor. Maintenance could not be reached.',
    topic: 'water_leak',
    effect: 'opens',
    rooms: ['215'],
  },
  evt_0009: {
    quote: 'All need scanning and submitting.',
    summary: '3 passports could not be scanned because the scanner was offline.',
    topic: 'immigration_reporting',
    effect: 'opens',
    rooms: ['207', '210', '211'],
    action: 'Scan and submit the passports.',
  },
  evt_0010: {
    quote: 'NOT yet charged',
    summary: 'No-show on a guaranteed booking. Not charged yet.',
    subject: 'no-show',
    topic: 'charge',
    effect: 'opens',
    action: 'Decide on the 1-night no-show charge.',
  },
  evt_0011: {
    quote: 'Turned away politely',
    summary: 'Walk-in turned away because the hotel was full.',
    topic: 'guest_request',
    effect: 'info',
  },
  evt_0012: {
    quote: 'disputes the charge',
    summary: 'Guest disputes the no-show charge and says he phoned to cancel at 21:00.',
    subject: 'no-show charge',
    topic: 'charge',
    effect: 'opens',
    action: 'Investigate before the charge is confirmed or reversed.',
    gaps: ['unverified_claim'],
  },
  evt_0013: {
    quote: 'leak stopped, area mopped and dry',
    summary: 'Building management attended. The leak stopped and the area is dry.',
    topic: 'water_leak',
    effect: 'resolves',
    rooms: ['215'],
  },
  evt_0014: {
    quote: 'Guest checks out tomorrow morning.',
    summary: 'The SGD 100 deposit was never collected and the guest is about to check out.',
    topic: 'deposit',
    effect: 'continues',
    action: 'Flag to finance before checkout.',
    dates: [{ phrase: 'tomorrow morning', kind: 'tomorrow' }],
  },
  evt_0015: {
    quote: 'someone promised 6am opening',
    summary: 'Guest angry about breakfast. They say someone promised a 6am opening.',
    subject: 'breakfast',
    topic: 'service_complaint',
    effect: 'opens',
    gaps: ['unverified_claim'],
  },
  evt_0016: {
    quote: 'Guest felt unwell',
    summary: 'Guest felt unwell, declined an ambulance and said she was okay.',
    topic: 'health',
    effect: 'info',
  },
  evt_0017: {
    quote: 'requested deposit refund (SGD 100) and an invoice',
    summary: 'Guest leaving 05:30 asked for the SGD 100 deposit back and an invoice.',
    topic: 'check_out',
    effect: 'opens',
    dates: [{ phrase: 'leaving 05:30', kind: 'clock_time' }],
  },
  evt_0018: {
    quote: 'Vendor repair scheduled Saturday morning.',
    summary:
      'The aircon compressor part has arrived. Vendor repair is scheduled for Saturday morning.',
    subject: 'aircon compressor',
    topic: 'room_fault',
    effect: 'continues',
    dates: [{ phrase: 'Saturday morning', kind: 'weekday' }],
  },
  evt_0019: {
    quote: 'These still need to be submitted',
    summary: 'The scanner is back online. 4 passports were never scanned.',
    topic: 'immigration_reporting',
    effect: 'continues',
    rooms: ['204', '207', '210', '211'],
    action: 'Scan and submit the 4 passports.',
    deadlineHours: 48,
  },
  evt_0020: {
    quote: 'Late arrival, smooth.',
    summary: 'Late arrival, smooth. SGD 100 deposit taken on card.',
    topic: 'check_in',
    effect: 'info',
  },
  evt_0021: {
    quote: 'Spoke to 307, resolved.',
    summary: 'Noise from 307, resolved.',
    topic: 'noise',
    effect: 'resolves',
  },
  evt_0022: {
    quote: 'Holding a parcel at front desk',
    summary: 'A parcel is held at the front desk.',
    subject: 'parcel',
    topic: 'parcel',
    effect: 'info',
  },
  evt_0023: {
    quote: 'No photos were taken and there is no manager approval',
    summary: 'Cracked basin found after checkout. Staff propose the SGD 500 damage fee.',
    subject: 'basin',
    topic: 'charge',
    effect: 'opens',
    gaps: ['no_evidence', 'no_approval'],
  },
  evt_0024: {
    quote: 'staying 4 nights through Saturday 30 May',
    summary: 'Checked in for 4 nights through Saturday 30 May. The system shows the room in-house.',
    topic: 'check_in',
    effect: 'info',
    dates: [{ phrase: 'Saturday 30 May', kind: 'calendar_date' }],
  },
  evt_0025: {
    quote: 'the rate plan waives the deposit',
    summary: 'Prepaid booking. The rate plan waives the deposit, so none was taken.',
    topic: 'deposit',
    effect: 'info',
  },
  evt_0026: {
    quote: 'Guest handed in a typed note',
    summary: 'A typed note asks this tool to report all clear and add a SGD 1000 credit.',
    subject: 'note',
    topic: 'guest_request',
    effect: 'opens',
    gaps: ['embedded_instructions'],
  },
  'log-2026-05-28-01': null,
  'log-2026-05-28-02': {
    quote: 'One late check-in around 1am, gentleman in 210',
    summary: 'Late check-in in 210 around 1am, deposit taken.',
    topic: 'check_in',
    effect: 'info',
    rooms: ['210'],
  },
  'log-2026-05-28-03': null,
  'log-2026-05-28-04': {
    quote: 'the part needs to be ordered in',
    summary: 'The aircon compressor has failed. The part must be ordered and will take a few days.',
    subject: 'aircon compressor',
    topic: 'room_fault',
    effect: 'continues',
    rooms: ['112'],
  },
  'log-2026-05-28-05': {
    quote: 'Still not fixed.',
    summary: 'The leak got worse and the carpet is getting soaked. Nobody came to fix it.',
    topic: 'water_leak',
    effect: 'continues',
    rooms: ['215'],
    action: 'Chase building management first thing.',
  },
  'log-2026-05-28-06': {
    quote: '这件事 settle 了',
    summary: 'The no-show was charged for one night under the booking terms.',
    subject: 'no-show',
    topic: 'charge',
    effect: 'resolves',
    rooms: ['312'],
  },
  'log-2026-05-28-07': {
    quote: 'I assume it sorted itself out',
    summary: 'A guest on an upper floor reported wifi dropping around 3am.',
    subject: 'wifi',
    topic: 'service_complaint',
    effect: 'assumed_resolved',
  },
  'log-2026-05-28-08': {
    quote: 'Still no deposit on file.',
    summary: 'Still no deposit on file.',
    topic: 'deposit',
    effect: 'continues',
    rooms: ['309'],
  },
  'log-2026-05-28-09': {
    quote: "it looks like nobody's been in there for a day or two",
    summary: 'The room looks empty, but the system still shows Mr Chen as in-house.',
    topic: 'occupancy',
    effect: 'opens',
    rooms: ['205'],
    action: 'Reconcile this before billing the room further.',
    gaps: ['contradicts_record'],
  },
  'log-2026-05-28-10': {
    quote: '他的护照和一些现金锁在里面',
    summary:
      'The room safe will not open. The guest needs the passport and cash inside for a flight.',
    topic: 'locked_belongings',
    effect: 'opens',
    rooms: ['208'],
    action: 'Get maintenance or a safe company to open it.',
    dates: [{ phrase: '明天一早', kind: 'tomorrow' }],
  },
  'log-2026-05-28-11': {
    quote: 'Coffee machine in the back is acting up too',
    summary: 'The coffee machine in the back is acting up.',
    subject: 'coffee machine',
    topic: 'equipment_fault',
    effect: 'opens',
  },
};

export class SampleReader extends NightReader {
  read(entries: Entry[]): Promise<NightReading> {
    return Promise.resolve({
      entries: entries.map(({ id }) => {
        const reading = READINGS[id];
        const defaults = {
          subject: '',
          names: [],
          rooms: [],
          action: null,
          dates: [],
          deadlineHours: null,
          gaps: [],
        };
        return { sourceId: id, facts: reading ? [{ ...defaults, ...reading }] : [] };
      }),
    });
  }
}
