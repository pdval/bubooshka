export interface Period {
  from: Date;
  to: Date;
  /** yyyy-MM-dd в локальном часовом поясе */
  dateFrom: string;
  dateTo: string;
}

export type PeriodKey = 'today' | 'week' | 'month';

const pad = (n: number) => String(n).padStart(2, '0');

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function period(from: Date, to: Date): Period {
  return { from, to, dateFrom: toIsoDate(from), dateTo: toIsoDate(to) };
}

export function todayPeriod(now: Date): Period {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return period(day, day);
}

/** Текущая неделя: понедельник — воскресенье. */
export function weekPeriod(now: Date): Period {
  const offsetFromMonday = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offsetFromMonday);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  return period(monday, sunday);
}

/** Текущий календарный месяц: с 1-го по последнее число. */
export function monthPeriod(now: Date): Period {
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return period(first, last);
}

/** Границы периода по его ключу: сегодня, неделя или месяц. */
export function periodFor(key: PeriodKey, now: Date): Period {
  if (key === 'today') {
    return todayPeriod(now);
  }
  return key === 'week' ? weekPeriod(now) : monthPeriod(now);
}
