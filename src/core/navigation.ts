import { hours } from './agpeya';
import type { HourId } from './agpeya/schema';

/** رقم الساعة داخل الأجبية (0-based)، أو -1 لو المعرّف غير معروف. */
export function hourIndex(id: HourId): number {
  return hours.findIndex((hour) => hour.id === id);
}

export function nextHourId(id: HourId): HourId | null {
  const index = hourIndex(id);
  if (index < 0) return null;
  return hours[index + 1]?.id ?? null;
}

export function previousHourId(id: HourId): HourId | null {
  const index = hourIndex(id);
  if (index <= 0) return null;
  return hours[index - 1]?.id ?? null;
}

export function totalHours(): number {
  return hours.length;
}

/** ترتيب الساعة كما يظهر للقارئ (1 = باكر). */
export function hourOrder(id: HourId): number {
  const index = hourIndex(id);
  return index < 0 ? 0 : index + 1;
}
