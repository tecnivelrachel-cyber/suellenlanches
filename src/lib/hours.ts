import type { OpeningHours, StoreSettings } from './types';

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export function weekdayName(weekday: number): string {
  return WEEKDAYS[weekday] ?? '';
}

function minutesOfDay(date: Date, offsetMinutes: number): number {
  const shifted = new Date(date.getTime() + (offsetMinutes + date.getTimezoneOffset()) * 60_000);
  return shifted.getHours() * 60 + shifted.getMinutes();
}

function localWeekday(date: Date, offsetMinutes: number): number {
  const shifted = new Date(date.getTime() + (offsetMinutes + date.getTimezoneOffset()) * 60_000);
  return shifted.getDay();
}

function parseRange(range: string): [number, number] | null {
  const match = /^(\d{2}):(\d{2})-(\d{2}):(\d{2})$/.exec(range.trim());
  if (!match) return null;
  const start = Number(match[1]) * 60 + Number(match[2]);
  let end = Number(match[3]) * 60 + Number(match[4]);
  // Intervalo que atravessa a meia-noite (ex.: 18:00-01:00).
  if (end <= start) end += 24 * 60;
  return [start, end];
}

export interface StoreStatusInfo {
  open: boolean;
  todayRanges: string[];
  nextOpeningLabel: string | null;
}

export function getStoreStatus(settings: StoreSettings, now: Date = new Date()): StoreStatusInfo {
  const offset = settings.timezoneOffsetMinutes;
  const today = localWeekday(now, offset);
  const minutes = minutesOfDay(now, offset);
  const byWeekday = new Map<number, OpeningHours>(settings.openingHours.map((h) => [h.weekday, h]));

  const isWithin = (weekday: number, reference: number) =>
    (byWeekday.get(weekday)?.ranges ?? []).some((raw) => {
      const parsed = parseRange(raw);
      return parsed !== null && reference >= parsed[0] && reference < parsed[1];
    });

  // Verifica também o dia anterior, para faixas que viram a madrugada.
  const open = isWithin(today, minutes) || isWithin((today + 6) % 7, minutes + 24 * 60);

  let nextOpeningLabel: string | null = null;
  if (!open) {
    for (let step = 0; step < 7 && nextOpeningLabel === null; step += 1) {
      const weekday = (today + step) % 7;
      for (const raw of byWeekday.get(weekday)?.ranges ?? []) {
        const parsed = parseRange(raw);
        if (!parsed) continue;
        if (step === 0 && parsed[0] <= minutes) continue;
        nextOpeningLabel = `${step === 0 ? 'hoje' : weekdayName(weekday).toLowerCase()} às ${raw.slice(0, 5)}`;
        break;
      }
    }
  }

  return { open, todayRanges: byWeekday.get(today)?.ranges ?? [], nextOpeningLabel };
}
