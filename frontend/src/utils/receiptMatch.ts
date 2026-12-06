import type { ReceiptDraft } from '../api/receipts';
import type { NamedItem } from '../api/refs';

export function collapseSpaces(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export function normalizeName(value: string): string {
  return collapseSpaces(value).toLowerCase();
}

/** Точное совпадение названия без учёта регистра и лишних пробелов. */
export function findByName(items: NamedItem[], name: string): NamedItem | undefined {
  const key = normalizeName(name);
  if (key === '') {
    return undefined;
  }
  return items.find((item) => normalizeName(item.name) === key);
}

/** «Магазин <Магнолия>» → «Магнолия»: убирает скобки, кавычки и слово «Магазин» в начале. */
export function cleanPlace(place: string): string {
  const withoutBrackets = collapseSpaces(place.replace(/[<>«»"']/g, ' '));
  return collapseSpaces(withoutBrackets.replace(/^магазин\s+/i, ''));
}

/** Ищет магазин из справочника по месту расчёта чека (затем по юрлицу). */
export function findShop(shops: NamedItem[], draft: ReceiptDraft): NamedItem | undefined {
  const candidates = [draft.place ? cleanPlace(draft.place) : null, draft.place, draft.seller];
  for (const candidate of candidates) {
    if (candidate) {
      const found = findByName(shops, candidate);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
}
