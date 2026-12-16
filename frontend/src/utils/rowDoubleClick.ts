import type { MouseEvent } from 'react';

const INTERACTIVE = 'input, button, a, label, select, textarea, [role="checkbox"]';

/** Обработчик двойного клика по строке таблицы: игнорирует чекбоксы, кнопки и ссылки внутри строки, сбрасывает выделение текста. */
export function rowDoubleClick(action: () => void) {
  return (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest(INTERACTIVE) !== null) {
      return;
    }
    window.getSelection()?.removeAllRanges();
    action();
  };
}

export const ROW_STYLE = { cursor: 'pointer' } as const;
